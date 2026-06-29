/**
 * routes/auth.js
 * Handles organiser authentication: login, register, logout.
 * Uses Node's built-in crypto module (SHA-256) for password hashing.
 * Sessions managed via express-session.
 */

const express = require('express');
const router = express.Router();
const crypto = require('crypto');

/**
 * Hash a plain-text password with SHA-256.
 * @param {string} password - plain text password
 * @returns {string} hex digest
 */
function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

/**
 * @route   GET /auth/login
 * @desc    Render the login page
 * @input   None
 * @output  Renders auth-login.ejs
 */
router.get('/login', (req, res) => {
    if (req.session && req.session.userId) {
        return res.redirect('/organiser');
    }
    res.render('auth-login', { error: null });
});

/**
 * @route   POST /auth/login
 * @desc    Authenticate organiser credentials; create session on success
 * @input   req.body.email (string), req.body.password (string)
 * @output  Redirects to /organiser on success; re-renders login with error on failure
 */
router.post('/login', (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.render('auth-login', { error: 'Please enter your email and password.' });
    }

    const hashed = hashPassword(password);

    // Query: Find user by email and matching password hash
    const query = "SELECT * FROM users WHERE email = ? AND password_hash = ?";
    global.db.get(query, [email.trim().toLowerCase(), hashed], function(err, user) {
        if (err) return next(err);

        if (!user) {
            return res.render('auth-login', { error: 'Invalid email or password.' });
        }

        // Store user info in session
        req.session.userId = user.user_id;
        req.session.userName = user.user_name;

        res.redirect('/organiser');
    });
});

/**
 * @route   GET /auth/register
 * @desc    Render the registration page
 * @input   None
 * @output  Renders auth-register.ejs
 */
router.get('/register', (req, res) => {
    if (req.session && req.session.userId) {
        return res.redirect('/organiser');
    }
    res.render('auth-register', { error: null });
});

/**
 * @route   POST /auth/register
 * @desc    Create a new organiser account; log them in on success
 * @input   req.body.user_name (string), req.body.email (string),
 *          req.body.password (string), req.body.confirm_password (string)
 * @output  Redirects to /organiser on success; re-renders with error on failure
 */
router.post('/register', (req, res, next) => {
    const { user_name, email, password, confirm_password } = req.body;

    // Validation
    if (!user_name || !email || !password || !confirm_password) {
        return res.render('auth-register', { error: 'All fields are required.' });
    }
    if (password !== confirm_password) {
        return res.render('auth-register', { error: 'Passwords do not match.' });
    }
    if (password.length < 6) {
        return res.render('auth-register', { error: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const hashed = hashPassword(password);

    // Query: Check if email already in use
    const checkQuery = "SELECT user_id FROM users WHERE email = ?";
    global.db.get(checkQuery, [normalizedEmail], function(err, existing) {
        if (err) return next(err);

        if (existing) {
            return res.render('auth-register', { error: 'An account with that email already exists.' });
        }

        // Query: Insert new user record
        const insertQuery = "INSERT INTO users (user_name, email, password_hash) VALUES (?, ?, ?)";
        global.db.run(insertQuery, [user_name.trim(), normalizedEmail, hashed], function(err) {
            if (err) return next(err);

            // Log the new user in immediately
            req.session.userId = this.lastID;
            req.session.userName = user_name.trim();

            res.redirect('/organiser');
        });
    });
});

/**
 * @route   POST /auth/logout
 * @desc    Destroy the session and redirect to login
 * @input   None
 * @output  Redirects to /auth/login
 */
router.post('/logout', (req, res, next) => {
    req.session.destroy(function(err) {
        if (err) return next(err);
        res.redirect('/auth/login');
    });
});

module.exports = router;
module.exports.hashPassword = hashPassword;
