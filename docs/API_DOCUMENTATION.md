# API Documentation

**Base URL:** `http://localhost:3000/api`  
**Content-Type:** `application/json` (except file upload endpoints, which use `multipart/form-data`)

---

## 1. Global Response & Error Format

### Validation Errors (`validationMiddleware`)
When a request body fails Zod DTO validation, the server responds with HTTP `400`:

```json
{
  "message": [
    "email : Invalid email address"
  ],
  "success": false
}
```

### Global Error Handler (`globalErrorHandler`)
All unhandled or `AppError` exceptions are formatted by [`src/middleware/error.middleware.js`](../src/middleware/error.middleware.js):

```json
{
  "message": "Error description",
  "success": false
}
```

> **Note on Error Status Codes:** Custom `AppError` instances carry explicit HTTP status codes (`400`, `401`, `403`, `404`). Standard `Error` instances (such as `"User already exists"` or `"User is already verified"`) and JWT verification errors default to HTTP `500`. Additionally, [`src/middleware/auth.middleware.js`](../src/middleware/auth.middleware.js) references `AppError` without importing it, so missing `Authorization` headers or tokens currently result in a `500` `ReferenceError` instead of `401`.

---

## 2. Authentication Endpoints (`/api/auth`)

Defined in [`src/app/auth/auth.route.js`](../src/app/auth/auth.route.js).

| Method | Endpoint | Auth Required | Validation DTO | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | No | `registerData` | Register a new local user and send a 6-digit email OTP |
| `PATCH` | `/api/auth/verify-otp` | No | `verifyEmailData` | Verify user email using the 6-digit OTP |
| `POST` | `/api/auth/resend-otp` | No | `sendOTPData` | Invalidate previous OTP and email a new 6-digit OTP |
| `POST` | `/api/auth/login` | No | `loginData` | Authenticate with email/password and receive a JWT |
| `POST` | `/api/auth/login-google` | No | `loginWithGoogleData` | Authenticate or auto-register via Google ID token |

### 2.1 `POST /api/auth/register`

Creates a new user account (`provider: "local"`, `isVerified: false`), hashes the password with bcrypt, caches a 6-digit OTP in Redis for 10 minutes, and sends an HTML verification email.

**Request Body (`registerData`):**

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `userName` | `string` | Required, 3–20 characters, trimmed |
| `email` | `string` | Required, valid email, lowercased |
| `password` | `string` | Required, minimum 8 characters |

**Example Request:**

```json
{
  "userName": "johndoe",
  "email": "john@example.com",
  "password": "Password123!"
}
```

**Success Response (`200 OK`):**

```json
{
  "message": "User registered successfully. Please check your email for the OTP.",
  "success": true,
  "data": {
    "_id": "6750a1b2c3d4e5f6a7b8c9d0",
    "userName": "johndoe",
    "email": "john@example.com",
    "profilePicture": null,
    "provider": "local",
    "isVerified": false,
    "isDeleted": false,
    "createdAt": "2026-12-04T12:00:00.000Z",
    "updatedAt": "2026-12-04T12:00:00.000Z",
    "__v": 0
  }
}
```

**Possible Errors:**
- `400`: Zod validation failure.
- `500`: `"User already exists"` (plain `Error` thrown if email is already registered).

---

### 2.2 `PATCH /api/auth/verify-otp`

Validates the 6-digit OTP against Redis (`OTP:<userId>`), marks the user as `isVerified: true`, and removes the OTP key.

**Request Body (`verifyEmailData`):**

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `email` | `string` | Required, valid email, lowercased |
| `code` | `string` | Required, exact length of 6 characters |

**Example Request:**

```json
{
  "email": "john@example.com",
  "code": "482910"
}
```

**Success Response (`200 OK`):**

```json
{
  "message": "Account verified successfully.",
  "success": true
}
```

**Possible Errors:**
- `400`: `"OTP not found or expired"` (`otpNotFoundError`) or `"Invalid OTP"` (`invalidOTPError`).
- `404`: `"User not found"` (`userNotFoundError`).
- `500`: `"User is already verified"`.

---

### 2.3 `POST /api/auth/resend-otp`

Deletes any existing OTP in Redis for the user, generates a new 6-digit OTP with a 5-minute TTL, and emails it.

**Request Body (`sendOTPData`):**

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `email` | `string` | Required, valid email, lowercased |

**Example Request:**

```json
{
  "email": "john@example.com"
}
```

**Success Response (`200 OK`):**

```json
{
  "message": "OTP resent successfully.",
  "success": true
}
```

**Possible Errors:**
- `400`: Zod validation failure.
- `404`: `"User not found"` (`userNotFoundError`).
- `500`: `"User is already verified"`.

---

### 2.4 `POST /api/auth/login`

Authenticates a verified local user and returns a signed JWT (`expiresIn: "1h"`) containing `{ name, email, sub }`.

**Request Body (`loginData`):**

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `email` | `string` | Required, valid email, lowercased |
| `password` | `string` | Required, minimum 8 characters |

**Example Request:**

```json
{
  "email": "john@example.com",
  "password": "Password123!"
}
```

**Success Response (`200 OK`):**

```json
{
  "message": "Login successful.",
  "success": true,
  "token": "<jwt-token>"
}
```

