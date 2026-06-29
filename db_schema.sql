-- Event Manager Database Schema
-- This makes sure that foreign_key constraints are observed and that errors will be thrown for violations
PRAGMA foreign_keys=ON;

BEGIN TRANSACTION;

-- Site settings table: stores the name and description of the event organiser
CREATE TABLE IF NOT EXISTS settings (
    setting_id INTEGER PRIMARY KEY AUTOINCREMENT,
    site_name TEXT NOT NULL DEFAULT 'My Event Manager',
    site_description TEXT NOT NULL DEFAULT 'Welcome to our events page'
);

-- Events table: stores all events (draft and published)
CREATE TABLE IF NOT EXISTS events (
    event_id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL DEFAULT 'New Event',
    description TEXT NOT NULL DEFAULT '',
    event_date TEXT NOT NULL DEFAULT '',
    full_price_tickets INTEGER NOT NULL DEFAULT 0,
    full_price_amount REAL NOT NULL DEFAULT 0.0,
    concession_tickets INTEGER NOT NULL DEFAULT 0,
    concession_amount REAL NOT NULL DEFAULT 0.0,
    status TEXT NOT NULL DEFAULT 'draft',  -- 'draft' or 'published'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    published_at DATETIME,
    last_modified DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Bookings table: stores attendee bookings for events
CREATE TABLE IF NOT EXISTS bookings (
    booking_id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    attendee_name TEXT NOT NULL,
    full_price_qty INTEGER NOT NULL DEFAULT 0,
    concession_qty INTEGER NOT NULL DEFAULT 0,
    booked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE
);

-- Insert default site settings
INSERT INTO settings (site_name, site_description) VALUES ('Stretch Yoga', 'Yoga classes for all ages and abilities');

-- Insert some sample events for demonstration
INSERT INTO events (title, description, event_date, full_price_tickets, full_price_amount, concession_tickets, concession_amount, status, published_at)
VALUES (
    'Morning Flow Yoga',
    'A gentle morning yoga session to start your day right. Suitable for all levels.',
    '2026-08-15 09:00',
    20, 15.00, 10, 8.00,
    'published',
    CURRENT_TIMESTAMP
);

INSERT INTO events (title, description, event_date, full_price_tickets, full_price_amount, concession_tickets, concession_amount, status, published_at)
VALUES (
    'Power Yoga Workshop',
    'An intensive workshop focusing on strength and flexibility. Intermediate level recommended.',
    '2026-09-05 11:00',
    15, 25.00, 5, 12.50,
    'published',
    CURRENT_TIMESTAMP
);

INSERT INTO events (title, description, event_date, full_price_tickets, full_price_amount, concession_tickets, concession_amount, status)
VALUES (
    'Autumn Retreat',
    'A full-day yoga retreat to reconnect with yourself. All levels welcome.',
    '2026-10-20 10:00',
    25, 40.00, 10, 20.00,
    'draft'
);

COMMIT;

-- Users table: stores organiser accounts for authentication
CREATE TABLE IF NOT EXISTS users (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Insert a default organiser account (password: admin123)
-- Password hashed with SHA-256 for demo purposes; in production use bcrypt
INSERT INTO users (user_name, email, password_hash)
VALUES ('Admin', 'admin@example.com', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9');
