# Enalah — Multi-Vendor Services Marketplace

A production-grade, Arabic-first (RTL) multi-vendor services marketplace built for businesses, nonprofits, and independent professionals in Saudi Arabia. Enalah connects organizations seeking administrative, financial, legal, and technical services with verified freelance specialists through an escrow-style order workflow, real-time messaging, and integrated payments.

**Live Platform:** [https://enalink.sa](https://enalink.sa)

---

## Project Overview

Organizations and nonprofits frequently need specialized administrative, accounting, governance, and digital services on demand without full-time hiring overhead. Enalah addresses this gap by providing:

- **For Buyers:** Service discovery across 11+ specialized categories, transparent pricing, real-time communication with providers, wallet funding, online checkout, delivery confirmation, and post-completion ratings.
- **For Service Providers (Sellers):** Verified provider profiles, service publishing and management, incoming order tracking, wallet balance management, and withdrawal requests.
- **For Platform Administrators:** Moderation, identity and service verification workflows, order dispute/chat oversight, discount codes, and operational dashboards.

---

## Live Demo

- **Production Website:** [https://enalink.sa](https://enalink.sa)

---

<!--
## Project Screenshots

> Screenshots are omitted from this repository to ensure no production user profiles, private messages, or financial records are exposed.
> To add sanitized screenshots for your portfolio:
> 1. Capture screenshots using seeded or anonymized test data only.
> 2. Store them under `docs/screenshots/` (e.g., `home.png`, `category.png`, `service-details.png`).
> 3. Embed them here using relative Markdown image links.
-->
## Key Features

- **Multi-Vendor Marketplace:** Dual-role accounts (buyers and sellers) with public profile pages (`/user/:username`), ratings, and portfolio listings.
- **Authentication & Verification:** Email/password and Google OAuth authentication via Supabase Auth, email verification flows, and identity verification requests.
- **Service Listings & Management:** Create, edit, and publish services with compressed image uploads, delivery timelines, and category tagging.
- **Search & Fair-Rotation Discovery:** Client-side Arabic-normalized search (stripping diacritics and normalizing Alef/Teh Marbuta variants) and deterministic time-bucket fair rotation (`src/utils/serviceRotation.js`) so all sellers receive balanced visibility.
- **Favorites:** Bookmark and manage saved services.
- **Real-Time Messaging & Presence:** Live order-linked chat, voice/file attachments, unread message counters, and online presence indicators.
- **Order Lifecycle & Escrow-Style Flow:** Order creation, in-progress tracking, delivery confirmation, automatic commission calculation, and post-completion reviews.
- **Wallet & Payment Integration:** Wallet top-ups and service checkout integrated with **PayTabs** via a dedicated Node.js/Express backend (`marketplace-payment-gateway-main/`), plus seller withdrawal request workflows.
- **Admin Dashboard:** User management, identity/service verification review, order monitoring, problem reports, discount codes, and campaign management.
- **Responsive Arabic RTL Interface:** Mobile-first, RTL-native UI with route-level code splitting (`React.lazy`) and SEO/AEO structured data.

---

## Technology Stack

- **Frontend:** React 19, Vite 7, React Router v7, TailwindCSS v4, Material UI (`@mui/material`), React Hook Form, React Helmet Async, React Toastify, `browser-image-compression`.
- **Database, Auth, Storage & Realtime:** Supabase (PostgreSQL, Row Level Security, `SECURITY DEFINER` RPCs, Supabase Auth, Supabase Storage, Supabase Realtime).
- **Payment & Email Gateway (`marketplace-payment-gateway-main/`):** Node.js, Express (Vercel Serverless), PayTabs API, Resend API.
- **Hosting & Edge SEO:** Firebase Hosting (`firebase.json`) with Cloud Functions (`functions/`) for bot prerendering and live XML sitemap proxying.
- **Tooling & CI:** ESLint 9, GitHub Actions, Node.js test scripts.

---

## System Architecture

```mermaid
flowchart LR
  User["Browser (React 19 + Vite SPA)"] -->|Auth / RLS Queries / Realtime| Supabase["Supabase (Postgres + Auth + Storage + Realtime)"]
  User -->|Payment Init / Payout API| Gateway["Node.js / Express Gateway (Vercel)"]
  Gateway -->|Payment & Payout Requests| PayTabs["PayTabs API"]
  PayTabs -->|Signed Webhook Callback| Gateway
  Gateway -->|Service Role RPCs| Supabase
  Gateway -->|Transactional & Campaign Emails| Resend["Resend API"]
  Crawler["Search Engine / Social Bots"] --> Hosting["Firebase Hosting"]
  Hosting -->|Bot Prerender & Sitemap| Functions["Firebase Cloud Functions"]
```

---

## Project Structure

```text
.
├── .github/workflows/             # CI pipeline (lint, unit tests, production build)
├── api/                           # Root serverless helpers
├── campaigns/                     # Outreach campaign templates & validation utilities
├── docs/                          # Migration runbooks, SEO/AEO documentation
├── functions/                     # Firebase Cloud Functions (SEO bot gateway & sitemap proxy)
├── marketplace-payment-gateway-main/
│   ├── api/                       # Serverless endpoints (payout, email, admin helpers)
│   ├── controllers/               # PayTabs payment & callback handlers
│   ├── routes/                    # Express route definitions
│   ├── services/                  # PayTabs & notification service wrappers
│   └── utils/                     # Validation, idempotency, logging, email helpers
├── public/                        # Static assets, robots.txt, manifest, generated sitemap
├── scripts/                       # Build-time sitemap generator & Node.js test scripts
├── src/
│   ├── Components/                # Reusable UI & feature components (Admin, Auth, Chat, Home, etc.)
│   ├── Firebase/                  # Legacy Firebase client config & migration utilities
│   ├── Pages/                     # Route-level lazy-loaded pages
│   ├── assets/                    # Static images and SVG assets
│   ├── context/                   # AuthContext, NotificationContext, UnreadMessagesContext
│   ├── data/                      # Categories, SEO config, blog articles, navigation links
│   ├── hooks/                     # Custom hooks (useServices, useSearchServices, presence, etc.)
│   ├── lib/                       # Supabase client initialization & storage helpers
│   ├── services/                  # Data access & integration layer (auth, chat, payment, storage)
│   ├── utils/                     # Date formatting, fair rotation, image compression, SEO helpers
│   ├── App.jsx                    # Route configuration & providers
│   └── main.jsx                   # Application entry point
├── supabase/
│   └── migrations/                # PostgreSQL schema, RLS policies, triggers & RPCs
├── .editorconfig
├── .env.example
├── .gitignore
├── eslint.config.js
├── firebase.json
├── package.json
└── vite.config.js
```

---

## Getting Started

### Prerequisites

- **Node.js** >= 20.x
- **npm** >= 10.x
- A **Supabase** project (with migrations from `supabase/migrations/` applied)
- Optional: A **PayTabs** & **Resend** account for the payment/email gateway

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Ali-mohamed10/marketplace.git
cd marketplace

# 2. Install frontend dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env
```

### Development & Verification Commands

```bash
# Start local development server (http://localhost:5173)
npm run dev

# Run ESLint across the project
npm run lint

# Run utility and fair-rotation unit tests
npm test

# Generate sitemap and build for production (outputs to dist/)
npm run build

# Preview production build locally
npm run preview
```

---

## Environment Variables

Environment variables are strictly separated between browser-safe public keys (`VITE_*`) and server-only secrets:

- **Frontend (`.env` based on `.env.example`):**
  - `VITE_SUPABASE_URL` — Supabase project URL
  - `VITE_SUPABASE_PUBLISHABLE_KEY` — Supabase publishable/anon key (safe for browser use with RLS enabled)
  - `VITE_BACKEND_URL` — Payment & email gateway base URL
  - `VITE_VAPID_PUBLIC_KEY` — Public Web Push VAPID key
- **Backend (`marketplace-payment-gateway-main/.env` based on `marketplace-payment-gateway-main/.env.example`):**
  - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — Server-side admin DB access
  - `PAYTABS_SERVER_KEY`, `PAYTABS_PROFILE_ID` — Server-side PayTabs credentials
  - `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_REPLY_TO` — Email delivery configuration
  - `SERVER_SECRET_KEY` — Internal server-to-server authorization secret

Never commit `.env` files or prefix private server credentials with `VITE_`.

---

## Security

- **Row Level Security (RLS) & Column Guards:** PostgreSQL RLS policies enforce ownership on orders, chats, messages, notifications, and services. Database triggers (`protect_profile_sensitive_columns`) prevent client-side tampering with `role` and `wallet_balance`.
- **Atomic Financial RPCs:** Wallet purchases (`purchase_service_with_wallet`), order completion credits (`complete_order_and_credit_seller`), and wallet recharges execute inside PostgreSQL `SECURITY DEFINER` transactions using `FOR UPDATE` row locking.
- **Webhook Signature Verification:** PayTabs payment callbacks are verified server-side via SHA-256 signature validation (`paytabsService.validateSignature`) before updating order or wallet state.
- **Secret Isolation:** Payment server keys, Supabase service-role keys, and email API keys reside strictly in backend/serverless environments.

---

## Engineering Highlights

- **Fair Service Rotation (`src/utils/serviceRotation.js`):** Deterministic time-bucket hashing rotates service listings every 6 hours so all sellers receive equitable exposure without breaking pagination or causing hydration/UI jitter.
- **Arabic Search Normalization (`src/hooks/useSearchServices.js`):** Strips Arabic diacritics and normalizes character variants (`إ/أ/آ/ا`, `ة/ه`, `ى/ي`) client-side over a cached published-services pool for instant, typo-tolerant search.
- **Zero-Downtime Firebase-to-Supabase Adapter (`src/services/firebaseService.js`):** Preserved existing UI service contracts during the database migration from Firestore to Supabase PostgreSQL, allowing incremental cutover without breaking frontend components.
- **Client-Side Image Compression & Chunk Optimization:** Compresses uploaded images in the browser prior to storage upload and splits vendor bundles (`react-vendor`, `supabase-vendor`, `utils-vendor`, `toast-vendor`) with Gzip and Brotli compression in `vite.config.js`.

---

## Author

**Ali Mohamed** — Full-stack Developer  
Portfolio: [https://ali-dev400.vercel.app/](https://ali-dev400.vercel.app/)

---

## Ownership & License

This project was developed for a real client (**Enalah Administrative Platform** — [https://enalink.sa](https://enalink.sa)).  
All intellectual property rights belong to the project owner. No open-source license is granted by default; confirm ownership and publication permissions before distributing or reusing this source code.
