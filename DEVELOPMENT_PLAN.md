# ESTORA — Development Plan

## 1. Existing Project Structure & Inspection Summary

The workspace is a Figma Make React 19 + Vite 8 + Tailwind CSS v4 + TypeScript 5.7 project at the repository root:

- `index.html` — HTML shell (`lang="en-IN"`, title: `ESTORA — Find a place that feels like yours`)
- `src/main.tsx` — React entrypoint mounting `<App />` and importing `src/index.css`
- `src/index.css` — Google Fonts (`Inter`, `Playfair Display`), Tailwind CSS v4 `@theme` design tokens (`forest: #173f35`, `deep: #102f29`, `ivory: #f8f6f0`, `gold: #c6a66b`, `ink: #252a27`, `muted: #5e665e`, `line: #e9e7df`), base styles & reduced-motion support
- `src/App.tsx` — Complete single-file interactive prototype (~190 lines / 70KB) implementing Home, Explore, Property Details, Auth (login/register/forgot/reset), 6-step Add/Edit Listing, Dashboard (Overview/Listings/Appointments/Saved/Profile), Saved Properties, and AI Property Hub using hash routing and in-memory mock arrays
- `public/images/` — 12 high-resolution WebP assets (`hero.webp`, `home-1.webp` to `home-6.webp`, `city-1.webp` to `city-5.webp`) and `public/favicon.png`
- `vite.config.ts` — Vite config with React, Tailwind v4, and Figma Make preview plugins (port `8443`)
- Backend: None exists yet.
- Environment: Node.js `v24.20.0`, pnpm/npm available (use `.cmd` on PowerShell), Docker present. No external API credentials (`MONGODB_URI`, `IMAGEKIT_PRIVATE_KEY`, `FIRECRAWL_API_KEY`, `GEMINI_API_KEY`, `SMTP_HOST`) are pre-configured in the shell environment.

## 2. Architectural Strategy

Because the Figma Make preview server runs from the repository root (`src/`, `public/`, `index.html`, `vite.config.ts`), we preserve the root directory as the **frontend** application so hot reload and Figma previews stay unbroken, and add the **backend** in `backend/`:

```text
Real Estate project/
├── index.html                  # SEO meta tags, Open Graph, title, favicon
├── public/
│   ├── images/                 # Original preserved Figma assets
│   ├── favicon.png
│   ├── robots.txt
│   └── sitemap.xml
├── src/                        # React + TypeScript Frontend
│   ├── components/
│   │   ├── common/             # Icon, Photo, Brand, Eyebrow, Heading, Empty, Modal, Skeleton, ProtectedRoute
│   │   ├── layout/             # Header, Footer, Layout
│   │   ├── property/           # PropertyCard, SearchBar, FilterSidebar, GalleryModal, BookingModal
│   │   ├── forms/              # FormField, MultiStepPropertyForm
│   │   └── dashboard/          # DashboardSidebar, OverviewTab, ListingsTab, AppointmentsTab, ProfileTab
│   ├── context/                # AuthContext, FavoritesContext
│   ├── hooks/                  # usePageMeta, useDebounce
│   ├── pages/                  # HomePage, ExplorePage, PropertyDetailsPage, AuthPage, DashboardPage, ListingFormPage, SavedPage, AIHubPage, NotFoundPage
│   ├── services/               # api.ts (Axios client), authService, propertyService, appointmentService, userService, aiService
│   ├── types/                  # Shared TS interfaces matching backend API contracts
│   ├── utils/                  # formatters, validators, constants
│   ├── routes/                 # AppRoutes (React Router DOM v7 BrowserRouter)
│   ├── styles/                 # (Global tokens remain in src/index.css)
│   ├── test/                   # Vitest + React Testing Library setup & tests
│   ├── App.tsx
│   └── main.tsx
├── backend/                    # Node.js + Express + TypeScript + MongoDB API
│   ├── src/
│   │   ├── config/             # env.ts, db.ts, imagekit.ts, mailer.ts
│   │   ├── controllers/        # auth, user, property, appointment, ai, health
│   │   ├── models/             # User.ts, Property.ts, Appointment.ts
│   │   ├── routes/             # auth, user, property, appointment, ai
│   │   ├── middleware/         # auth, errorHandler, validate, upload, rateLimiter
│   │   ├── services/           # emailService, imageService, aiHubService
│   │   ├── validators/         # Zod schemas
│   │   ├── utils/              # jwt, AppError, asyncHandler, retry, slug/normalize
│   │   ├── jobs/               # seed.ts (CLI seed script with ESTORA sample homes)
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/                  # Supertest + Vitest integration tests (mongodb-memory-server)
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── docs/                       # Additional deployment/setup notes
├── vercel.json                 # Vercel SPA routing & headers
├── render.yaml                 # Render backend deployment blueprint
├── .env.example                # Frontend environment variables example
├── DEVELOPMENT_PLAN.md
├── API_DOCUMENTATION.md
└── README.md
```

