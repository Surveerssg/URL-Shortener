# 🔗 URL Shortener

A full-stack URL shortening service built with Node.js, Express, MongoDB, and EJS, featuring JWT authentication, custom short links, QR code generation, and click analytics.

## Features

- **User Authentication**: Sign up, log in, and log out with `bcrypt`-hashed passwords and JWT tokens stored in HTTP-only cookies.
- **URL Shortening & Custom Links**: Generate collision-resistant short links with `nano-id` or choose a custom short ID (`/:shortId`, with backward-compatible `/url/:shortId` redirects).
- **One-Click Copy & Link Management**: Copy full shareable URLs directly from the dashboard and delete links you own.
- **QR Code Generation**: Preview and download PNG QR codes for any short link (`/url/qr/:shortId`).
- **Analytics Dashboard**: Track total clicks, daily click counts (Chart.js bar chart), and recent visit timestamps (`/url/analytics/:shortId`, supporting both HTML and JSON responses).
- **Live Click Count Updates**: Dashboard and analytics click counters automatically refresh without page reload via `/url/stats` polling (every 4 seconds while the tab is visible, plus on tab focus/visibility change).
- **Admin Dashboard**: Role-based `/admin` view listing registered users and shortened URLs.
- **Security & Reliability**: Input validation (`express-validator`), strict `http`/`https` URL protocol checks, reserved-route guards, rate limiting (`express-rate-limit` with `trust proxy`), and a `/health` endpoint.

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express 5
- **Database**: MongoDB with Mongoose
- **Authentication**: JSON Web Tokens (`jsonwebtoken`) & `bcrypt`
- **Frontend**: EJS Templates, Bootstrap 5, Chart.js
- **Utilities**: `nano-id`, `qrcode`, `dotenv`, `express-validator`, `express-rate-limit`

## Prerequisites

- Node.js (v18+ recommended; tested on v22)
- MongoDB Atlas cluster or local MongoDB instance
- npm

## Installation & Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/url-shortener.git
   cd url-shortener
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory (see [`.env.example`](.env.example)):
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/<db-name>?retryWrites=true&w=majority
   JWT_SECRET=your_jwt_secret_key
   PORT=8000
   ```

4. Start the server:
   ```bash
   npm start
   ```
   For development with auto-reload:
   ```bash
   npm run dev
   ```

The application will be available at `http://localhost:8000`.

## Routes & API Endpoints

### Public & Health
- `GET /health` — Server and MongoDB connection status
- `GET /:shortId` (and `GET /url/:shortId`) — Redirect to the original URL and record click timestamp

### Authentication
- `GET /signup` — Sign-up page
- `GET /login` — Login page
- `POST /user` — Register a new user
- `POST /user/login` — Authenticate user and set `uid` cookie
- `POST /user/logout` / `GET /user/logout` — Clear auth cookie and redirect to `/login`

### URL Management & Analytics (Authenticated)
- `GET /` — User dashboard with summary stats and shortened URLs
- `POST /url` — Create a short URL (`url`, optional `customShortId`) and redirect back to `/?id=<shortId>` for browser submissions
- `GET /url/stats` — Live click counts JSON for the logged-in user's links
- `GET /url/analytics/:shortId` — Analytics view (HTML) or JSON (`Accept: application/json`)
- `GET /url/qr/:shortId` — QR code PNG (`?download=1` to download as attachment)
- `POST /url/delete/:shortId` / `DELETE /url/:shortId` — Delete a short URL

### Admin (Admin Users Only)
- `GET /admin` — Admin dashboard

## Project Structure

```text
url-shortener/
├── controllers/     # Request handlers (admin.js, url.js, user.js)
├── middlewares/     # Auth & admin checks (auth.js)
├── models/          # Mongoose schemas (url.js, user.js)
├── routes/          # Express routers (admin.js, staticRouter.js, url.js, user.js)
├── service/         # JWT helpers (auth.js)
├── views/           # EJS templates (admin.ejs, analytics.ejs, home.ejs, login.ejs, signup.ejs)
├── connection.js    # MongoDB connection helper
├── index.js         # Application entry point
├── .env.example     # Environment variable template
└── package.json
```

## Deployment Notes

- Configure `MONGODB_URI` and `JWT_SECRET` in your hosting provider's environment variables (e.g., Render → Environment).
- `PORT` is read automatically from `process.env.PORT`.

## License

This project is licensed under the ISC License.
