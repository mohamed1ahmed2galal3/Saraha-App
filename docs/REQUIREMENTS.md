# Functional & Non-Functional Requirements

This document captures the verified **Functional Requirements (FR)** and **Non-Functional Requirements (NFR)** of the **Saraha App** backend based strictly on the current source code.

---

## 1. Functional Requirements

| ID | Requirement Name | Description | Related Feature / Module | Implementation Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-01** | Local User Registration | Users can register with `userName` (3–20 chars), `email`, and `password` (min 8 chars). Passwords are hashed with bcrypt before storage, and duplicate emails are rejected. | Auth (`POST /api/auth/register`, `auth.service.js`, `user.repository.js`) | **Implemented** *(Note: duplicate email throws a `500` plain `Error` instead of `409`)* |
| **FR-02** | Email OTP Generation & Delivery | Upon registration, the system generates a cryptographically random 6-digit OTP, stores it in Redis (`OTP:<userId>`) for 10 minutes, and emails it using an HTML template via Gmail SMTP. | Auth / Cache / Email (`auth.service.js`, `redis.js`, `nodemailer.js`, `otp.template.js`) | **Implemented** |
| **FR-03** | Account Email Verification (OTP) | Unverified users can submit their `email` and 6-digit `code` to verify their account (`isVerified: true`), after which the OTP is deleted from Redis. | Auth (`PATCH /api/auth/verify-otp`, `auth.service.js`, `auth.repository.js`) | **Implemented** |
| **FR-04** | Resend Verification OTP | Unverified users can request a new OTP. Any existing OTP for that user is deleted from Redis, and a new 6-digit code (5-minute TTL) is emailed. | Auth (`POST /api/auth/resend-otp`, `auth.service.js`) | **Implemented** |
| **FR-05** | Local User Login (JWT) | Verified users can authenticate with `email` and `password` to receive a signed 1-hour JWT (`{ name, email, sub }`). Unverified accounts are blocked (`403`). | Auth (`POST /api/auth/login`, `auth.service.js`, `jwt.js`) | **Implemented** *(Note: Google-registered users without a password are not gracefully handled if calling local login)* |
| **FR-06** | Google OAuth 2.0 Login | Users can sign in using a Google ID token. New Google users are automatically created with `provider: "google"` and `isVerified: true`, and receive a 1-hour JWT. | Auth (`POST /api/auth/login-google`, `google.auth.js`) | **Implemented** |
| **FR-07** | Facebook OAuth Login | `User.provider` schema enum includes `"facebook"`, indicating planned Facebook login support. | User Model (`user.model.js`) | **Not Implemented** |
| **FR-08** | Profile Picture Upload | A user's profile picture can be uploaded via `multipart/form-data` (field `pp`, max 10 MB), validated for JPEG/PNG MIME and magic bytes, saved to `uploads/`, and linked on `User.profilePicture`. | User (`POST /api/user/upload-profile-pic/:userId`, `multer.js`, `file.validation.middleware.js`) | **Partial** *(Works for valid uploads, but lacks `authGuard`, crashes with `500` if file is omitted, overwrites matching filenames, and `uploads/` is not served statically)* |
| **FR-09** | Send Anonymous Message | Any visitor can send a 1–200 character message to an existing user (`receiverId`) without authentication; `sender` is omitted. | Message (`POST /api/message/send-anonymous`, `message.service.js`, `message.dto.js`) | **Implemented** |
| **FR-10** | Send Public Message | Authenticated users (`authGuard`) can send a 1–200 character message to an existing user (`receiverId`) with their `userId` (`req.user.sub`) recorded as `sender`. | Message (`POST /api/message/send-public`, `auth.middleware.js`, `message.service.js`) | **Implemented** |
| **FR-11** | Retrieve Received Messages | Authenticated users can retrieve their received messages paginated by `limit` and `page`, sorted newest-first (`createdAt: -1`), with `sender` populated. | Message (`GET /api/message/`, `message.service.js`, `message.repository.js`) | **Partial** *(Works, but `sender` populate uses `"username email"` instead of `"userName email"`, `isDeleted` is not filtered, and query params are not Zod-validated)* |
| **FR-12** | Soft Deletion (Users & Messages) | `isDeleted` boolean flags exist on both `User` and `Message` schemas. | DB Models (`user.model.js`, `message.model.js`) | **Not Implemented** |
| **FR-13** | User Profile Retrieval / Password Reset | Retrieving user profile details, updating account info, or resetting forgotten passwords. | User / Auth | **Not Implemented** |

---

## 2. Non-Functional Requirements

The following assessment is strictly grounded in observable code and configuration.

### 2.1 Security

