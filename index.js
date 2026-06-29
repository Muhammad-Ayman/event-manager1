/**
 * index.js
 * Main entry point for the Event Manager application.
 * Sets up Express, EJS templating, SQLite database, sessions, and routes.
 */

const express = require('express');
const session = require('express-session');
const app = express();
const port = 3000;

// Parse URL-encoded form data (built into Express 4.16+)
app.use(express.urlencoded({ extended: true }));

// Session middleware — keeps the organiser logged in across requests
app.use(session({
    secret: 'event-manager-secret-key-2026',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 8 } // 8-hour session
}));

// Make session user available to all EJS templates
app.use((req, res, next) => {
    res.locals.sessionUser = req.session.userId ? {
        id: req.session.userId,
        name: req.session.userName
    } : null;
    next();
});

// Set EJS as the templating engine
app.set('view engine', 'ejs');

// Serve static files from the public directory
app.use(express.static(__dirname + '/public'));

// Set up SQLite database connection
const sqlite3 = require('sqlite3').verbose();
global.db = new sqlite3.Database('./database.db', function(err) {
    if (err) {
        console.error(err);
        process.exit(1);
    } else {
        console.log("Database connected");
        global.db.run("PRAGMA foreign_keys=ON");
    }
});

/**
 * @route   GET /
 * @desc    Main home page — links to organiser and attendee portals
 * @input   None
 * @output  Renders home.ejs with site settings
 */
app.get('/', (req, res, next) => {
    const query = "SELECT * FROM settings LIMIT 1";
    global.db.get(query, function(err, settings) {
        if (err) return next(err);
        res.render('home', { settings });
    });
});

// Mount route handlers
const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes);

const organiserRoutes = require('./routes/organiser');
app.use('/organiser', organiserRoutes);

const attendeeRoutes = require('./routes/attendee');
app.use('/attendee', attendeeRoutes);

const userRoutes = require('./routes/users');
app.use('/users', userRoutes);

// Generic error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('error', { message: err.message || 'Something went wrong.' });
});

// Start the server
app.listen(port, () => {
    console.log(`Event Manager running at http://localhost:${port}`);
});
