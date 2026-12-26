# ESTORA — API Documentation

Base URL (local development): `http://localhost:5000/api`  
Frontend dev proxy: `/api` → `http://localhost:5000/api`

All responses follow a consistent JSON envelope:

```json
{
  "success": true,
  "...payload": "..."
}
```

Errors return:

```json
{
  "success": false,
  "message": "Human-readable error message",
  "details": []
}
```

Authentication accepts **either**:
- HTTP-only session cookie (`estora_token`, set automatically on login/register/reset), OR
- `Authorization: Bearer <jwt>` header.

---

## Health

### `GET /api/health`
- **Auth**: Public
- **Response `200`**: Service status, database connection state (`connected`/`disconnected`), and boolean integration flags (`imagekit`, `smtp`, `firecrawl`, `aiModel`).

---

## Authentication (`/api/auth`)

### `POST /api/auth/register`
- **Auth**: Public (rate-limited)
- **Body**:
  ```json
  {
    "fullName": "Ananya Mehta",
    "email": "ananya@example.com",
    "phone": "+91 98200 12345",
    "password": "Password123!"
  }
  ```
- **Response `201`**: `{ success, message, token, user }` (password hash never returned). Sets HTTP-only cookie.
- **Errors**: `400` validation error, `409` duplicate email.

### `POST /api/auth/login`
- **Auth**: Public (rate-limited)
- **Body**: `{ "email": "ananya@example.com", "password": "Password123!" }`
- **Response `200`**: `{ success, message, token, user }`. Sets HTTP-only cookie.
- **Errors**: `401` invalid credentials.

### `POST /api/auth/logout`
- **Auth**: Public
- **Response `200`**: Clears HTTP-only auth cookie.

### `POST /api/auth/forgot-password`
- **Auth**: Public (rate-limited)
- **Body**: `{ "email": "ananya@example.com" }`
- **Response `200`**: Always returns generic success message to prevent email enumeration. Sends email via SMTP when configured; returns `devResetToken` only in non-production when SMTP is unconfigured.

### `POST /api/auth/reset-password`
- **Auth**: Public (rate-limited)
- **Body**: `{ "token": "<raw-reset-token>", "password": "NewPassword99!" }`
- **Response `200`**: Invalidates reset token (single-use), hashes new password, returns `{ success, message, token, user }`.
- **Errors**: `400` invalid or expired token.

---

## Users, Favorites & Dashboard (`/api/users`)

All endpoints require authentication (`401` if unauthenticated).

### `GET /api/users/me`
- **Response `200`**: `{ success: true, user }`

### `PUT /api/users/profile`
- **Content-Type**: `multipart/form-data` (or JSON)
- **Fields**: `fullName`, `phone`, `removeAvatar` (`boolean`), `profileImage` (file: JPEG/PNG/WebP, max 5 MB)
- **Response `200`**: `{ success, message, user }`

### `PUT /api/users/change-password`
- **Body**: `{ "currentPassword": "...", "newPassword": "..." }`
- **Response `200`**: `{ success, message, token }` (re-issues JWT and cookie; previous tokens invalidated via `passwordChangedAt`).

### `GET /api/users/dashboard`
- **Response `200`**:
  ```json
  {
    "success": true,
    "stats": {
      "totalListings": 2,
      "activeListings": 2,
      "upcomingAppointments": 1,
      "completedAppointments": 0,
      "savedProperties": 3
    },
    "recentActivity": [],
    "listings": [],
    "appointments": [],
    "favorites": []
  }
  ```

### `GET /api/users/favorites`
- **Response `200`**: `{ success, favorites: Property[] }`

### `POST /api/users/favorites/:propertyId`
- **Response `200`**: `{ success, message, favoriteIds: string[] }`

### `DELETE /api/users/favorites/:propertyId`
- **Response `200`**: `{ success, message, favoriteIds: string[] }`

---

## Properties (`/api/properties`)

### `GET /api/properties`
- **Auth**: Public
- **Query Params**:
  - `search` / `q` — free-text match across title, city, locality, address, description
  - `city`, `locality`
  - `listingType` (`sale` | `rent`)
  - `propertyType` (`Apartment` | `Villa` | `Independent House` | `Plot` | `Penthouse`)
  - `minPrice`, `maxPrice`
  - `bedrooms`, `bathrooms` (minimum count)
  - `minArea`, `maxArea` (sq. ft.)
  - `featured` (`true`)
  - `sort` (`recommended` | `newest` | `price_asc` | `price_desc`)
  - `page` (default `1`), `limit` (default `9`, max `50`)