## 3. Database Models (Mongoose)

### User
- `fullName` (string, required)
- `email` (string, required, unique, lowercase, indexed)
- `phone` (string, optional)
- `password` (string, required, bcrypt-hashed, `select: false`)
- `profileImage` (string, optional) + `profileImageFileId` (string, optional, `select: false`)
- `role` (`'user' | 'admin'`, default `'user'`)
- `favorites` (`ObjectId[]` ref `Property`, default `[]`)
- `isEmailVerified` (boolean, default `false`)
- `passwordResetToken` (string, SHA-256 hash, `select: false`)
- `passwordResetExpires` (Date, `select: false`)
- `passwordChangedAt` (Date, `select: false`)
- timestamps (`createdAt`, `updatedAt`)

### Property
- `title`, `description`, `propertyType` (`Apartment`, `Villa`, `Independent House`, `Plot`, `Penthouse`), `listingType` (`sale` | `rent`)
- `price` (number, min 1), `maintenance` (number, optional), `negotiable` (boolean)
- `location`: `{ city, locality, address, pincode }`
- `bedrooms`, `bathrooms`, `area` (sq. ft.)
- `furnishing`, `floor`, `parking`
- `amenities` (`string[]`)
- `images` (max 4 entries: `{ url: string; fileId?: string }[]`)
- `featured` (boolean)
- `owner` (`ObjectId` ref `User`, required, indexed)
- `status` (`'active' | 'draft' | 'sold' | 'rented'`, default `'active'`)
- timestamps (`createdAt`, `updatedAt`)
- Indexes: compound index on `{ status, listingType, propertyType, price }`, `{ 'location.city': 1, 'location.locality': 1 }`, `{ owner: 1, createdAt: -1 }`, text index on `{ title, description, 'location.city', 'location.locality', 'location.address' }`.

### Appointment
- `property` (`ObjectId` ref `Property`, required, indexed)
- `user` (`ObjectId` ref `User`, optional for guest bookings, indexed)
- `guestName`, `guestEmail`, `guestPhone`
- `appointmentDate` (string `YYYY-MM-DD`, validated future/today)
- `appointmentTime` (string, e.g. `10:00 AM`)
- `notes` (string, optional)
- `status` (`'pending' | 'confirmed' | 'cancelled'`, default `'pending'`)
- timestamps (`createdAt`, `updatedAt`)
- Indexes: `{ user: 1, appointmentDate: -1 }`, `{ guestEmail: 1, appointmentDate: -1 }`, `{ property: 1, appointmentDate: 1 }`.

