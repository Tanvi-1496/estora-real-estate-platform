# ESTORA — Full-Stack Real Estate Platform

**ESTORA** is a curated full-stack Indian real estate platform preserving the supplied Figma design (`Playfair Display`, `Inter`, forest green `#173f35`, warm ivory `#f8f6f0`, and muted gold `#c6a66b`). It pairs a modular React + TypeScript + Tailwind CSS v4 frontend with a secure Node.js + Express + TypeScript + MongoDB REST API, ImageKit uploads, guest/authenticated appointment booking, user dashboards, and an optional AI Property Hub.

---

## Features

- **Preserved Figma Visual Design**: Responsive hero search, curated home cards, property type cards, neighborhood city gallery, editorial typography, accessible dialogs, loading skeletons, and empty/error states.
- **Full Authentication System**: Register, login, logout, bcrypt password hashing (cost 12), JWT + HTTP-only cookies, `passwordChangedAt` invalidation, single-use SHA-256 hashed password reset tokens, profile editing, and password changes.
- **Property Discovery & CRUD**: Live MongoDB queries with search, city, locality, sale/rent, type, price range, bedrooms, bathrooms, area range, sorting (`Recommended`, `Newest`, `Price: Low to High`, `Price: High to Low`), pagination, grid/list toggle, and similar properties.
- **Persistent Favorites**: Saved homes stored on the user's MongoDB document and synced across devices.
- **Multi-Step Add/Edit Listing Form**: 6-step React Hook Form + Zod wizard with drag-and-drop image previews (up to 4 JPEG/PNG/WebP images, 5 MB limit) submitted as `multipart/form-data`.
- **Image Uploads (Multer + ImageKit)**: Strict MIME/size validation, 4-image limit, ImageKit SDK integration with automatic cleanup on delete/replace/failure, plus local `/uploads` dev fallback when ImageKit keys are absent.
- **Viewing Appointments**: Guest bookings (no registration required) and authenticated bookings with date/time validation, `pending` default status, cancellation with ownership checks, and optional Nodemailer SMTP confirmation emails.
- **User Dashboard**: Overview stats & recent activity, My Listings (view/edit/delete), My Appointments (details/cancel), Saved Properties, and Profile Settings (name, phone, avatar upload, password change).
- **Optional AI Property Hub** (`VITE_ENABLE_AI_HUB`): Natural-language preference extraction, Firecrawl web discovery + retry with exponential backoff + deduplication, Gemini/OpenAI ranking, and an honest MongoDB-backed fallback when external keys are not configured.
- **Security**: Helmet headers, restricted CORS allowlist, rate limiting (`express-rate-limit`), Zod validation, Mongoose strict queries & ObjectId validation, centralized error handling (no stack leaks in production).
- **SEO & Deployment**: Meta tags, Open Graph metadata, `robots.txt`, `sitemap.xml`, `vercel.json` (SPA rewrites + security headers), and `render.yaml` blueprint.

## Screenshots

> Add production screenshots of the Home page, Explore view, Property Details gallery, 6-step Listing wizard, Dashboard, and AI Property Hub here.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router DOM 7, Axios, React Hook Form, Zod, Lucide React, Sonner
- **Backend**: Node.js, Express 5, TypeScript, MongoDB, Mongoose 9, JWT, bcryptjs, Nodemailer, Multer, ImageKit SDK, Helmet, express-rate-limit, CORS, Zod
- **Optional AI**: Firecrawl API, Gemini API / OpenAI API, Axios, exponential backoff retry
- **Testing**: Vitest, React Testing Library, jsdom, Supertest, `mongodb-memory-server`
- **Deployment**: Vercel (frontend), Render (backend), MongoDB Atlas (database), ImageKit (media)

## Architecture & Folder Structure

```text
Real Estate project/
├── index.html                  # Document shell & SEO/OG tags
├── public/
│   ├── images/                 # Original Figma WebP assets
│   ├── favicon.png
│   ├── robots.txt
│   └── sitemap.xml
├── src/                        # React + TypeScript Frontend (preserved at root for Figma Make)
│   ├── components/
│   │   ├── common/             # Brand, Eyebrow, Heading, Photo, Empty, Modal, Skeleton, ProtectedRoute
│   │   ├── layout/             # Header, Footer, Layout
│   │   └── property/           # PropertyCard, SearchBar, BookingModal
│   ├── context/                # AuthContext, FavoritesContext
│   ├── hooks/                  # usePageMeta
│   ├── pages/                  # HomePage, ExplorePage, PropertyDetailsPage, AuthPage, ListingFormPage, DashboardPage, SavedPage, AIHubPage, NotFoundPage
│   ├── routes/                 # AppRoutes (BrowserRouter)
│   ├── services/               # Axios API client & domain services
│   ├── types/                  # TypeScript domain & API types
│   ├── utils/                  # Constants, formatters
│   ├── test/                   # Vitest + React Testing Library tests
│   ├── App.tsx
│   └── main.tsx
├── backend/                    # Node.js + Express + TypeScript REST API
│   ├── src/
│   │   ├── config/             # env, db, imagekit, mailer
│   │   ├── controllers/        # auth, user, property, appointment, ai
│   │   ├── jobs/               # seedData.ts, seed.ts
│   │   ├── middleware/         # auth, errorHandler, rateLimiter, upload, validate
│   │   ├── models/             # User, Property, Appointment
│   │   ├── routes/             # auth, user, property, appointment, ai
│   │   ├── services/           # imageService, emailService, aiHubService
│   │   ├── utils/              # AppError, asyncHandler, jwt, retry
│   │   ├── validators/         # Zod request schemas
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/                  # Supertest + mongodb-memory-server API tests
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── .env.example
├── vercel.json
├── render.yaml
├── API_DOCUMENTATION.md
├── DEVELOPMENT_PLAN.md
└── README.md
```