- **Response `200`**: `{ success, properties: Property[], pagination: { total, page, limit, totalPages, hasNextPage, hasPrevPage } }`

### `GET /api/properties/mine`
- **Auth**: Required
- **Response `200`**: `{ success, properties: Property[] }`

### `GET /api/properties/:id`
- **Auth**: Public
- **Response `200`**: `{ success, property: Property, similarProperties: Property[] }`
- **Errors**: `400` invalid ObjectId, `404` not found.

### `POST /api/properties`
- **Auth**: Required
- **Content-Type**: `multipart/form-data`
- **Fields**: `title`, `description`, `propertyType`, `listingType`, `price`, `maintenance`, `negotiable`, `city`, `locality`, `address`, `pincode` (6-digit Indian PIN), `bedrooms`, `bathrooms`, `area`, `furnishing`, `floor`, `parking`, `amenities` (JSON array or CSV), `images` (up to 4 JPEG/PNG/WebP files, max 5 MB each), optional `imageUrls` (JSON array of `{ url }`).
- **Response `201`**: `{ success, message, property }`

### `PUT /api/properties/:id`
- **Auth**: Required (owner or admin only; `403` otherwise)
- **Content-Type**: `multipart/form-data`
- Supports partial field updates, `keepImages` (JSON array of existing images to preserve), `removeFileIds`, and new `images` uploads (max 4 total). Orphaned images are deleted automatically from ImageKit / local storage.
- **Response `200`**: `{ success, message, property }`

### `DELETE /api/properties/:id`
- **Auth**: Required (owner or admin only; `403` otherwise)
- Deletes property record and cleans up associated uploaded image files.
- **Response `200`**: `{ success, message }`

---

## Appointments (`/api/appointments`)

### `POST /api/appointments/guest`
- **Auth**: Public
- **Body**:
  ```json
  {
    "propertyId": "67...",
    "guestName": "Meera Nair",
    "guestEmail": "meera@example.com",
    "guestPhone": "+91 98111 22334",
    "appointmentDate": "2026-12-30",
    "appointmentTime": "10:00 AM",
    "notes": "Interested in afternoon sunlight."
  }
  ```
- **Response `201`**: `{ success, message, emailSent, appointment }` (default `status: "pending"`).

### `POST /api/appointments`
- **Auth**: Required (associates appointment with `req.user._id`). Same body & response as guest booking.

### `GET /api/appointments/my`
- **Auth**: Required
- Returns appointments owned by the authenticated user's ID or matching email.
- **Response `200`**: `{ success, appointments: Appointment[] }`

### `GET /api/appointments/:id`
- **Auth**: Required (booker, property owner, or admin only; `403` otherwise)
- **Response `200`**: `{ success, appointment }`

### `PATCH /api/appointments/:id/cancel`
- **Auth**: Required (booker, property owner, or admin only; `403` otherwise)
- **Response `200`**: `{ success, message, appointment }` with `status: "cancelled"`.

---

## Optional AI Property Hub (`/api/ai`)

### `GET /api/ai/status`
- **Auth**: Public
- **Response `200`**: `{ success, enabled, firecrawlConfigured, aiModelConfigured, aiProvider, mode }`

### `POST /api/ai/discover`
- **Auth**: Public (rate-limited; returns `403` if `ENABLE_AI_HUB=false`)
- **Body**:
  ```json
  {
    "query": "Find a spacious 2BHK apartment in Mumbai under ₹1.5 crore near metro connectivity.",
    "filters": {
      "city": "Mumbai",
      "maxPrice": 15000000,
      "bedrooms": 2,
      "propertyType": "Apartment"
    }
  }
  ```
- **Response `200`**: `{ success, query, preferences, mode, notice, providers, results }`
  - `mode`: `"live-ai-firecrawl"` | `"ai-ranked-database"` | `"database-fallback"`.
  - When external keys are not configured, returns honest MongoDB-backed matches with `source: "estora-database"` and explains missing credentials.