| Aspect | Observed Evidence in Code | Assessment / Gap |
| :--- | :--- | :--- |
| **Password Hashing** | `bcrypt` with 10 salt rounds (`src/common/utils/bcrypt.js`). Password is removed from `/register` response (`delete userResponse.password`). | **Satisfied for password storage.** However, `findUserByEmail` / `findUserById` do not strip `password` by default if returned elsewhere. |
| **Token Authentication** | `jsonwebtoken` signs 1-hour JWTs with `process.env.JWT_SECRET`; `authGuard` verifies Bearer tokens (`src/middleware/auth.middleware.js`). | **Partial.** `authGuard` misses `AppError` import (causing `500` on missing token), and invalid/expired JWT errors return `500` instead of `401`. |
| **Route Authorization** | `authGuard` protects `/api/message/send-public` and `GET /api/message/`. | **Gap:** `POST /api/user/upload-profile-pic/:userId` has no `authGuard` or ownership check. |
| **File Upload Security** | Two-layer validation: Multer MIME filter + 10 MB size cap (`multer.js`) AND magic-byte signature verification via `file-type` (`file.validation.middleware.js`), unlinking invalid files. | **Partial.** Uses unsanitized `file.originalname` on disk (risk of filename collisions/overwrites). |
| **CORS** | Restricted to `http://localhost:4200` (`src/server.js`). | **Implemented** (hardcoded origin). |
| **Secrets Management** | `dotenv` loads `.env` (`DB_URL`, `REDIS_URL`, `JWT_SECRET`, `EMAIL_USER`, `EMAIL_PASS`). | **Critical Gap:** `.env` containing live credentials is currently committed to git because `.gitignore` lacks an `.env` rule. Google Client ID and sender email are hardcoded in source. |
| **Rate Limiting & HTTP Hardening** | No rate-limiting middleware (e.g., on `/login`, `/resend-otp`, `/send-anonymous`) or security headers (`helmet`) present. | **Not Implemented.** |

### 2.2 Data Validation

- **Evidence:** Zod (`^4.6.7`) DTOs enforce strict input constraints via `validationMiddleware` (`src/middleware/validation.js`) on all `/api/auth/*` endpoints and `POST /api/message/send-anonymous` & `/send-public` (including `Types.ObjectId.isValid` check for `receiverId`, email normalization, password min length, and message length bounds).
- **Gaps:** `GET /api/message/` query parameters (`limit`, `page`) are not validated via Zod, and `POST /api/user/upload-profile-pic/:userId` does not validate `:userId` format or handle missing `req.file` cleanly inside `fileValidation`.

### 2.3 Performance

- **Evidence:** Ephemeral OTPs are stored in Redis (`ioredis`) with native key TTL (`EX`) rather than querying MongoDB on every OTP check. Message retrieval uses server-side pagination (`limit` and `skip`) and excludes `__v` and `updatedAt`.
- **Gaps:** `Message` collection lacks an explicit compound index on `{ receiver: 1, createdAt: -1 }`. `fileValidation` uses synchronous `fs.readFileSync` and `fs.unlinkSync`, which block the Node.js event loop during file inspection/cleanup.

### 2.4 Scalability

- **Evidence:** Stateless JWT authentication (`authGuard`) and externalized Redis OTP state allow horizontal scaling of API instances for auth and messaging.
- **Gaps:** Profile picture uploads are stored on local disk (`uploads/`), which is not shared across multiple server instances without external object storage (e.g., S3/Cloudinary).

### 2.5 Maintainability

- **Evidence:** Clean modular separation (`route -> controller -> service -> repository`), centralized `validationMiddleware` and `globalErrorHandler`, reusable `common/` utilities, and native ES Modules (`"type": "module"`).
- **Gaps:** Contains legacy/unused code (`otp.model.js`, `convertToMS`, `uploadFiles`), debug `console.log(1/2/3)` calls in message flow, a stray `s;` in `bcrypt.js`, a `case "GB"` math bug in `size.js`, and **no automated test suite** (`package.json` defines no test runner or tests).

### 2.6 Reliability

- **Evidence:** Graceful shutdown hooks (`SIGINT`, `SIGTERM`) close the HTTP server and disconnect Mongoose (`src/server.js`). Redis client registers an `"error"` listener (`src/common/cache/redis.js`). Express 5 forwards controller errors via `try/catch` + `next(error)` to `globalErrorHandler`.
- **Gaps:** No startup verification/exit handling if MongoDB or Redis fails initial connection; Redis connection is not explicitly closed in `shutdown()`; `globalErrorHandler` leaks raw internal error messages (e.g., `ReferenceError` or Mongoose errors) with HTTP `500` in responses.

### 2.7 Usability (Developer & API Consumer Experience)

- **Evidence:** Consistent `{ message, success }` JSON envelope across most endpoints, descriptive Zod field-level validation error arrays, and a formatted HTML OTP email template (`src/templates/emails/otp.template.js`).
- **Gaps:** Inconsistent response envelope on `POST /api/user/upload-profile-pic/:userId` (returns `{ id, profilePicture }` without `message` or `success`), no Swagger/OpenAPI spec, and no health-check endpoint (e.g., `GET /health`).
