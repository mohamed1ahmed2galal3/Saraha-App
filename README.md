# Saraha App Backend API

## 1. Project Overview

**Saraha App** is a Node.js and Express 5 RESTful backend API for an anonymous and public messaging platform. It enables users to register with email OTP verification or Google OAuth 2.0, upload validated profile pictures, receive anonymous or attributed messages from others, and view their received messages with pagination.

> **Scope Note:** This repository contains the backend REST API only. CORS is configured for `http://localhost:4200` to support an external frontend client.

### Documentation Index

- [System Architecture](./docs/ARCHITECTURE.md)
- [Database & Cache Design](./docs/DATABASE_DESIGN.md)
- [API Documentation](./docs/API_DOCUMENTATION.md)
- [Setup & Installation Guide](./docs/SETUP_GUIDE.md)
- [Project Phases](./docs/PROJECT_PHASES.md)
- [Functional & Non-Functional Requirements](./docs/REQUIREMENTS.md)

---

## 2. Problem Statement

People often hesitate to share candid feedback or thoughts directly when their identity is exposed, while platforms that allow anonymous messaging still need strong account verification, spam/input validation, and controlled access to private inboxes.

---

## 3. Project Objectives

- Provide a secure user onboarding workflow with bcrypt password hashing, 6-digit email OTP verification cached in Redis, and Google OAuth 2.0 login.
- Support both **anonymous messaging** (no sender identity stored) and **public messaging** (authenticated sender attribution).
- Enforce strict request payload validation (Zod) and deep file-signature verification (`file-type` magic-byte checks) for user profile picture uploads.
- Structure the codebase using a clean, modular, layered architecture (`Route -> Controller -> Service -> Repository`).

---

## 4. Main Features

- **User Registration & Email OTP Verification:** Register with `userName`, `email`, and `password`; receive a branded HTML 6-digit OTP email via Gmail SMTP; verify or resend OTP codes stored in Redis with automatic TTL expiration.
- **Local & Google OAuth Authentication:** Sign in with verified local credentials or via Google ID tokens (`google-auth-library`) to receive a 1-hour JWT.
- **Profile Picture Upload:** Upload JPEG/PNG profile images up to 10 MB with dual MIME and magic-byte validation.
- **Anonymous & Public Messaging:** Send 1–200 character messages anonymously (`POST /api/message/send-anonymous`) or publicly as an authenticated user (`POST /api/message/send-public`).
- **Paginated Message Inbox:** Retrieve received messages sorted newest-first (`GET /api/message/?limit=10&page=1`).

---

## 5. Technologies Used

| Category                 | Technology / Package                            | Version                       | Purpose                                                   |
| :----------------------- | :---------------------------------------------- | :---------------------------- | :-------------------------------------------------------- |
| **Runtime**              | Node.js (ES Modules)                            | —                             | Server runtime (`"type": "module"`)                       |
| **Framework**            | `express`                                       | `^5.3.0`                      | HTTP routing and middleware pipeline                      |
| **Database**             | `mongoose` (MongoDB)                            | `^9.12.1`                     | Object modeling for `User` and `Message`                  |
| **Cache**                | `ioredis` (Redis)                               | `^6.1.0`                      | TTL-based OTP storage (`OTP:<userId>`)                    |
| **Validation**           | `zod`                                           | `^4.6.7`                      | Request body DTO schema validation                        |
| **Authentication**       | `jsonwebtoken`, `bcrypt`, `google-auth-library` | `^9.0.3`, `^6.0.0`, `^11.3.4` | JWT signing/verification, password hashing, Google OAuth2 |
| **Email**                | `nodemailer`                                    | `^10.5.0`                     | Gmail SMTP OTP email delivery                             |
| **File Upload**          | `multer`, `file-type`                           | `^2.5.0`, `^22.3.0`           | Multipart upload handling & magic-number validation       |
| **Configuration & CORS** | `dotenv`, `cors`                                | `^18.0.10`, `^2.8.6`          | Environment loading and cross-origin policy               |

---

## 6. Project Architecture

The application follows a **modular layered architecture** mounted under `/api`:

1. **Routes (`*.route.js`):** Map HTTP endpoints and attach middleware (`authGuard`, `validationMiddleware`, `uploadFile`, `fileValidation`).
2. **DTOs (`*.dto.js`):** Define Zod schemas for request validation.
3. **Controllers (`*.controller.js`):** Extract request inputs, invoke services, and return JSON responses.
4. **Services (`*.service.js`):** Implement business logic and coordinate repositories and utilities.
5. **Repositories (`*.repository.js`):** Encapsulate Mongoose and Redis operations.

