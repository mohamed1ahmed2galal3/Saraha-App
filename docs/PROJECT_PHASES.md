# Project Development Phases

This document organizes the development history of the **Saraha App** backend into logical phases derived directly from the repository's **Git commit history** (`d6832bd` through `d8611e5`) and the verified source code.

---

## Summary Timeline (From Git History)

| Phase | Commit(s) | Date | Focus Area | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 1** | `d6832bd` | 2026-11-13 | Core Project Setup, Database Models & Initial Auth | Completed (evolved in Phases 2–3) |
| **Phase 2** | `7629d09` | 2026-11-20 | Input Validation (Zod), Error Handling & Google OAuth | Completed |
| **Phase 3** | `8034311`, `f64fe4d` | 2026-11-25 | Redis Caching for OTP Management | Completed |
| **Phase 4** | `42639fb`, `ef999e9`, `9074f3f` | 2026-11-27 – 2026-12-01 | File Upload Pipeline, Environment Config & Profile Picture | Completed (with partial security/serving gaps) |
| **Phase 5** | `d8611e5` | 2026-12-04 | Anonymous & Public Messaging + JWT Auth Guard | Completed (with minor bugs/unimplemented features) |

---

## Phase 1 – Core Setup, Database Schemas & Initial Authentication

**Verified Commit:** `d6832bd` — `Initial commit` (2026-11-13)

### Objective
Establish the Express application skeleton, MongoDB connection, core Mongoose schemas, email delivery service, and foundational local authentication flow.

### Features Implemented
- Express server bootstrap (`src/server.js`) with JSON body parsing and graceful `SIGINT`/`SIGTERM` shutdown.
- Main `/api` router (`src/route.js`) and modular `src/app/{auth,user,message}` directory layout (with `user` and `message` initially scaffolded as empty placeholder files).
- Mongoose schemas for `User`, `Message`, and `OTP` (`src/common/db/`).
- Nodemailer Gmail SMTP integration (`src/common/email/nodemailer.js`) and branded HTML OTP email template (`src/templates/emails/otp.template.js`).
- Initial authentication endpoints and services (`register`, `verify-otp`, `resend-otp`, `login`) initially backed by the MongoDB `OTP` collection.
- Time conversion utility (`src/common/utils/time.js`).

### Relevant Modules & Files
- [`src/server.js`](../src/server.js), [`src/route.js`](../src/route.js)
- [`src/common/db/connection.js`](../src/common/db/connection.js), [`src/common/db/user.model.js`](../src/common/db/user.model.js), [`src/common/db/message.model.js`](../src/common/db/message.model.js), [`src/common/db/otp.model.js`](../src/common/db/otp.model.js)
- [`src/common/email/nodemailer.js`](../src/common/email/nodemailer.js), [`src/templates/emails/otp.template.js`](../src/templates/emails/otp.template.js)
- [`src/app/auth/*`](../src/app/auth/), [`src/app/user/user.repository.js`](../src/app/user/user.repository.js)

### Current Status & Remaining Work
- **Status:** Implemented and superseded in later phases (OTP storage moved to Redis in Phase 3).
- **Remaining Work:** Remove or archive unused legacy `src/common/db/otp.model.js`.

---

## Phase 2 – Request Validation, Centralized Error Handling & Google OAuth

**Verified Commit:** `7629d09` — `feat(auth): add Zod validation and Google OAuth login` (2026-11-20)

### Objective
Standardize request payload validation, centralize error handling, modularize cryptographic/auth utilities, and add social login via Google OAuth 2.0.

### Features Implemented
- Zod DTO schemas (`registerData`, `loginData`, `verifyEmailData`, `sendOTPData`, `loginWithGoogleData`) in `src/app/auth/auth.dto.js`.
- Generic `validationMiddleware` (`src/middleware/validation.js`) using `z.safeParse`.
- Custom `AppError` class and pre-defined domain error instances (`src/common/error/error.js`) paired with `globalErrorHandler` (`src/middleware/error.middleware.js`).
- Extracted reusable helpers: `bcrypt.js` (hashing/comparison), `jwt.js` (token generation), `otp.js` (cryptographic 6-digit OTP via `crypto.randomInt`), and `google.auth.js` (`OAuth2Client.verifyIdToken`).
- `POST /api/auth/login-google` endpoint supporting login and automatic account creation (`provider: "google"`, `isVerified: true`).
- CORS configured in `src/server.js` for `http://localhost:4200`.

