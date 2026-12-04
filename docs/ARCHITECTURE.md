# System Architecture

## 1. Overview

The **Saraha App** backend is a Node.js (ESM) RESTful API built with **Express 5** and structured around a **modular, layered architecture**. Application logic is organized by business domain under `src/app/` (`auth`, `user`, `message`), supported by shared infrastructure under `src/common/`, cross-cutting Express middleware under `src/middleware/`, and email HTML templates under `src/templates/`.

> **Note:** This repository contains **only the backend API**. `src/server.js` configures CORS for `http://localhost:4200`, indicating integration with an external frontend client (not included in this repository).

---

## 2. Architectural Style & Layering

Each domain module follows a consistent 4–5 file layered pattern:

| Layer | Responsibility | Examples |
| :--- | :--- | :--- |
| **Routing (`*.route.js`)** | Defines HTTP methods, URL paths, and attaches route-level middleware (auth, validation, file upload). | `src/app/auth/auth.route.js`, `src/app/user/user.route.js`, `src/app/message/message.route.js` |
| **DTO / Validation (`*.dto.js`)** | Defines Zod schemas to validate and sanitize incoming `req.body` payloads. | `src/app/auth/auth.dto.js`, `src/app/message/message.dto.js` |
| **Controller (`*.controller.js`)** | Extracts parameters/body/user context from `req`, delegates to services, and formats JSON HTTP responses. Forwards errors via `next(error)`. | `src/app/auth/auth.controller.js`, `src/app/user/user.controller.js`, `src/app/message/message.controller.js` |
| **Service (`*.service.js`)** | Encapsulates business logic, orchestrates repositories, utilities, and external integrations (email, OAuth, hashing, JWT). | `src/app/auth/auth.service.js`, `src/app/user/user.service.js`, `src/app/message/message.service.js` |
| **Repository (`*.repository.js`)** | Isolates data-access queries to Mongoose models (`User`, `Message`) and Redis cache keys (`OTP:<userId>`). | `src/app/auth/auth.repository.js`, `src/app/user/user.repository.js`, `src/app/message/message.repository.js` |

### High-Level Architecture Diagram

```mermaid
flowchart LR
    Client["Client Application<br/>(CORS: http://localhost:4200)"] --> Server["Express Server<br/>(src/server.js :3000)"]
    Server --> Router["Main Router (/api)<br/>(src/route.js)"]

    Router --> AuthRoute["/api/auth<br/>(auth.route.js)"]
    Router --> UserRoute["/api/user<br/>(user.route.js)"]
    Router --> MsgRoute["/api/message<br/>(message.route.js)"]

    AuthRoute --> ValMW["validationMiddleware<br/>(Zod DTO)"]
    UserRoute --> MulterMW["Multer Upload +<br/>fileValidation"]
    MsgRoute --> AuthMW["authGuard<br/>(JWT Verify)"]
    MsgRoute --> ValMW

    AuthRoute --> AuthCtrl["auth.controller"]
    UserRoute --> UserCtrl["user.controller"]
    MsgRoute --> MsgCtrl["message.controller"]

    AuthCtrl --> AuthSvc["auth.service"]
    UserCtrl --> UserSvc["user.service"]
    MsgCtrl --> MsgSvc["message.service"]

    AuthSvc --> AuthRepo["auth.repository"]
    AuthSvc --> UserRepo["user.repository"]
    UserSvc --> UserRepo
    MsgSvc --> MsgRepo["message.repository"]
    MsgSvc --> UserRepo

    AuthRepo --> Redis[("Redis Cache<br/>(ioredis)")]
    UserRepo --> Mongo[("MongoDB<br/>(Mongoose)")]
    MsgRepo --> Mongo

    AuthSvc --> Gmail["Gmail SMTP<br/>(Nodemailer)"]
    AuthSvc --> GoogleOAuth["Google OAuth2<br/>(google-auth-library)"]
    UserSvc --> LocalFS["Local Disk<br/>(./uploads)"]

    Server --> ErrMW["globalErrorHandler<br/>(error.middleware.js)"]
```