For sequence diagrams and cross-module details, see [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

---

## 7. Project Folder Structure

```text
Saraha app/
├── docs/                                  # Project technical documentation
├── uploads/                               # Local disk storage for uploaded images
├── src/
│   ├── server.js                          # Express app setup, middleware, port 3000 & graceful shutdown
│   ├── route.js                           # Root /api router (/auth, /user, /message)
│   ├── app/
│   │   ├── auth/                          # Registration, OTP verification, login, Google OAuth
│   │   │   ├── auth.controller.js
│   │   │   ├── auth.dto.js
│   │   │   ├── auth.repository.js         # Redis OTP CRUD
│   │   │   ├── auth.route.js
│   │   │   └── auth.service.js
│   │   ├── message/                       # Anonymous/public messaging & paginated inbox
│   │   │   ├── message.controller.js
│   │   │   ├── message.dto.js
│   │   │   ├── message.repository.js
│   │   │   ├── message.route.js
│   │   │   └── message.service.js
│   │   └── user/                          # User repository & profile picture upload
│   │       ├── user.controller.js
│   │       ├── user.repository.js
│   │       ├── user.route.js
│   │       └── user.service.js
│   ├── common/
│   │   ├── cache/redis.js                 # ioredis client wrapper
│   │   ├── db/                            # Mongoose connection & models (User, Message, legacy OTP)
│   │   ├── email/nodemailer.js            # Gmail SMTP transporter
│   │   ├── error/error.js                 # AppError class & shared error instances
│   │   ├── multer/multer.js               # Multer diskStorage & MIME filter
│   │   └── utils/                         # bcrypt, google.auth, jwt, otp, size, time helpers
│   ├── middleware/
│   │   ├── auth.middleware.js             # authGuard (Bearer JWT verification)
│   │   ├── error.middleware.js            # globalErrorHandler
│   │   ├── file.validation.middleware.js  # fileValidation (file-type magic byte check)
│   │   └── validation.js                  # Generic Zod validationMiddleware
│   └── templates/
│       └── emails/otp.template.js         # HTML OTP verification email template
├── .env                                   # Environment variables (DO NOT commit real secrets)
├── .gitignore
└── package.json
```

---

## 8. Database Design

- **MongoDB (`users` & `messages`):**
  - `User` (`src/common/db/user.model.js`): `userName`, unique `email`, conditional `password` (for `local` provider), `profilePicture`, `provider` (`local` | `google` | `facebook`), `isVerified`, `isDeleted`, and timestamps.
  - `Message` (`src/common/db/message.model.js`): `content`, optional `sender` (`ref: "User"`), required `receiver` (`ref: "User"`), `isDeleted`, and timestamps.
  - `OTP` (`src/common/db/otp.model.js`): Legacy MongoDB TTL model superseded by Redis.
- **Redis:** Stores verification codes under `OTP:<userId>` with a 10-minute TTL on registration and 5-minute TTL on OTP resend.

See [docs/DATABASE_DESIGN.md](./docs/DATABASE_DESIGN.md) for full schemas, ER diagrams, and observed edge cases.

---

## 9. API Documentation Overview

Base URL: `http://localhost:3000/api`

| Module      | Method & Path                               | Auth       | Description                                       |
| :---------- | :------------------------------------------ | :--------- | :------------------------------------------------ |
| **Auth**    | `POST /api/auth/register`                   | Public     | Register a local account and send OTP email       |
| **Auth**    | `PATCH /api/auth/verify-otp`                | Public     | Verify account email with 6-digit OTP             |
| **Auth**    | `POST /api/auth/resend-otp`                 | Public     | Regenerate and resend 6-digit OTP                 |
| **Auth**    | `POST /api/auth/login`                      | Public     | Login with email/password and get JWT             |
| **Auth**    | `POST /api/auth/login-google`               | Public     | Login or register using Google ID token           |
| **User**    | `POST /api/user/upload-profile-pic/:userId` | Public\*   | Upload profile picture (`pp` field, max 10 MB)    |
| **Message** | `POST /api/message/send-anonymous`          | Public     | Send an anonymous message to `receiverId`         |
| **Message** | `POST /api/message/send-public`             | Bearer JWT | Send a message with authenticated `sender`        |
| **Message** | `GET /api/message/`                         | Bearer JWT | Get paginated received messages (`limit`, `page`) |

_\*See [docs/API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md) for full request/response payloads and known caveats (including missing `authGuard` on profile picture upload and `AppError` import issue in `authGuard`)._

---

## 10. Authentication & Authorization

- **Password Security:** Passwords are hashed using `bcrypt` with 10 salt rounds (`src/common/utils/bcrypt.js`).
- **Email Verification Gate:** Local users cannot log in until `isVerified` is set to `true` via `/api/auth/verify-otp`.
- **JWT Tokens:** `POST /api/auth/login` and `POST /api/auth/login-google` issue HS256 JWTs signed with `process.env.JWT_SECRET` (`expiresIn: "1h"`, payload `{ name, email, sub }`).
- **Route Guard:** `authGuard` (`src/middleware/auth.middleware.js`) validates `Authorization: Bearer <token>` and populates `req.user` on protected message routes.

---

## 11. Installation and Setup Instructions

1. **Clone the repository and install dependencies:**
   ```bash
   git clone <your-repository-url>
   cd "Saraha app"
   npm install
   ```
2. **Ensure `uploads/` exists** in the project root (`mkdir uploads`).
3. **Configure `.env`** (see Section 12).

For detailed prerequisites and troubleshooting, see [docs/SETUP_GUIDE.md](./docs/SETUP_GUIDE.md).

---

## 12. Environment Variables Configuration

Create a `.env` file in the project root with the following keys:

```env
DB_URL=mongodb://127.0.0.1:27017/saraha
REDIS_URL=redis://127.0.0.1:6379
JWT_SECRET=your_strong_random_jwt_secret
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password
```

> **Important GitHub Security Warning:** In the current repository, `.gitignore` does not ignore `.env` (line 6 contains placeholder text instead of `.env`), and `.env` is tracked in git history. Before publishing to GitHub, update `.gitignore` to ignore `.env`, remove `.env` from git tracking (`git rm --cached .env`), purge it from history if needed, and rotate all credentials.

---

## 13. How to Run the Project

```bash
# Development mode (auto-restarts on file changes via node --watch)
npm run dev

# Standard mode
node src/server.js
```

The server listens on **port `3000`** (`http://localhost:3000`).

---

## 14. Usage Examples

### Register & Verify Account

```bash
# 1. Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"userName":"johndoe","email":"john@example.com","password":"Password123!"}'

# 2. Verify OTP (from email)
curl -X PATCH http://localhost:3000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","code":"123456"}'

# 3. Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"Password123!"}'
```

### Send & Read Messages

```bash
# Send anonymous message
curl -X POST http://localhost:3000/api/message/send-anonymous \
  -H "Content-Type: application/json" \
  -d '{"receiverId":"<user-object-id>","content":"Hello anonymously!"}'

# Send public message (requires JWT)
curl -X POST http://localhost:3000/api/message/send-public \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{"receiverId":"<user-object-id>","content":"Hello from me!"}'

# Get inbox messages
curl "http://localhost:3000/api/message?limit=10&page=1" \
  -H "Authorization: Bearer <your-jwt-token>"
```

---

## 15. Future Improvements

Based on verified gaps and unused schema fields in the current codebase:

- **Security & Bug Fixes:**
  - Import `AppError` in `src/middleware/auth.middleware.js` and return `401` on invalid/expired JWTs.
  - Add `authGuard` and user-ownership checks to `POST /api/user/upload-profile-pic/:userId`, guard against missing `req.file` in `fileValidation`, and generate unique upload filenames.
  - Replace plain `new Error(...)` throws in `auth.service.js` with `AppError` status codes (`409` / `400`).
  - Fix `sender` populate field selection in `message.repository.js` (`"userName email"` instead of `"username email"`).
  - Move hardcoded port, CORS origin, Nodemailer `from` address, and Google Client ID to `.env`.
- **Feature Completion:**
  - Implement soft deletion using the existing `isDeleted` fields on `User` and `Message`.
  - Implement Facebook OAuth (`provider: "facebook"`), password reset, and user profile endpoints.
  - Serve uploaded profile pictures statically or migrate to cloud object storage.
- **Quality & Ops:**
  - Add automated unit/integration tests, rate limiting, MongoDB compound indexes on `Message`, and clean up legacy `src/common/db/otp.model.js` and debug `console.log` statements.

---

## 16. Contributors

- **mohamedahmedgalal246@gmail.com** (Verified from Git commit history)