### Relevant Modules & Files
- [`src/app/auth/auth.dto.js`](../src/app/auth/auth.dto.js), [`src/app/auth/auth.route.js`](../src/app/auth/auth.route.js), [`src/app/auth/auth.controller.js`](../src/app/auth/auth.controller.js), [`src/app/auth/auth.service.js`](../src/app/auth/auth.service.js)
- [`src/middleware/validation.js`](../src/middleware/validation.js), [`src/middleware/error.middleware.js`](../src/middleware/error.middleware.js)
- [`src/common/error/error.js`](../src/common/error/error.js), [`src/common/utils/bcrypt.js`](../src/common/utils/bcrypt.js), [`src/common/utils/jwt.js`](../src/common/utils/jwt.js), [`src/common/utils/otp.js`](../src/common/utils/otp.js), [`src/common/utils/google.auth.js`](../src/common/utils/google.auth.js)

### Current Status & Remaining Work
- **Status:** Implemented.
- **Remaining Work:**
  - Replace plain `new Error(...)` throws in `auth.service.js` (`"User already exists"`, `"User is already verified"`) with `AppError` instances carrying proper `4xx` HTTP status codes.
  - Guard against Google OAuth users (`password === undefined`) attempting local `/api/auth/login`.
  - Move hardcoded Google OAuth Client ID (`audience`) into `.env`.
  - Remove dead `s;` token on line 9 of `src/common/utils/bcrypt.js`.

---

## Phase 3 – Redis OTP Caching

**Verified Commits:**
- `8034311` — `feat(auth): implement Redis caching for OTP management and update time conversion utility` (2026-11-25)
- `f64fe4d` — `fix(redis): add TODO to move Redis connection string to .env file` (2026-11-25)

### Objective
Offload ephemeral OTP storage from MongoDB to Redis with automatic key expiration (`EX` TTL).

### Features Implemented
- `ioredis` client wrapper (`src/common/cache/redis.js`) providing `set(key, value, ttl)`, `get(key)`, and `del(key)`.
- Added `convertToSeconds` to `src/common/utils/time.js`.
- Refactored `src/app/auth/auth.repository.js` to store and retrieve OTP codes under `OTP:<userId>` in Redis rather than MongoDB.
- Updated `auth.service.js` to pass TTL in seconds (`10m` on register, `5m` on resend).

### Relevant Modules & Files
- [`src/common/cache/redis.js`](../src/common/cache/redis.js)
- [`src/common/utils/time.js`](../src/common/utils/time.js)
- [`src/app/auth/auth.repository.js`](../src/app/auth/auth.repository.js), [`src/app/auth/auth.service.js`](../src/app/auth/auth.service.js)

### Current Status & Remaining Work
- **Status:** Implemented.
- **Remaining Work:**
  - Disconnect Redis cleanly during server shutdown (`client.quit()`).
  - Align TTL comment vs duration in `resendOTP` (comment says `10 minutes`, code passes `5` minutes).

---

## Phase 4 – File Upload Pipeline, Environment Configuration & User Profile Picture

**Verified Commits:**
- `42639fb` — `feat(upload): implement file upload and validation middleware` (2026-11-27)
- `ef999e9` — `feat(env): add dotenv configuration and update environment variables usage` (2026-11-29)
- `9074f3f` — `feat(profile): implement profile picture upload functionality and update user model` (2026-12-01)

### Objective
Externalize secrets/connection URLs via `dotenv` and implement secure image upload and profile picture persistence for users.