## 4. API Endpoints

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Health check & service status |
| POST | `/api/auth/register` | Public | Register user & return JWT + cookie |
| POST | `/api/auth/login` | Public | Authenticate user |
| POST | `/api/auth/logout` | Public | Clear auth cookie |
| POST | `/api/auth/forgot-password` | Public | Issue single-use hashed reset token & email |
| POST | `/api/auth/reset-password` | Public | Validate token, update password, invalidate token |
| GET | `/api/users/me` | Required | Current authenticated user |
| PUT | `/api/users/profile` | Required | Update name, phone, profile image (multipart/JSON) |
| PUT | `/api/users/change-password` | Required | Change password (verifies current password) |
| GET | `/api/users/favorites` | Required | Fetch saved favorite properties |
| POST | `/api/users/favorites/:propertyId` | Required | Add property to favorites |
| DELETE | `/api/users/favorites/:propertyId` | Required | Remove property from favorites |
| GET | `/api/users/dashboard` | Required | Aggregated dashboard stats, owned listings, appointments, recent activity |
| GET | `/api/properties` | Public | List/search/filter/sort/paginate properties |
| GET | `/api/properties/mine` | Required | Current user's owned listings |
| GET | `/api/properties/:id` | Public | Property details + similar properties |
| POST | `/api/properties` | Required | Create property (multipart, up to 4 images) |
| PUT | `/api/properties/:id` | Owner | Update property, replace/remove images |
| DELETE | `/api/properties/:id` | Owner | Delete property & clean up images |
| POST | `/api/appointments/guest` | Public | Guest viewing booking |
| POST | `/api/appointments` | Required | Authenticated viewing booking |
| GET | `/api/appointments/my` | Required | Logged-in user's appointments |
| GET | `/api/appointments/:id` | Owner/User | Get single appointment (authorized) |
| PATCH | `/api/appointments/:id/cancel` | Owner/User | Cancel appointment |
| POST | `/api/ai/discover` | Public (flag) | Natural-language property discovery (Firecrawl + LLM when configured; honest DB-backed fallback otherwise) |
| GET | `/api/ai/status` | Public | Report configured AI/search providers without leaking secrets |

## 5. Development Phases & Status

- [x] Phase 0: Project inspection & `DEVELOPMENT_PLAN.md`
- [x] Phase 1-2: Dependency installation & clean folder structure
- [x] Phase 3: Mongoose models & indexes (`User`, `Property`, `Appointment`)
- [x] Phase 4: Auth system (JWT + HTTP-only cookie + bcrypt + reset tokens + profile + password change)
- [x] Phase 5-6: Property CRUD, MongoDB filtering/sorting/pagination, Multer + ImageKit image uploads
- [x] Phase 7: Property discovery frontend connected to live APIs (with persistent DB favorites)
- [x] Phase 8: Guest & authenticated appointment booking + SMTP confirmation emails
- [x] Phase 9: User dashboard (Overview, My Listings, My Appointments, Saved Properties, Profile Settings)
- [x] Phase 10: 6-step Add/Edit property form with React Hook Form, Zod, multipart upload
- [x] Phase 11: Optional AI Property Hub (`VITE_ENABLE_AI_HUB`) with Firecrawl + AI adapter, retry, deduplication, and DB fallback
- [x] Phase 12: Security hardening (Helmet, CORS allowlist, rate limiting, Zod validation, ownership checks, safe error handler)
- [x] Phase 13: SEO (`meta`, OG, `robots.txt`, `sitemap.xml`) & deployment configs (`vercel.json`, `render.yaml`)
- [x] Phase 14: Backend (Supertest + Vitest + mongodb-memory-server) & frontend (Vitest + React Testing Library) tests + build verification
- [x] Phase 15: `README.md`, `API_DOCUMENTATION.md`, `.env.example` files, final summary

## 6. Testing Strategy

- **Backend**: Vitest + Supertest against a real in-memory MongoDB (`mongodb-memory-server`) covering registration, duplicate email, login, invalid credentials, protected routes, forgot/reset password & token reuse prevention, property CRUD, ownership enforcement, multi-filter & sort queries, pagination, image validation, favorites persistence, guest & authenticated bookings, unauthorized appointment access, cancellation, and AI hub endpoint.
- **Frontend**: Vitest + React Testing Library covering SearchBar filtering, Login/Register form validation, Multi-step property form navigation/validation, PropertyCard rendering & favorite toggle, and AI Hub flag behavior.
- **Build Checks**: `npx tsc --noEmit`, `pnpm build` (frontend), `pnpm build` (backend), and `pnpm test` in both packages.
