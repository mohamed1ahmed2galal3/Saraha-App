# Database & Cache Design

## 1. Overview

The **Saraha App** uses a hybrid persistence architecture:
1. **MongoDB (via Mongoose `^9.12.1`)** — Persistent storage for user accounts and messages.
2. **Redis (via `ioredis ^6.1.0`)** — High-speed ephemeral storage with Time-To-Live (TTL) expiration for email verification OTP codes.

> **Legacy Note:** A Mongoose `OTP` schema ([`src/common/db/otp.model.js`](../src/common/db/otp.model.js)) exists from the initial commit (`d6832bd`), before OTP caching was migrated to Redis in commit `8034311`. It is currently unused by application code.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    USER {
        ObjectId _id PK
        String userName "required"
        String email "required, unique"
        String password "required if provider == 'local'"
        String profilePicture "default: null"
        String provider "enum: ['local', 'google', 'facebook'], default: 'local'"
        Boolean isVerified "default: false"
        Boolean isDeleted "default: false"
        Date createdAt "Mongoose timestamp"
        Date updatedAt "Mongoose timestamp"
    }

    MESSAGE {
        ObjectId _id PK
        String content "required"
        ObjectId sender FK "ref: User, optional (null for anonymous)"
        ObjectId receiver FK "ref: User, required"
        Boolean isDeleted "default: false"
        Date createdAt "Mongoose timestamp"
        Date updatedAt "Mongoose timestamp"
    }

    REDIS_OTP {
        String key "OTP:<userId>"
        String value "6-digit numeric string"
        Number TTL "600s on register, 300s on resend"
    }

    USER ||--o{ MESSAGE : "receives (receiver)"
    USER ||--o{ MESSAGE : "sends publicly (sender, optional)"
    USER ||--o| REDIS_OTP : "verified via (OTP:userId)"
```

---

## 3. MongoDB Collections

### 3.1 `users` Collection (`User` Model)

Defined in [`src/common/db/user.model.js`](../src/common/db/user.model.js) with `{ timestamps: true }`.

| Field | Type | Required | Unique | Default | Constraints / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto | Yes | Auto-generated | Primary key. |
| `userName` | `String` | Yes | No | — | Validated in `registerData` DTO (`min: 3`, `max: 20`, `trim`). |
| `email` | `String` | Yes | Yes | — | Unique index created by Mongoose. Lowercased by auth DTOs. |
| `password` | `String` | Conditional | No | — | Required only when `this.provider === "local"`. Stored as bcrypt hash (10 salt rounds). |
| `profilePicture` | `String` | No | No | `null` | Relative file path string (e.g., `uploads/<filename>`). |
| `provider` | `String` | No | No | `"local"` | Enum: `["local", "google", "facebook"]`. (`"facebook"` is not yet implemented.) |
| `isVerified` | `Boolean` | No | No | `false` | Set to `true` after OTP verification or automatically on Google OAuth sign-up. |
| `isDeleted` | `Boolean` | No | No | `false` | Reserved for soft deletion (not currently queried or updated). |
| `createdAt` | `Date` | Auto | No | Auto | Managed by Mongoose `timestamps: true`. |
| `updatedAt` | `Date` | Auto | No | Auto | Managed by Mongoose `timestamps: true`. |

---

### 3.2 `messages` Collection (`Message` Model)

Defined in [`src/common/db/message.model.js`](../src/common/db/message.model.js) with `{ timestamps: true }`.

| Field | Type | Required | Default | Constraints / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto | Auto-generated | Primary key. |
| `content` | `String` | Yes | — | Validated by `sendMessageDto` (`1..200` chars, trimmed). |
| `sender` | `ObjectId` (`ref: "User"`) | No | `undefined` | Present for public messages (`POST /api/message/send-public`), omitted for anonymous messages (`POST /api/message/send-anonymous`). |
| `receiver` | `ObjectId` (`ref: "User"`) | Yes | — | References `User._id`. Verified to exist in `message.service.js` before insertion. |
| `isDeleted` | `Boolean` | No | `false` | Reserved for soft deletion (not currently filtered in `getMessages`). |
| `createdAt` | `Date` | Auto | Auto | Managed by Mongoose `timestamps: true`. Used for descending sort (`createdAt: -1`). |
| `updatedAt` | `Date` | Auto | Auto | Managed by Mongoose `timestamps: true`. Excluded in `getMessages` projection (`updatedAt: 0`). |

#### Query Behavior (`message.repository.js`)

- `getMessages(receiver, limit, page)` queries `{ receiver }`, excludes `__v` and `updatedAt`, sorts by `{ createdAt: -1 }`, applies `limit` and `skip: (page - 1) * limit`, and populates `sender`.
- **Known Bug:** `populate` uses `select: "username email"`, whereas the `User` schema field is named `userName` (camelCase). Because of this casing mismatch, `sender.userName` is omitted from populated results and only `_id` and `email` are returned.

---

### 3.3 `otps` Collection (`OTP` Model — Legacy / Unused)

Defined in [`src/common/db/otp.model.js`](../src/common/db/otp.model.js).

| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `code` | `String` | Yes | Intended length `6` (note: Mongoose `String` schema type does not natively enforce `length: 6` as a validator). |
| `userId` | `ObjectId` (`ref: "User"`) | Yes | References `User._id`. |
| `expiresAt` | `Date` | Yes | MongoDB TTL index (`index: { expires: 0 }`) for auto-deletion at `expiresAt`. |

**Current Status:** Not imported or called anywhere in the active codebase; superseded by Redis OTP storage.

---

## 4. Redis Key-Value Storage

Configured in [`src/common/cache/redis.js`](../src/common/cache/redis.js) using `process.env.REDIS_URL` and managed through [`src/app/auth/auth.repository.js`](../src/app/auth/auth.repository.js).

| Key Pattern | Value | TTL | Lifecycle |
| :--- | :--- | :--- | :--- |
| `OTP:<userId>` | 6-digit numeric string (e.g., `"482910"`) | `600` seconds (10 min) on `/register`; `300` seconds (5 min) on `/resend-otp` | Created via `SET key value EX ttl`; read via `GET`; explicitly deleted via `DEL` upon verification or before issuing a new OTP on resend. |

---

## 5. Indexing & Data Integrity Observations

- **Explicit Indexes:** Only `email` (`unique: true`) on `User` and the unused TTL index on `OTP.expiresAt` exist.
- **Missing Recommended Indexes:** `Message.receiver` and `Message.createdAt` do not have an explicit compound index (e.g., `{ receiver: 1, createdAt: -1 }`), which would improve pagination query performance as the `messages` collection grows.
- **Soft-Delete Filtering:** `isDeleted` fields exist on both `User` and `Message`, but repository queries (`findUserByEmail`, `findUserById`, `getMessages`) do not filter `{ isDeleted: false }`.
