/**
 * routes/organiser.js
 * Handles all organiser-facing routes.
 * All routes are protected by the requireLogin middleware —
 * unauthenticated requests are redirected to /auth/login.
 */

const express = require('express');
const router = express.Router();
const { requireLogin } = require('./middleware');

// Apply auth guard to every organiser route
router.use(requireLogin);

/**
 * @route   GET /organiser
 * @desc    Organiser home page. Lists published and draft events.
 * @input   None (session required)
 * @output  Renders organiser-home.ejs with settings, published events, draft events
 */
router.get('/', (req, res, next) => {
    const settingsQuery = "SELECT * FROM settings LIMIT 1";

    global.db.get(settingsQuery, function(err, settings) {
        if (err) return next(err);

        // Query: Published events with booking totals
        const publishedQuery = `
            SELECT e.*,
                COALESCE(SUM(b.full_price_qty), 0) AS booked_full,
                COALESCE(SUM(b.concession_qty), 0) AS booked_concession
            FROM events e
            LEFT JOIN bookings b ON e.event_id = b.event_id
            WHERE e.status = 'published'
            GROUP BY e.event_id
            ORDER BY e.event_date ASC
        `;

        global.db.all(publishedQuery, function(err, publishedEvents) {
            if (err) return next(err);

            // Query: Draft events with booking totals
            const draftQuery = `
                SELECT e.*,
                    COALESCE(SUM(b.full_price_qty), 0) AS booked_full,
                    COALESCE(SUM(b.concession_qty), 0) AS booked_concession
                FROM events e
                LEFT JOIN bookings b ON e.event_id = b.event_id
                WHERE e.status = 'draft'
                GROUP BY e.event_id
                ORDER BY e.created_at DESC
            `;

            global.db.all(draftQuery, function(err, draftEvents) {
                if (err) return next(err);
                res.render('organiser-home', { settings, publishedEvents, draftEvents });
            });
        });
    });
});

/**
 * @route   GET /organiser/settings
 * @desc    Site settings page
 * @input   None (session required)
 * @output  Renders organiser-settings.ejs with current settings
 */
router.get('/settings', (req, res, next) => {
    const query = "SELECT * FROM settings LIMIT 1";
    global.db.get(query, function(err, settings) {
        if (err) return next(err);
        res.render('organiser-settings', { settings, error: null });
    });
});

/**
 * @route   POST /organiser/settings
 * @desc    Update site name and description
 * @input   req.body.site_name, req.body.site_description
 * @output  Redirects to /organiser on success
 */
router.post('/settings', (req, res, next) => {
    const { site_name, site_description } = req.body;

    if (!site_name || !site_name.trim() || !site_description || !site_description.trim()) {
        const getQuery = "SELECT * FROM settings LIMIT 1";
        return global.db.get(getQuery, function(err, settings) {
            res.render('organiser-settings', { settings, error: 'Both fields are required.' });
        });
    }

    // Query: Update settings record
    const query = "UPDATE settings SET site_name = ?, site_description = ? WHERE setting_id = 1";
    global.db.run(query, [site_name.trim(), site_description.trim()], function(err) {
        if (err) return next(err);
        res.redirect('/organiser');
    });
});

/**
 * @route   POST /organiser/create-event
 * @desc    Create a new blank draft event and redirect to its edit page
 * @input   None (session required)
 * @output  Redirects to /organiser/edit/:id
 */
router.post('/create-event', (req, res, next) => {
    // Query: Insert default draft event
    const query = `
        INSERT INTO events (title, description, event_date, full_price_tickets, full_price_amount,
            concession_tickets, concession_amount, status, created_at, last_modified)
        VALUES ('New Event', '', '', 0, 0.0, 0, 0.0, 'draft', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `;
    global.db.run(query, function(err) {
        if (err) return next(err);
        res.redirect('/organiser/edit/' + this.lastID);
    });
});

/**
 * @route   GET /organiser/edit/:id
 * @desc    Edit event page — form populated with current event data
 * @input   req.params.id (integer)
 * @output  Renders organiser-edit-event.ejs
 */
router.get('/edit/:id', (req, res, next) => {
    const eventId = parseInt(req.params.id);
    // Query: Get event by ID
    global.db.get("SELECT * FROM events WHERE event_id = ?", [eventId], function(err, event) {
        if (err) return next(err);
        if (!event) return next(new Error('Event not found.'));
        res.render('organiser-edit-event', { event, error: null });
    });
});

/**
 * @route   POST /organiser/edit/:id
 * @desc    Save event changes; update last_modified timestamp
 * @input   req.params.id, req.body fields (title, description, event_date, ticket counts/prices)
 * @output  Redirects to /organiser on success
 */
router.post('/edit/:id', (req, res, next) => {
    const eventId = parseInt(req.params.id);
    const { title, description, event_date, full_price_tickets, full_price_amount, concession_tickets, concession_amount } = req.body;

    if (!title || !title.trim()) {
        return global.db.get("SELECT * FROM events WHERE event_id = ?", [eventId], function(err, event) {
            res.render('organiser-edit-event', { event, error: 'Event title is required.' });
        });
    }

    // Query: Update event and bump last_modified
    const query = `
        UPDATE events SET title=?, description=?, event_date=?,
            full_price_tickets=?, full_price_amount=?,
            concession_tickets=?, concession_amount=?,
            last_modified=CURRENT_TIMESTAMP
        WHERE event_id=?
    `;
    const params = [
        title.trim(), description ? description.trim() : '', event_date || '',
        parseInt(full_price_tickets) || 0, parseFloat(full_price_amount) || 0.0,
        parseInt(concession_tickets) || 0, parseFloat(concession_amount) || 0.0,
        eventId
    ];
    global.db.run(query, params, function(err) {
        if (err) return next(err);
        res.redirect('/organiser');
    });
});

/**
 * @route   POST /organiser/publish/:id
 * @desc    Publish a draft event; record published_at timestamp
 * @input   req.params.id (integer)
 * @output  Redirects to /organiser
 */
router.post('/publish/:id', (req, res, next) => {
    const eventId = parseInt(req.params.id);
    // Query: Set status to published and record timestamp
    const query = "UPDATE events SET status='published', published_at=CURRENT_TIMESTAMP WHERE event_id=? AND status='draft'";
    global.db.run(query, [eventId], function(err) {
        if (err) return next(err);
        res.redirect('/organiser');
    });
});

/**
 * @route   POST /organiser/delete/:id
 * @desc    Delete an event and all its bookings (via CASCADE)
 * @input   req.params.id (integer)
 * @output  Redirects to /organiser
 */
router.post('/delete/:id', (req, res, next) => {
    const eventId = parseInt(req.params.id);
    // Query: Delete event; bookings removed automatically via ON DELETE CASCADE
    global.db.run("DELETE FROM events WHERE event_id=?", [eventId], function(err) {
        if (err) return next(err);
        res.redirect('/organiser');
    });
});

module.exports = router;