---

## 3. Application Bootstrap & Lifecycle

Entry point: [`src/server.js`](../src/server.js)

1. **Environment Loading:** Imports `"dotenv/config"` as the very first statement so `process.env` is populated before other modules initialize connections (MongoDB, Redis, Nodemailer).
2. **Database Initialization:** Side-effect imports `./common/db/connection.js`, which immediately calls `mongoose.connect(process.env.DB_URL)`.
3. **Global Middleware:**
   - `express.json()` parses JSON request bodies.
   - `cors({ origin: ["http://localhost:4200"] })` enables CORS for the local frontend origin.
4. **Route Mounting:** Mounts the unified router from [`src/route.js`](../src/route.js) under `/api`:
   - `/api/auth` -> `authRouter`
   - `/api/user` -> `userRouter`
   - `/api/message` -> `messageRouter`
5. **Global Error Handling:** Registers `globalErrorHandler` after all routes.
6. **HTTP Server & Graceful Shutdown:** Listens on hardcoded port `3000`. Registers `SIGINT` and `SIGTERM` handlers that close the HTTP server and call `mongoose.disconnect()` before exiting. (Note: Redis client `client.quit()` is not explicitly called during shutdown.)

---

## 4. Request Processing Flow

### Typical Authenticated Request (`GET /api/message` or `POST /api/message/send-public`)

```mermaid
sequenceDiagram
    participant C as Client
    participant AG as authGuard
    participant V as validationMiddleware
    participant CTRL as message.controller
    participant SVC as message.service
    participant UREPO as user.repository
    participant MREPO as message.repository
    participant DB as MongoDB

    C->>AG: Request + Authorization: Bearer <JWT>
    AG->>AG: jwt.verify(token, JWT_SECRET)
    AG-->>C: Error if missing/invalid
    AG->>V: req.user = payload; next()
    Note over V: Runs on POST /send-public
    V->>V: z.safeParse(sendMessageDto, req.body)
    V-->>C: 400 AppError if invalid
    V->>CTRL: req.body = data; next()
    CTRL->>SVC: sendMessage(content, receiverId, senderId)
    SVC->>UREPO: findUserById(receiverId)
    UREPO->>DB: User.findById(receiverId)
    DB-->>SVC: User | null
    SVC-->>C: 404 userNotFoundError if null
    SVC->>MREPO: sendMessage(senderId, receiverId, content)
    MREPO->>DB: Message.create(...)
    DB-->>CTRL: Created document
    CTRL-->>C: 200 { message, success: true }
```

### Registration & Email Verification Flow

1. Client calls `POST /api/auth/register` with `{ userName, email, password }`.
2. `authService.register` checks `userRepository.findUserByEmail(email)`, hashes the password with `bcrypt` (10 salt rounds), and saves the `User` with `isVerified: false`.
3. Generates a cryptographically random 6-digit OTP via `crypto.randomInt(100000, 999999)` (`src/common/utils/otp.js`).
4. Stores `OTP:<userId>` in Redis with a 10-minute TTL (`convertToSeconds(10, "m") = 600` seconds).
5. Renders HTML from `src/templates/emails/otp.template.js` and sends it via Nodemailer (`src/common/email/nodemailer.js`).
6. User submits `PATCH /api/auth/verify-otp` with `{ email, code }`; `authService.verifyAccount` validates against Redis, sets `isVerified: true` on `User`, and deletes the Redis OTP key.

---

## 5. Cross-Module Communication & Shared Infrastructure

- **Cross-Module Dependencies:**
  - `auth.service.js` imports `user.repository.js` directly to look up, create, and verify users instead of duplicating user queries.
  - `message.service.js` imports `user.repository.js` directly to verify that receivers (and requesting users) exist before creating or fetching messages.
