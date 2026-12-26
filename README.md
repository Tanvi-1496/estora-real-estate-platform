<div align="center">

# ESTORA

**Curated Full-Stack Indian Real Estate Platform**

*Find a place that feels like yours.*

[![React](https://img.shields.io/badge/React-19-173f35?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-102f29?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-173f35?style=for-the-badge&logo=vite&logoColor=c6a66b)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-102f29?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Node.js](https://img.shields.io/badge/Node.js-20+-173f35?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-5-102f29?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-173f35?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com)

[Live Features](#-features) · [Screenshots](#-screenshots) · [Architecture](#-architecture) · [Quick Start](#-quick-start) · [API Docs](./API_DOCUMENTATION.md) · [Deployment](#-deployment)

</div>

---

<p align="center">
  <img src="docs/screenshots/home.png" alt="ESTORA Home Page — Hero & Search" width="100%" />
</p>

## Overview

**ESTORA** is a production-ready, full-stack Indian real estate platform designed for buyers, renters, and property owners across **Mumbai, Pune, Bengaluru, Hyderabad, and Delhi NCR**. Built from a curated Figma design system (`Playfair Display`, `Inter`, deep forest `#173f35`, warm ivory `#f8f6f0`, and muted gold `#c6a66b`), it combines an editorial frontend experience with a hardened Node.js, Express, TypeScript, and MongoDB backend.

Every core workflow runs end-to-end against real database persistence — no hardcoded arrays or `localStorage` mocks.

---

## Table of Contents

- [Screenshots](#-screenshots)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Project Structure](#-project-structure)
- [Quick Start](#-quick-start)
- [Environment Variables](#-environment-variables)
- [External Services Setup](#-external-services-setup)
- [API Overview](#-api-overview)
- [Testing & Verification](#-testing--verification)
- [Security](#-security)
- [Deployment](#-deployment)
- [Roadmap](#-roadmap)

---

## Screenshots

### Curated Property Collection
Featured residences across Indian metros with INR formatting, amenities, save-to-shortlist actions, and responsive cards.

![ESTORA Curated Collection](docs/screenshots/home-collection.png)

### Explore Properties — Search, Filters, Sorting & Pagination
Server-side MongoDB filtering by city, locality, sale/rent purpose, property type, price range, bedrooms, bathrooms, and area — with grid/list view toggle and active filter chips.

![ESTORA Explore Properties](docs/screenshots/explore.png)

### Property Details & Viewing Scheduler
Full photo gallery lightbox, specifications overview, amenities, Google Maps neighborhood link, similar residences, and sticky viewing request sidebar supporting both guest and authenticated bookings.

![ESTORA Property Details](docs/screenshots/property-details.png)

### AI Property Hub *(Optional Module — `VITE_ENABLE_AI_HUB`)*
Natural-language property discovery that extracts city, budget, bedrooms, property type, and amenities, ranks live MongoDB matches, and supports Firecrawl web discovery + Gemini/OpenAI reranking when configured.

![ESTORA AI Property Hub](docs/screenshots/ai-hub.png)

### Authentication, User Dashboard & Multi-Step Listing Wizard

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/auth.png" alt="Sign In and Registration" />
      <br /><sub><strong>Sign In & Registration</strong> — JWT + HTTP-only cookies &amp; reset flow</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/dashboard.png" alt="User Dashboard" />
      <br /><sub><strong>User Dashboard</strong> — Live stats, listings, appointments &amp; profile</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/screenshots/list-property.png" alt="6-Step Add Property Wizard" />
      <br /><sub><strong>6-Step Add / Edit Property Wizard</strong> — React Hook Form, Zod validation &amp; multipart image upload (up to 4 photos)</sub>
    </td>
  </tr>
</table>

### Responsive Mobile Experience

<p align="center">
  <img src="docs/screenshots/mobile-home.png" alt="ESTORA Mobile Responsive Home View" width="290" />
</p>

---

## Features

| Area | Capabilities |
| --- | --- |
| **Discovery & Search** | Full-text search, city & locality filters, Buy/Rent toggle, property types (`Apartment`, `Villa`, `Independent House`, `Plot`, `Penthouse`), price/area/bedroom/bathroom ranges, 4 sort modes, pagination, grid/list view |
| **Property Management** | Complete CRUD with strict owner authorization, 6-step Add/Edit wizard, drag-and-drop image previews, up to 4 JPEG/PNG/WebP images (5 MB max each) via `multipart/form-data` |
| **Authentication** | Register, login, logout, `bcryptjs` hashing (cost 12), JWT + HTTP-only cookie support, `passwordChangedAt` invalidation, single-use SHA-256 password reset tokens, profile & avatar editing |
| **Appointments** | Guest bookings (no registration required) and authenticated bookings, `pending` / `confirmed` / `cancelled` statuses, ownership-protected viewing & cancellation, optional Nodemailer SMTP confirmation emails |
| **Saved Properties** | Persistent MongoDB-backed favorites synced across sessions and devices |
| **User Dashboard** | Aggregated overview KPIs, recent activity feed, My Listings (view/edit/delete), My Appointments (details/cancel), Saved Properties, and Profile/Password Settings |
| **AI Property Hub** | Feature-flagged (`VITE_ENABLE_AI_HUB`) natural-language discovery with Firecrawl search, exponential-backoff retry, deduplication, Gemini/OpenAI ranking, and honest MongoDB fallback |
| **SEO & UX** | Semantic titles, meta descriptions, Open Graph tags, `robots.txt`, `sitemap.xml`, loading skeletons, empty/error states, accessible modals, and mobile-first responsiveness |

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router DOM 7, Axios, React Hook Form, Zod, Lucide React, Sonner |
| **Backend** | Node.js, Express 5, TypeScript, MongoDB, Mongoose 9, JWT, `bcryptjs`, Multer, ImageKit SDK, Nodemailer, Helmet, `express-rate-limit`, CORS, Zod |
| **Optional AI** | Firecrawl API, Gemini API / OpenAI API, Axios with exponential-backoff retry & deduplication |
| **Testing** | Vitest, React Testing Library, jsdom, Supertest, `mongodb-memory-server` |
| **Deployment** | Vercel (frontend), Render (backend), MongoDB Atlas (database), ImageKit (media CDN) |

---

## Architecture

```mermaid
flowchart LR
    User["Browser / Mobile Client"] --> FE["React + Vite + Tailwind\n(Vercel)"]
    FE -- "Axios REST + Cookies / Bearer JWT" --> API["Node.js + Express 5 API\n(Render)"]
    API --> MW["Helmet · CORS · Rate Limit\nZod Validation · Auth Middleware"]
    MW --> DB[("MongoDB Atlas\nUser · Property · Appointment")]
    MW --> IK["ImageKit CDN\n(Property & Avatar Images)"]
    MW --> SMTP["Nodemailer SMTP\n(Reset & Booking Emails)"]
    MW --> AI["Optional AI Hub\nFirecrawl + Gemini / OpenAI"]
```

### Design Tokens
Preserved directly from the Figma design system in [`src/index.css`](./src/index.css):
- **Typography**: `Playfair Display` (editorial headings) & `Inter` (UI & body)
- **Palette**: Forest `#173f35` · Deep `#102f29` · Ivory `#f8f6f0` · Gold `#c6a66b` · Ink `#252a27` · Muted `#5e665e` · Line `#e9e7df`

---

## Project Structure

```text
estora-real-estate-platform/
├── index.html                  # HTML shell with SEO & Open Graph tags
├── public/
│   ├── images/                 # Original bundled WebP assets (hero, homes, cities)
│   ├── favicon.png
│   ├── robots.txt
│   └── sitemap.xml
├── docs/
│   └── screenshots/            # Live application screenshots used in this README
├── src/                        # React + TypeScript frontend
│   ├── components/
│   │   ├── common/             # Brand, Heading, Photo, Empty, Modal, Skeleton, ProtectedRoute
│   │   ├── layout/             # Header, Footer, Layout
│   │   └── property/           # PropertyCard, SearchBar, BookingModal
│   ├── context/                # AuthContext, FavoritesContext
│   ├── hooks/                  # usePageMeta
│   ├── pages/                  # HomePage, ExplorePage, PropertyDetailsPage, AuthPage,
│   │                           # ListingFormPage, DashboardPage, SavedPage, AIHubPage, NotFoundPage
│   ├── routes/                 # AppRoutes (BrowserRouter)
│   ├── services/               # Axios client & domain API services
│   ├── types/                  # Shared TypeScript interfaces
│   ├── utils/                  # Constants, INR & date formatters
│   ├── test/                   # Vitest + React Testing Library specs
│   ├── App.tsx
│   └── main.tsx
├── backend/                    # Node.js + Express + TypeScript REST API
│   ├── src/
│   │   ├── config/             # env, db, imagekit, mailer
│   │   ├── controllers/        # auth, user, property, appointment, ai
│   │   ├── jobs/               # seedData.ts & seed.ts CLI
│   │   ├── middleware/         # auth, errorHandler, rateLimiter, upload, validate
│   │   ├── models/             # User, Property, Appointment (with indexes)
│   │   ├── routes/             # Express routers
│   │   ├── services/           # imageService, emailService, aiHubService
│   │   ├── utils/              # AppError, asyncHandler, jwt, retry
│   │   ├── validators/         # Zod request schemas
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/                  # unit.test.ts & api.test.ts (Supertest + MongoDB)
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── .env.example
├── vercel.json                 # SPA rewrites & security headers
├── render.yaml                 # Render backend deployment blueprint
├── API_DOCUMENTATION.md        # Full REST endpoint reference
├── DEVELOPMENT_PLAN.md         # Architecture & phase tracker
└── README.md
```

---

## Quick Start

### 1. Prerequisites
- **Node.js** `>= 20`
- **pnpm** (recommended) or `npm`
- **MongoDB** Atlas URI or local MongoDB instance *(or `ENABLE_IN_MEMORY_DB=true` for ephemeral local testing)*

### 2. Clone & Install

```bash
git clone https://github.com/Tanvi-1496/estora-real-estate-platform.git
cd estora-real-estate-platform

# Install frontend dependencies
pnpm install

# Install backend dependencies
pnpm --dir backend install
```

### 3. Configure Environment Files

```bash
# Linux / macOS
cp .env.example .env
cp backend/.env.example backend/.env

# Windows PowerShell
Copy-Item .env.example .env
Copy-Item backend\.env.example backend\.env
```

Set `MONGODB_URI` and a strong `JWT_SECRET` in `backend/.env` (or set `ENABLE_IN_MEMORY_DB=true` to spin up a temporary in-memory MongoDB pre-seeded with 12 sample ESTORA residences).

### 4. Seed Sample Data *(Optional for Atlas/local MongoDB)*

```bash
pnpm --dir backend run seed
```

### 5. Start Development Servers

```bash
# Terminal 1 — Backend API (http://localhost:5000)
pnpm --dir backend run dev

# Terminal 2 — Frontend Vite Dev Server (http://localhost:8443)
pnpm run dev
```

The Vite dev server automatically proxies `/api` and `/uploads` requests to `http://localhost:5000`.

---

## Environment Variables

### Frontend (`.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | Backend REST API base URL (`/api` locally via Vite proxy, full Render URL in production) |
| `VITE_ENABLE_AI_HUB` | `true` | Toggle visibility of the AI Property Hub in navigation and routes |

### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No (`5000`) | HTTP server port |
| `MONGODB_URI` | Yes (prod) | MongoDB Atlas or local MongoDB connection string |
| `ENABLE_IN_MEMORY_DB` | No (`false`) | Dev-only ephemeral MongoDB fallback (ignored in production) |
| `JWT_SECRET` | Yes (prod) | Strong random signing secret (min 24 chars in production) |
| `JWT_EXPIRES_IN` | No (`7d`) | JWT lifetime |
| `CLIENT_URL` | Yes (prod) | Comma-separated CORS allowlist (e.g. `https://your-app.vercel.app`) |
| `FRONTEND_URL` | Yes (prod) | Base URL used in password reset email links |
| `IMAGEKIT_PUBLIC_KEY` / `PRIVATE_KEY` / `URL_ENDPOINT` | Optional | ImageKit credentials for cloud media storage (falls back to local `backend/uploads/` in dev) |
| `SMTP_HOST` / `PORT` / `SECURE` / `USER` / `PASS` / `FROM` | Optional | Nodemailer SMTP credentials for password reset & booking emails |
| `ENABLE_AI_HUB` | No (`true`) | Enables `/api/ai/*` endpoints |
| `FIRECRAWL_API_KEY` | Optional | Enables live external property discovery via Firecrawl |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` | Optional | Enables LLM-based ranking & explanations |

---

## External Services Setup

- **MongoDB Atlas**: Create a free M0 cluster, configure network access & a database user, and copy the connection string into `MONGODB_URI`.
- **ImageKit**: Create an account and copy your Public Key, Private Key, and URL Endpoint into `backend/.env`. Private keys remain strictly server-side.
- **SMTP (Email)**: Works with Gmail App Passwords, Brevo, Resend SMTP, or Mailtrap. When unconfigured, password resets log server-side and expose `devResetToken` strictly outside production.
- **AI Property Hub**: Add `FIRECRAWL_API_KEY` and `GEMINI_API_KEY` (or `OPENAI_API_KEY`). Without keys, `/api/ai/discover` transparently queries and scores live MongoDB listings instead of fabricating results.

---

## API Overview

Full request/response schemas and auth rules are documented in **[API_DOCUMENTATION.md](./API_DOCUMENTATION.md)**.

| Domain | Endpoints |
| --- | --- |
| **Health** | `GET /api/health` |
| **Auth** | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/logout` · `POST /api/auth/forgot-password` · `POST /api/auth/reset-password` |
| **Users** | `GET /api/users/me` · `PUT /api/users/profile` · `PUT /api/users/change-password` · `GET /api/users/dashboard` |
| **Favorites** | `GET /api/users/favorites` · `POST /api/users/favorites/:propertyId` · `DELETE /api/users/favorites/:propertyId` |
| **Properties** | `GET /api/properties` · `GET /api/properties/mine` · `GET /api/properties/:id` · `POST /api/properties` · `PUT /api/properties/:id` · `DELETE /api/properties/:id` |
| **Appointments** | `POST /api/appointments/guest` · `POST /api/appointments` · `GET /api/appointments/my` · `GET /api/appointments/:id` · `PATCH /api/appointments/:id/cancel` |
| **AI Hub** | `GET /api/ai/status` · `POST /api/ai/discover` |

---

## Testing & Verification

```bash
# Frontend: typecheck, production build & Vitest/RTL unit tests
pnpm run typecheck
pnpm run build
pnpm run test

# Backend: TypeScript build, unit tests & Supertest + MongoDB integration tests
pnpm --dir backend run build
pnpm --dir backend run test
```

Latest verified test results:
- **Frontend TypeScript (`tsc --noEmit`)**: 0 errors
- **Frontend Build (`vite build`)**: Built cleanly in 1.13s
- **Frontend Unit Tests (`vitest`)**: 2/2 passed
- **Backend TypeScript (`tsc`)**: 0 errors
- **Backend Unit Tests (`tests/unit.test.ts`)**: 5/5 passed
- **Backend Integration Tests (`tests/api.test.ts` vs. real MongoDB 8.3)**: 7/7 passed

---

## Security

- HTTP security headers via **Helmet**
- Strict **CORS** origin allowlist with credentials support
- Tiered **rate limiting** on general, auth, and AI routes (`express-rate-limit`)
- Password hashing via **`bcryptjs`** (salt rounds: 12); password hashes & reset tokens never returned
- Single-use SHA-256 hashed password reset tokens with 30-minute expiry
- Token invalidation on password change (`passwordChangedAt`)
- **Zod** schema validation across request bodies and `multipart/form-data` payloads
- Strict **ObjectId validation** and **owner-only authorization** (`403` on unauthorized edits/deletes/appointment access)
- MIME-type & file-size enforcement on image uploads (max 4 images, 5 MB each)
- Centralized safe error handler (no stack traces leaked in production)

---

## Deployment

### Frontend — Vercel
1. Import this repository in [Vercel](https://vercel.com).
2. Build command: `pnpm run build` · Output directory: `dist`.
3. Add environment variables: `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api` and `VITE_ENABLE_AI_HUB=true`.
4. [`vercel.json`](./vercel.json) provides SPA deep-link rewrites (`/properties/:id`, `/dashboard/listings`, etc.) and security headers.

### Backend — Render
1. Deploy using the included [`render.yaml`](./render.yaml) Blueprint (or create a Web Service with Root Directory `backend`).
2. Build command: `pnpm install --frozen-lockfile=false && pnpm run build` · Start command: `pnpm run start`.
3. Configure `MONGODB_URI`, `CLIENT_URL`, `FRONTEND_URL`, and optional ImageKit / SMTP / AI keys.
4. Health check endpoint: `/api/health`.

---

## Roadmap

- [ ] Admin moderation console for approving/featuring listings & confirming viewing requests
- [ ] Email verification flow with OTP / magic link
- [ ] Saved search alerts & price-drop notifications
- [ ] Interactive map view with GeoJSON coordinates
- [ ] Automated Playwright E2E tests in GitHub Actions CI

---

<div align="center">

Built by **[Tanvi Jaware](https://github.com/Tanvi-1496)** · ESTORA Real Estate Platform

</div>
