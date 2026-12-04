# Setup & Installation Guide

This guide covers setting up, configuring, running, and preparing the **Saraha App** backend API for local development and GitHub publishing.

---

## 1. Prerequisites

Ensure the following tools and services are available before starting:

- **Node.js** (v18.11+ or v20+ recommended — uses native ESM `"type": "module"` and `node --watch` in the `dev` script)
- **npm** (included with Node.js)
- **MongoDB** (local instance or MongoDB Atlas connection URI)
- **Redis** (local Redis server or cloud Redis such as Upstash with `redis://` or `rediss://` TLS URL)
- **Gmail Account with App Password** (used by Nodemailer SMTP for sending OTP emails)
- **Google Cloud OAuth 2.0 Client ID** (required only if testing `POST /api/auth/login-google`; currently configured in [`src/common/utils/google.auth.js`](../src/common/utils/google.auth.js))

---

## 2. Installation

1. **Clone the repository:**

   ```bash
   git clone <your-repository-url>
   cd "Saraha app"
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Create the local upload directory (if not present):**

   Multer disk storage writes uploaded profile images to `uploads/`. Create it if it does not exist:

   ```bash
   mkdir uploads
   ```

---

## 3. Environment Variables Configuration

Create a `.env` file in the project root directory. The application loads these variables via `import "dotenv/config"` in [`src/server.js`](../src/server.js).

### Required Variables

| Variable | Description | Example Placeholder |
| :--- | :--- | :--- |
| `DB_URL` | MongoDB connection string | `mongodb://127.0.0.1:27017/saraha` |
| `REDIS_URL` | Redis connection string (`redis://` or `rediss://`) | `redis://127.0.0.1:6379` |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens | `your_strong_random_jwt_secret` |
| `EMAIL_USER` | Gmail address for SMTP authentication | `your_email@gmail.com` |
| `EMAIL_PASS` | Gmail App Password for SMTP authentication | `your_16_char_app_password` |

### Sample `.env` Template

```env
DB_URL=mongodb://127.0.0.1:27017/saraha
REDIS_URL=redis://127.0.0.1:6379
JWT_SECRET=replace_with_a_long_random_secret
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password
```

> **Hardcoded Configuration Notes:**
> - **Server Port:** Hardcoded to `3000` in [`src/server.js`](../src/server.js).
> - **CORS Allowed Origin:** Hardcoded to `http://localhost:4200` in [`src/server.js`](../src/server.js).
> - **Nodemailer `from` Address:** Hardcoded in [`src/common/email/nodemailer.js`](../src/common/email/nodemailer.js); update this to match your `EMAIL_USER` if using a different Gmail account.
> - **Google OAuth Client ID:** Hardcoded in [`src/common/utils/google.auth.js`](../src/common/utils/google.auth.js); update the `audience` value if using your own Google Cloud project.

---

## 4. Running the Project

### Development Mode (Watch Mode)

Defined in [`package.json`](../package.json) as `"dev": "node --watch ."`:

```bash
npm run dev
```

### Standard Execution

```bash
node src/server.js
```

When started successfully, the console outputs:

```text
Server is running on port 3000
```

Press `Ctrl + C` (`SIGINT`) to trigger graceful shutdown of the HTTP server and MongoDB connection.

---

## 5. GitHub Readiness & Security Checklist

Before pushing this repository to GitHub, review the following critical findings discovered in the repository:

1. **`.env` is Currently Tracked in Git:**
   - Commit `ef999e9` committed `.env` containing live credentials (`EMAIL_USER`, `EMAIL_PASS`, `JWT_SECRET`, `REDIS_URL`, `DB_URL`).
   - In [`.gitignore`](../.gitignore), line 6 currently reads `in this project the .env will be uploaded <required from monitor>` instead of `.env`.
   - **Action Required Before Publishing:**
     1. Replace line 6 in `.gitignore` with `.env`.
     2. Create a `.env.example` file with placeholder values (matching Section 3 above).
     3. Remove `.env` from git tracking (`git rm --cached .env`) and scrub it from git history if pushing to a public repository.
     4. **Rotate all exposed credentials immediately** (Gmail App Password, `JWT_SECRET`, and Upstash `REDIS_URL` token).
2. **Hardcoded Personal Email in Source:**
   - [`src/common/email/nodemailer.js`](../src/common/email/nodemailer.js) contains a hardcoded sender email address on line 15; consider reading `process.env.EMAIL_USER` instead.
3. **Hardcoded Google OAuth Client ID:**
   - [`src/common/utils/google.auth.js`](../src/common/utils/google.auth.js) hardcodes the OAuth `audience` string; consider moving it to `process.env.GOOGLE_CLIENT_ID`.