- **Shared Modules (`src/common/`):**
  - `db/`: Mongoose connection and schema definitions (`User`, `Message`, and legacy `OTP`).
  - `cache/redis.js`: `ioredis` client wrapper exposing `set(key, value, ttl)`, `get(key)`, and `del(key)`.
  - `email/nodemailer.js`: Gmail SMTP transporter and `sendEmail(to, subject, html)`.
  - `error/error.js`: `AppError` class and pre-instantiated domain error constants (`userNotFoundError`, `otpNotFoundError`, `invalidOTPError`, `userNotVerifiedError`, `invalidCredentialsError`).
  - `multer/multer.js`: Multer disk storage configuration (`uploads/` folder) with MIME pre-filter and size limits.
  - `utils/`: Helpers for `bcrypt`, `google.auth` (`OAuth2Client`), `jwt`, `otp`, `size` (`toBytes`), and `time` (`convertToMS`, `convertToSeconds`).
- **Middleware (`src/middleware/`):**
  - `auth.middleware.js`: `authGuard` extracts Bearer JWT from `Authorization` header and attaches decoded claims to `req.user`.
  - `validation.js`: Generic Zod body validator factory `validationMiddleware(dto)` that replaces `req.body` with parsed/transformed data.
  - `file.validation.middleware.js`: `fileValidation` reads the uploaded file buffer and verifies its magic bytes via `file-type` (`image/jpeg`, `image/png`); deletes invalid files using `fs.unlinkSync`.
  - `error.middleware.js`: `globalErrorHandler` logs errors and responds with `{ message, success: false }` using `error.statusCode || 500`.

---

## 6. External Integrations

| Integration | Library | Purpose | Configuration Source |
| :--- | :--- | :--- | :--- |
| **MongoDB** | `mongoose` (`^9.12.1`) | Primary persistent data store (`users`, `messages`) | `process.env.DB_URL` |
| **Redis (Upstash TLS)** | `ioredis` (`^6.1.0`) | Ephemeral OTP storage with automatic TTL expiration | `process.env.REDIS_URL` |
| **Gmail SMTP** | `nodemailer` (`^10.5.0`) | Transactional OTP verification emails | `process.env.EMAIL_USER`, `process.env.EMAIL_PASS` |
| **Google OAuth 2.0** | `google-auth-library` (`^11.3.4`) | Verifies Google ID tokens (`verifyIdToken`) | Hardcoded Client ID in `src/common/utils/google.auth.js` |

---

## 7. Observed Architectural Gaps & Technical Debt

The following items were identified directly in the current codebase:

1. **Missing `AppError` Import in `authGuard`:** [`src/middleware/auth.middleware.js`](../src/middleware/auth.middleware.js) instantiates `new AppError(...)` without importing `AppError`, causing missing-header/token checks to throw `ReferenceError` (HTTP `500`) instead of HTTP `401`.
2. **File Upload Edge Cases & Unprotected Route:**
   - `POST /api/user/upload-profile-pic/:userId` does not apply `authGuard`, allowing unauthenticated uploads by `userId`.
   - `fileValidation` accesses `req.file.path` before checking if `req.file` exists (throws `TypeError` -> `500` when no file is uploaded).
   - `multer` saves files using `file.originalname`, risking filename collisions/overwrites, and `uploads/` is not served via `express.static`.
3. **Legacy Unused `OTP` Model:** [`src/common/db/otp.model.js`](../src/common/db/otp.model.js) remains in the codebase after OTP storage moved from MongoDB to Redis.
4. **Hardcoded Settings:** Server port (`3000`), CORS origin (`http://localhost:4200`), Google OAuth Client ID (`src/common/utils/google.auth.js`), and Nodemailer `from` email address (`src/common/email/nodemailer.js`) are hardcoded rather than read from environment variables.
5. **Unimplemented Schema Fields:** `User.provider` includes `"facebook"` and both `User` and `Message` schemas include `isDeleted`, but Facebook OAuth and soft-delete behaviors are not implemented.
6. **Message Sender Populate Mismatch:** [`src/app/message/message.repository.js`](../src/app/message/message.repository.js) uses `select: "username email"`, whereas the `User` schema field is `userName` (camelCase), preventing `userName` from being populated.
