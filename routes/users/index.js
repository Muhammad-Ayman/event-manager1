/**
 * routes/users/index.js
 * User management routes — list, add, and create users.
 */

const express = require("express");
const { requireLogin } = require("../middleware");
const router = express.Router();


router.use(requireLogin);

/**
 * @route   GET /users
 * @desc    Display all users in a styled table view
 */
router.get("/", (req, res, next) => {
    const query = "SELECT user_id, user_name, email, created_at FROM users ORDER BY created_at DESC";
    global.db.all(query, function (err, rows) {
        if (err) return next(err);
        const title = "Users";
        res.render("users/list-users", { title, users: rows });
    });
});

/**
 * @route   GET /users/add
 * @desc    Displays a page with a form for creating a user record
 */
router.get("/add", (req, res) => {
    const title = "Add User";
    res.render("users/add-user", { title, error: null });
});

/**
 * @route   POST /users/add
 * @desc    Add a new user to the database
 */
router.post("/add", (req, res, next) => {
    const userName = req.body.user_name ? req.body.user_name.trim() : '';
    if (!userName) {
        const title = "Add User";
        return res.render("users/add-user", { title, error: 'User name is required.' });
    }

    const query = "INSERT INTO users (user_name) VALUES (?)";
    global.db.run(query, [userName], function (err) {
        if (err) return next(err);
        res.redirect("/users");
    });
});

module.exports = router;
