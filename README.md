# Event Manager – CM2040 DNW Coursework

A deployable event management web application built with Node.js, Express, EJS, and SQLite.

## Setup Instructions

### Prerequisites
- Node.js >= 16.x
- npm >= 8.x

### Installation & Running

```bash
# 1. Install dependencies
npm install

# 2. Build the database (Linux/Mac)
npm run build-db

# 2. Build the database (Windows)
npm run build-db-win

# 3. Start the server
npm run start
```

Then open your browser at: **http://localhost:3000**

## Pages

| URL | Description |
|---|---|
| `/` | Main home page |
| `/auth/login` | Organiser login |
| `/auth/register` | Create organiser account |
| `/organiser` | Organiser home (auth required) |
| `/organiser/settings` | Edit site settings (auth required) |
| `/organiser/edit/:id` | Edit an event (auth required) |
| `/attendee` | Attendee home – browse events |
| `/attendee/event/:id` | View and book an event |

## Demo Login

- **Email:** admin@example.com
- **Password:** admin123

## Additional Libraries

- **express-session** – Server-side session management for organiser authentication
- **express** – Web framework
- **ejs** – Embedded JavaScript templating
- **sqlite3** – SQLite database driver
