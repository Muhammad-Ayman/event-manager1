/**
 * routes/attendee.js
 * Handles all attendee-facing routes:
 *   - Attendee home page (list published events)
 *   - Attendee event page (view event details and book tickets)
 */

const express = require('express');
const router = express.Router();

/**
 * @route   GET /attendee
 * @desc    Attendee home page. Lists all published events ordered by date.
 * @input   None
 * @output  Renders attendee-home.ejs with site settings and published events
 */
router.get('/', (req, res, next) => {
    // Query: Get site settings
    const settingsQuery = "SELECT * FROM settings LIMIT 1";

    global.db.get(settingsQuery, function(err, settings) {
        if (err) return next(err);

        // Query: Get all published events ordered soonest first
        const eventsQuery = `
            SELECT * FROM events
            WHERE status = 'published'
            ORDER BY event_date ASC
        `;

        global.db.all(eventsQuery, function(err, events) {
            if (err) return next(err);
            res.render('attendee-home', { settings, events });
        });
    });
});

/**
 * @route   GET /attendee/event/:id
 * @desc    Attendee event detail page. Shows event info and booking form.
 * @input   req.params.id (integer) - event ID
 * @output  Renders attendee-event.ejs with event data and available ticket counts
 */
router.get('/event/:id', (req, res, next) => {
    const eventId = parseInt(req.params.id);

    // Query: Get published event by ID
    const eventQuery = "SELECT * FROM events WHERE event_id = ? AND status = 'published'";

    global.db.get(eventQuery, [eventId], function(err, event) {
        if (err) return next(err);
        if (!event) return next(new Error('Event not found or not available.'));

        // Query: Calculate total tickets already booked for this event
        const bookingsQuery = `
            SELECT
                COALESCE(SUM(full_price_qty), 0) AS booked_full,
                COALESCE(SUM(concession_qty), 0) AS booked_concession
            FROM bookings
            WHERE event_id = ?
        `;

        global.db.get(bookingsQuery, [eventId], function(err, booked) {
            if (err) return next(err);

            // Calculate remaining available tickets
            const availableFull = event.full_price_tickets - booked.booked_full;
            const availableConcession = event.concession_tickets - booked.booked_concession;

            res.render('attendee-event', {
                event,
                availableFull,
                availableConcession,
                bookingError: null,
                bookingSuccess: null
            });
        });
    });
});

/**
 * @route   POST /attendee/event/:id/book
 * @desc    Books tickets for an event. Validates availability before inserting booking.
 * @input   req.params.id (integer) - event ID
 *          req.body.attendee_name (string) - attendee's name
 *          req.body.full_price_qty (integer) - number of full-price tickets
 *          req.body.concession_qty (integer) - number of concession tickets
 * @output  Redirects to event page with success message, or re-renders with error
 */
router.post('/event/:id/book', (req, res, next) => {
    const eventId = parseInt(req.params.id);
    const attendeeName = req.body.attendee_name ? req.body.attendee_name.trim() : '';
    const fullQty = parseInt(req.body.full_price_qty) || 0;
    const concessionQty = parseInt(req.body.concession_qty) || 0;

    // Helper: re-render the event page with an error message
    const renderError = (event, booked, message) => {
        const availableFull = event.full_price_tickets - booked.booked_full;
        const availableConcession = event.concession_tickets - booked.booked_concession;
        res.render('attendee-event', {
            event,
            availableFull,
            availableConcession,
            bookingError: message,
            bookingSuccess: null
        });
    };

    // Query: Fetch the event to validate it exists and is published
    const eventQuery = "SELECT * FROM events WHERE event_id = ? AND status = 'published'";
    global.db.get(eventQuery, [eventId], function(err, event) {
        if (err) return next(err);
        if (!event) return next(new Error('Event not found.'));

        // Query: Get current bookings to check availability
        const bookingsQuery = `
            SELECT
                COALESCE(SUM(full_price_qty), 0) AS booked_full,
                COALESCE(SUM(concession_qty), 0) AS booked_concession
            FROM bookings WHERE event_id = ?
        `;

        global.db.get(bookingsQuery, [eventId], function(err, booked) {
            if (err) return next(err);

            // Validate: attendee name required
            if (!attendeeName) {
                return renderError(event, booked, 'Please enter your name.');
            }

            // Validate: at least one ticket must be requested
            if (fullQty < 0 || concessionQty < 0 || (fullQty + concessionQty) === 0) {
                return renderError(event, booked, 'Please select at least one ticket.');
            }

            // Validate: enough full-price tickets available
            const availableFull = event.full_price_tickets - booked.booked_full;
            if (fullQty > availableFull) {
                return renderError(event, booked, `Only ${availableFull} full-price ticket(s) remaining.`);
            }

            // Validate: enough concession tickets available
            const availableConcession = event.concession_tickets - booked.booked_concession;
            if (concessionQty > availableConcession) {
                return renderError(event, booked, `Only ${availableConcession} concession ticket(s) remaining.`);
            }

            // Query: Insert the new booking record
            const insertQuery = `
                INSERT INTO bookings (event_id, attendee_name, full_price_qty, concession_qty, booked_at)
                VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
            `;
            const insertParams = [eventId, attendeeName, fullQty, concessionQty];

            global.db.run(insertQuery, insertParams, function(err) {
                if (err) return next(err);

                // Recalculate updated availability for success display
                const newAvailableFull = availableFull - fullQty;
                const newAvailableConcession = availableConcession - concessionQty;

                res.render('attendee-event', {
                    event,
                    availableFull: newAvailableFull,
                    availableConcession: newAvailableConcession,
                    bookingError: null,
                    bookingSuccess: `Booking confirmed for ${attendeeName}! You booked ${fullQty} full-price and ${concessionQty} concession ticket(s).`
                });
            });
        });
    });
});

module.exports = router;