## Installation & Local Setup

### 1. Prerequisites
- Node.js `>= 20`
- `pnpm` (or `npm`)
- MongoDB Atlas connection string or local MongoDB (or set `ENABLE_IN_MEMORY_DB=true` in `backend/.env` for ephemeral local testing)

### 2. Install Dependencies

```bash
# Frontend (repository root)
pnpm install

# Backend
pnpm --dir backend install
```

### 3. Configure Environment Variables

Copy `.env.example` → `.env` (frontend) and `backend/.env.example` → `backend/.env`.

**Frontend (`.env`)**:
- `VITE_API_BASE_URL` — `/api` in dev (uses Vite proxy), or `https://your-backend.onrender.com/api` in production
- `VITE_ENABLE_AI_HUB` — `true` or `false`

**Backend (`backend/.env`)**:
- `PORT` (default `5000`)
- `MONGODB_URI` — MongoDB Atlas URI
- `ENABLE_IN_MEMORY_DB` — `false` (set `true` only for local dev without MongoDB)
- `JWT_SECRET` — strong random secret (min 24 chars in production)
- `CLIENT_URL` — comma-separated CORS allowlist (e.g. `http://localhost:8443,https://your-site.vercel.app`)
- `FRONTEND_URL` — base frontend URL for password reset links
- `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- `ENABLE_AI_HUB`, `FIRECRAWL_API_KEY`, `GEMINI_API_KEY` (or `OPENAI_API_KEY`)

### 4. Seed Sample Properties (Optional)

```bash
pnpm --dir backend run seed
```

### 5. Run Development Servers

```bash
# Terminal 1 — Backend API (http://localhost:5000)
pnpm --dir backend run dev

# Terminal 2 — Frontend Vite dev server (http://localhost:8443)
pnpm run dev
```

### 6. Build & Test

```bash
# Frontend typecheck, build & tests
pnpm run typecheck
pnpm run build
pnpm run test

# Backend build & Supertest integration tests
pnpm --dir backend run build
pnpm --dir backend run test
```

## External Integrations Setup

- **MongoDB Atlas**: Create a free cluster, allow network access, create a DB user, and paste the URI into `MONGODB_URI`.
- **ImageKit**: Create an account, copy Public Key, Private Key, and URL Endpoint into `backend/.env`. Without keys, dev uploads fall back to local `backend/uploads/`.
- **SMTP (Nodemailer)**: Use Gmail App Password, Brevo, Resend SMTP, or Mailtrap. When omitted, reset tokens are logged server-side and exposed as `devResetToken` in non-production only.
- **AI Property Hub**: Set `FIRECRAWL_API_KEY` and `GEMINI_API_KEY` (or `OPENAI_API_KEY`) in `backend/.env`. When omitted, `/api/ai/discover` transparently ranks live MongoDB listings.

## API Documentation

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for complete endpoint specifications, authentication requirements, request payloads, and response schemas.

## Deployment

### Frontend (Vercel)
1. Import the repository root into Vercel.
2. Build command: `pnpm run build` · Output directory: `dist`.
3. Set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api` and `VITE_ENABLE_AI_HUB=true`.
4. `vercel.json` handles SPA deep-link rewrites (`/properties/:id`, `/dashboard/listings`, etc.) and security headers.

### Backend (Render)
1. Use the included `render.yaml` Blueprint (or create a Web Service with Root Directory `backend`).
2. Build: `pnpm install --frozen-lockfile=false && pnpm run build` · Start: `pnpm run start`.
3. Configure `MONGODB_URI`, `CLIENT_URL`, `FRONTEND_URL`, ImageKit, SMTP, and optional AI keys.

## Future Improvements

- Admin moderation dashboard for approving/featuring listings and managing viewing statuses.
- Email verification workflow with OTP/link.
- Saved searches & price-drop email alerts.
- Map-based property exploration with GeoJSON coordinates.
- Automated Playwright E2E browser suite in CI.