### Features Implemented
- Multer disk upload utility (`src/common/multer/multer.js`) saving images to `uploads/` with MIME filter and size limit (`10 MB` on profile route).
- Magic-number file signature validation middleware (`src/middleware/file.validation.middleware.js`) using `file-type` (`image/jpeg`, `image/png`) with automatic deletion (`fs.unlinkSync`) of invalid uploads.
- Byte-size conversion utility (`src/common/utils/size.js`).
- `dotenv/config` integration across `server.js`, `connection.js`, `redis.js`, `nodemailer.js`, and `jwt.js`.
- Added `profilePicture` field to `User` schema (`src/common/db/user.model.js`).
- Implemented `POST /api/user/upload-profile-pic/:userId` across `user.route.js`, `user.controller.js`, `user.service.js`, and `user.repository.js`.

### Relevant Modules & Files
- [`src/common/multer/multer.js`](../src/common/multer/multer.js), [`src/middleware/file.validation.middleware.js`](../src/middleware/file.validation.middleware.js), [`src/common/utils/size.js`](../src/common/utils/size.js)
- [`src/app/user/user.route.js`](../src/app/user/user.route.js), [`src/app/user/user.controller.js`](../src/app/user/user.controller.js), [`src/app/user/user.service.js`](../src/app/user/user.service.js), [`src/app/user/user.repository.js`](../src/app/user/user.repository.js)
- [`src/common/db/user.model.js`](../src/common/db/user.model.js)

### Current Status & Remaining Work
- **Status:** Implemented (with known security and validation gaps).
- **Remaining Work:**
  - Protect `POST /api/user/upload-profile-pic/:userId` with `authGuard` and verify ownership (`req.user.sub === req.params.userId`).
  - Guard `if (!req.file)` inside `fileValidation` before accessing `req.file.path`.
  - Generate unique filenames in Multer to avoid overwriting existing files with the same `originalname`.
  - Serve `uploads/` statically (or integrate cloud object storage) so stored `profilePicture` paths are retrievable by clients.
  - Fix `case "GB"` calculation in `src/common/utils/size.js` (missing third `* 1024`).
  - Remove `.env` from git tracking and fix `.gitignore`.

---

## Phase 5 – Anonymous & Public Messaging and Route Authorization

**Verified Commit:** `d8611e5` — `feat(message): implement message sending and retrieval functionality with validation` (2026-12-04)

### Objective
Deliver the core Saraha messaging functionality—allowing both anonymous and authenticated public messages to be sent to users, and enabling authenticated users to view their paginated inbox.

### Features Implemented
- JWT authentication guard (`authGuard` in `src/middleware/auth.middleware.js`) attaching decoded payload to `req.user`.
- Message Zod DTO (`sendMessageDto` in `src/app/message/message.dto.js`) validating `content` (1–200 chars) and `receiverId` (valid Mongoose `ObjectId`).
- `POST /api/message/send-anonymous` (unauthenticated; `sender` omitted).
- `POST /api/message/send-public` (protected by `authGuard`; `sender` set to `req.user.sub`).
- `GET /api/message/` (protected by `authGuard`; paginated inbox sorted newest-first, populating `sender`).
- Mounted `/api/message` in `src/route.js`.

### Relevant Modules & Files
- [`src/middleware/auth.middleware.js`](../src/middleware/auth.middleware.js)
- [`src/app/message/message.dto.js`](../src/app/message/message.dto.js), [`src/app/message/message.route.js`](../src/app/message/message.route.js), [`src/app/message/message.controller.js`](../src/app/message/message.controller.js), [`src/app/message/message.service.js`](../src/app/message/message.service.js), [`src/app/message/message.repository.js`](../src/app/message/message.repository.js)
- [`src/route.js`](../src/route.js)

### Current Status & Remaining Work
- **Status:** Implemented (with minor bugs).
- **Remaining Work:**
  - Import `AppError` in `src/middleware/auth.middleware.js` so missing auth headers/tokens return `401` instead of `500`.
  - Fix `populate` field selection in `message.repository.js` from `"username email"` to `"userName email"`.
  - Cast/validate `limit` and `page` query parameters in `GET /api/message/`.
  - Remove debug `console.log(1/2/3)` statements in message controller, service, and repository.
  - Implement unbuilt features hinted at by schemas/dependencies: message deletion (`isDeleted`), user profile retrieval/soft-deletion, and Facebook OAuth (`provider: "facebook"`).
