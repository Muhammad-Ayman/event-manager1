/**
 * routes/middleware.js
 * Shared middleware for the Event Manager application.
 */

/**
 * requireLogin - Protects organiser routes.
 * If the user has no active session, redirects to the login page.
 * @param {object} req - Express request
 * @param {object} res - Express response
 * @param {function} next - next middleware
 */
function requireLogin(req, res, next) {
    if (req.session && req.session.userId) {
        return next();
    }
    res.redirect('/auth/login');
}

module.exports = { requireLogin };