**Possible Errors:**
- `400`: Zod validation failure.
- `401`: `"Invalid credentials"` (`invalidCredentialsError`).
- `403`: `"User is not verified"` (`userNotVerifiedError`).
- `404`: `"User not found"` (`userNotFoundError`).

---

### 2.5 `POST /api/auth/login-google`

Verifies a Google OAuth2 ID token using `google-auth-library`. If the user exists, issues a 1-hour JWT; otherwise creates a new verified user (`provider: "google"`, `isVerified: true`) and issues a 1-hour JWT.

**Request Body (`loginWithGoogleData`):**

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `idToken` | `string` | Required, Google OAuth2 ID token |

**Success Response (`200 OK`):**

```json
{
  "message": "Login with Google successful.",
  "success": true,
  "token": "<jwt-token>"
}
```

---

## 3. User Endpoints (`/api/user`)

Defined in [`src/app/user/user.route.js`](../src/app/user/user.route.js).

| Method | Endpoint | Auth Required | Content-Type | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/user/upload-profile-pic/:userId` | No (see note below) | `multipart/form-data` | Upload and validate a user's profile image |

### 3.1 `POST /api/user/upload-profile-pic/:userId`

Uploads a single image file to the local `uploads/` directory, validates both MIME header (`image/png`, `image/jpg`, `image/jpeg`) and magic bytes (`image/jpeg`, `image/png`) via `file-type`, and updates `User.profilePicture`.

**Path Parameters:**
- `userId` (`string`): Target user's MongoDB ObjectId.

**Form Data:**
- `pp` (`file`): Image file (max `10 MB`).

**Success Response (`200 OK`):**

```json
{
  "id": "6750a1b2c3d4e5f6a7b8c9d0",
  "profilePicture": "uploads/avatar.png"
}
```

**Possible Errors & Known Caveats:**
- `400`: `"invalid file format"` (Multer MIME check) or `"invalid file type"` (magic-byte check; uploaded file is removed via `fs.unlinkSync`).
- `404`: `"User not found"`.
- `500`: If no file is uploaded under field `pp`, `fileValidation` attempts to read `req.file.path` and throws a `TypeError`.
- **Security Note:** This endpoint does not currently use `authGuard` to verify user ownership, and `uploads/` is not exposed via `express.static`.

---

## 4. Message Endpoints (`/api/message`)

Defined in [`src/app/message/message.route.js`](../src/app/message/message.route.js).

| Method | Endpoint | Auth Required | Validation DTO | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/message/send-anonymous` | No | `sendMessageDto` | Send an anonymous message to a user |
| `POST` | `/api/message/send-public` | Yes (`Bearer JWT`) | `sendMessageDto` | Send an attributed message as the authenticated user |
| `GET` | `/api/message/` | Yes (`Bearer JWT`) | — | Retrieve paginated messages received by the authenticated user |

### 4.1 `POST /api/message/send-anonymous`

Sends a message to a target user without recording a `sender` ID.

**Request Body (`sendMessageDto`):**

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `receiverId` | `string` | Required, valid MongoDB `ObjectId` |
| `content` | `string` | Required, 1–200 characters, trimmed |

**Example Request:**

```json
{
  "receiverId": "6750a1b2c3d4e5f6a7b8c9d0",
  "content": "Keep up the great work!"
}
```

**Success Response (`200 OK`):**

```json
{
  "message": "Message sent successfully",
  "success": true
}
```

**Possible Errors:**
- `400`: Zod validation failure (e.g., `"Invalid receiverId"`, empty or >200-char `content`).
- `404`: `"User not found"` (`userNotFoundError`) if `receiverId` does not exist.

---

### 4.2 `POST /api/message/send-public`

Sends a message to a target user while attaching `sender: req.user.sub` from the verified JWT.

**Headers:**
- `Authorization: Bearer <jwt-token>`

**Request Body (`sendMessageDto`):** Same as `/send-anonymous`.

**Success Response (`200 OK`):**

```json
{
  "message": "Message sent successfully",
  "success": true
}
```

---

### 4.3 `GET /api/message/`

Retrieves paginated messages where `receiver` matches the authenticated user (`req.user.sub`), sorted newest-first (`createdAt: -1`).

**Headers:**
- `Authorization: Bearer <jwt-token>`

**Query Parameters:**

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `limit` | `number` | `10` | Maximum messages per page |
| `page` | `number` | `1` | 1-based page number |

**Success Response (`200 OK`):**

```json
{
  "messages": [
    {
      "_id": "6750b2c3d4e5f6a7b8c9d0e1",
      "content": "Hello!",
      "sender": {
        "_id": "6750a1b2c3d4e5f6a7b8c9d1",
        "email": "sender@example.com"
      },
      "receiver": "6750a1b2c3d4e5f6a7b8c9d0",
      "isDeleted": false,
      "createdAt": "2026-12-04T12:30:00.000Z"
    }
  ],
  "success": true
}
```

> **Note:** Anonymous messages omit the `sender` field (or return `sender: null` if unset). For public messages, `message.repository.js` calls `populate({ path: "sender", select: "username email" })`; because the `User` schema defines `userName` (camelCase), `userName` is not included in the populated `sender` object.
