# ZYNEXOTP — Beli Nomor Kosong, Terima OTP Tanpa Ribet

![Next.js](https://img.shields.io/badge/Next.js-14.2-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel)
![Upstash Redis](https://img.shields.io/badge/Redis-Upstash-DC382D?logo=redis)
![Telegram Bot](https://img.shields.io/badge/Telegram-Bot-26A5E4?logo=telegram)
![Google OAuth](https://img.shields.io/badge/Google-OAuth-4285F4?logo=google)
![License MIT](https://img.shields.io/badge/License-MIT-green)

![ZYNEXOTP logo](public/logo/logo-full.svg)

> **ZYNEXOTP** is a full-stack marketplace for empty / one-time-password (OTP) phone numbers.
> Users log in with Google, top up a manual balance via QRIS, the owner approves payment
> through a Telegram Bot inline keyboard, and orders are placed on the **RuangOTP** provider
> with the OTP code delivered live on the dashboard.

## Table of Contents

- [Description](#description)
- [Tech Stack](#tech-stack)
- [Architecture & Flow](#architecture--flow)
- [Prerequisites](#prerequisites)
- [Local Installation](#local-installation)
- [Google OAuth Setup](#google-oauth-setup)
- [Upstash Redis Setup](#upstash-redis-setup)
- [Vercel Blob Setup](#vercel-blob-setup)
- [Telegram Bot Setup](#telegram-bot-setup)
- [RuangOTP Setup](#ruangotp-setup)
- [QRIS Owner Image](#qris-owner-image)
- [Environment Variables](#environment-variables)
- [Deploy to Vercel](#deploy-to-vercel)
- [Folder Structure](#folder-structure)
- [API Endpoints](#api-endpoints)
- [Top-up Flow (Step by Step)](#top-up-flow-step-by-step)
- [Order Flow (Step by Step)](#order-flow-step-by-step)
- [Theme Customization](#theme-customization)
- [Troubleshooting](#troubleshooting)
- [License](#license)
- [Credits](#credits)

## Description

ZYNEXOTP sells disposable phone numbers used to receive SMS verification codes (OTP) for
third-party services. Because the platform runs on a **manual balance model**, every top-up
requires a QRIS transfer and a payment receipt; the owner reviews the receipt from Telegram and
approves or rejects it with one tap. Approved balance is spent atomically when an order is placed
on RuangOTP; failed purchases are refunded automatically.

### Features

- Google OAuth login with owner / user role resolution from `EMAIL_OWNER`
- Manual QRIS top-up with payment-proof upload to Vercel Blob
- Telegram Bot webhook with inline `Approve / Reject` buttons for pending top-ups
- New-user registration notification (city, country, IP, Google Maps link) to the owner
- RuangOTP integration: countries, services, prices, buy, check-status, cancel
- Markup percentage applied on top of provider price, rounded up to the nearest 100
- Live OTP polling on the order page with countdown timer, copy button, cancel-refund and complete actions
- Owner dashboard: statistics, pending top-ups, all users, all top-ups, all orders, manual balance adjustment
- Neobrutalist design system: thick black borders, hard shadows, solid colors, blueprint grid background
- Hero Vanta.NET animation, rough-notation headline highlight, looping Lottie animations on the feature section

<!-- tambahkan screenshot: landing page, dashboard, top-up QRIS, order status, admin overview -->

## Tech Stack

| Layer | Technology | Reason |
| --- | --- | --- |
| Framework | Next.js 14 App Router | Server components, route handlers, easy Vercel deploy |
| Language | TypeScript (strict) | Typed Redis records, provider payloads and API responses |
| Styling | TailwindCSS + custom neobrutalist theme | Fast consistent design tokens and utility classes |
| Auth | NextAuth.js v5 (Auth.js) + Google Provider | Standard OAuth flow with JWT sessions and role callbacks |
| Database | Upstash Redis (`@upstash/redis`) | Serverless HTTP Redis, no persistent server required |
| File storage | Vercel Blob (`@vercel/blob`) | Public URLs for payment-proof images |
| Bot | Telegram Bot API via `fetch` | Lightweight, Vercel-friendly, no heavy SDK |
| Provider | RuangOTP REST API (`fetch`, typed client) | Single source of numbers and OTP delivery |
| Animations | Vanta.NET (CDN), rough-notation, lottie-react | Hero network, headline highlight, feature loops |

## Architecture & Flow

```text
[Browser]
   │  Google OAuth
   ▼
[Next.js Route Handlers] ───────────────► [Upstash Redis]
   │  session / users / balances          users:* topups:* orders:* transactions:*
   │
   ├── POST /api/topup/create  ──► pending record
   ├── POST /api/topup/upload   ──► Vercel Blob proof ──► Telegram sendPhoto + inline keys
   │                                                         │ owner taps Approve/Reject
   ▼                                                         ▼
[Telegram Webhook] ◄──── Telegram cloud ◄────────── [BotFather token]
   │ approve: HINCRBYFLOAT balance + txn record
   ▼
[Order page] ──► GET  /api/ruangotp/products  (countries / services, cached 1h)
              ──► GET  /api/ruangotp/price    (servers + markup, cached 60s)
              ──► POST /api/orders/create      (atomic Lua debit ──► RuangOTP /order-v2/buy)
                                       │ on failure ──► automatic refund
              ──► GET  /api/orders/[id]/status ──► RuangOTP /order-v2/check-status (polled 5s)
              ──► POST /api/orders/[id]/cancel ──► RuangOTP /cancel + refund
```

High-level user journey:

```text
Login Google → Lihat saldo 0 → Topup QRIS + upload bukti
            → Owner approve via Telegram → Saldo bertambah
            → Pilih negara + layanan + server → Beli
            → Nomor muncul → Polling OTP → Copy kode → Selesai / Cancel-refund
```

## Prerequisites

- Node.js 20 or newer
- A Google Cloud OAuth client (free tier)
- An Upstash Redis database (free tier)
- A Vercel account with a Blob store
- A Telegram Bot token from `@BotFather`
- A RuangOTP account with a User ID

## Local Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/zynexotp.git
cd zynexotp

# 2. Install dependencies
npm install

# 3. Copy environment template
cp .env.example .env.local

# 4. Fill every variable in .env.local (see sections below)

# 5. Run the dev server
npm run dev
```

Open `http://localhost:3000`. The landing page is public; `/login` starts the Google flow.

> **Note:** Redis, Telegram and RuangOTP calls are skipped gracefully when their env vars are
> empty, but full functionality requires all providers configured.

## Google OAuth Setup

1. Open the [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Create a project (or pick an existing one).
3. **Credentials → Create Credentials → OAuth client ID** → Application type: **Web application**.
4. Add authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://<your-domain>.vercel.app/api/auth/callback/google`
5. Copy the **Client ID** and **Client secret** into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
6. Under **OAuth consent screen**, add your own Google account as a test user while the app is in "Testing" mode.

## Upstash Redis Setup

1. Sign in at [console.upstash.com](https://console.upstash.com) and click **Create Database**.
2. Pick the region closest to your Vercel deployment (e.g. `apne1` for Southeast Asia).
3. Open the database and copy the **REST API** values:
   - `UPSTASH_REDIS_REST_URL` → `https://<db>.upstash.io`
   - `UPSTASH_REDIS_REST_TOKEN` → the REST token.

Keys follow a prefix schema (`users:`, `topups:`, `orders:`, `transactions:`, `settings:`); no migrations are required.

## Vercel Blob Setup

1. Open your project on [vercel.com](https://vercel.com) (or create one during import).
2. **Storage → Create → Blob Store**, link it to the project.
3. Copy `BLOB_READ_WRITE_TOKEN` into `.env.local`. The proof uploader stores files under `proofs/` with public access.

## Telegram Bot Setup

1. Chat with `@BotFather` → send `/newbot` → follow prompts → save the HTTP API token.
2. Open your new bot in Telegram and send `/start` (this creates your private chat).
3. Open `https://api.telegram.org/bot<TOKEN>/getUpdates` and copy `result[0].chat.id` → `TELEGRAM_OWNER_CHAT_ID`.
4. Generate a random secret (for example `openssl rand -hex 24`) → `TELEGRAM_WEBHOOK_SECRET`.
5. After deployment, register the webhook either with the helper:

```bash
TELEGRAM_BOT_TOKEN=... TELEGRAM_WEBHOOK_SECRET=... NEXTAUTH_URL=https://<domain>.vercel.app \
  npx tsx scripts/set-webhook.ts
```

   or with curl:

```bash
curl -X GET "https://<domain>.vercel.app/api/telegram/set-webhook" \
  -H "Authorization: Bearer $TELEGRAM_WEBHOOK_SECRET"
```

6. The owner chat receives `/start` statistics (pending top-ups, active orders) and photo messages with `✅ Verifikasi` / `❌ Tolak` inline buttons.

## RuangOTP Setup

1. Register at [ruangotp.net](https://ruangotp.net) and copy your **User ID** → `RUANGOTP_USER_ID`.
2. If the provider enforces IP whitelisting, either add the Vercel egress IPs or disable the whitelist until the setup is verified (HTTP `403` from the client means this exact problem).
3. Optional: set `RUANGOTP_WEBHOOK_SECRET` and register `https://<domain>.vercel.app/api/ruangotp/webhook` in the RuangOTP dashboard so OTP codes can be pushed instantly instead of only polled.
4. Configure the default margin in `DEFAULT_MARKUP_PERCENT` (default `30`).

## QRIS Owner Image

Replace the placeholder file before going live:

```text
public/assets/qris-owner.png
```

Use your actual static QRIS image (PNG recommended, roughly square). The page always renders this
file; no database record is required for the QRIS itself.

## Environment Variables

| Variable | Required | Description | Example |
| --- | --- | --- | --- |
| `NEXTAUTH_URL` | Yes | Canonical app URL (used for the Telegram webhook registration) | `https://app.example.com` |
| `NEXTAUTH_SECRET` | Yes | Random 32+ char secret for JWT signing (`openssl rand -hex 32`) | `a1b2...` |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID | `xxx.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth client secret | `GOCSPX-xxx` |
| `EMAIL_OWNER` | Yes | Comma-separated owner emails that receive the `owner` role | `owner@example.com,second@example.com` |
| `UPSTASH_REDIS_REST_URL` | Yes | Upstash Redis REST URL | `https://xxx.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | Yes | Upstash Redis REST token | `Axxx...` |
| `TELEGRAM_BOT_TOKEN` | Yes | Bot token from `@BotFather` | `123456:ABC...` |
| `TELEGRAM_OWNER_CHAT_ID` | Yes | Private chat id that receives approvals | `987654321` |
| `TELEGRAM_WEBHOOK_SECRET` | Yes | Secret sent as `secret_token` and verified in headers | `openssl rand -hex 24` |
| `BLOB_READ_WRITE_TOKEN` | Yes | Vercel Blob read-write token | `vercel_blob_rw_...` |
| `RUANGOTP_USER_ID` | Yes | Provider user id sent as `x-user-id` | `10023` |
| `RUANGOTP_WEBHOOK_SECRET` | No | HMAC secret for provider push webhook verification | `random-string` |
| `DEFAULT_MARKUP_PERCENT` | No | Margin percent added to provider price (default `30`) | `30` |
| `MIN_TOPUP` | No | Minimum top-up in IDR (default `10000`) | `10000` |

## Deploy to Vercel

1. Push the repository to GitHub (or GitLab/Bitbucket).
2. Open [vercel.com/new](https://vercel.com/new) and **Import** the repository.
3. In **Settings → Environment Variables**, add every variable from the table above for Production (and Preview if needed).
4. Deploy. Next.js detects the framework automatically; `vercel.json` pins API routes to the Node.js runtime.
5. Run the Telegram webhook registration (see [Telegram Bot Setup](#telegram-bot-setup)).
6. Replace `public/assets/qris-owner.png` with the real QRIS before announcing the service.

## Folder Structure

```text
zynexotp/
├── package.json                  # dependencies and scripts (dev/build/set-webhook)
├── next.config.js                # Next.js config + remote image patterns
├── tailwind.config.ts            # neobrutalist theme tokens (colors, fonts, hard shadows)
├── postcss.config.js
├── tsconfig.json                 # strict TypeScript + "@/*" path alias
├── .env.example                  # every required environment variable
├── vercel.json                   # Node.js runtime for API routes
├── public/
│   ├── assets/qris-owner.png     # PLACEHOLDER — replace with the real QRIS image
│   └── logo/                     # four SVG logo variants (mark / full / light / mono)
├── scripts/
│   └── set-webhook.ts            # one-shot Telegram webhook registration helper
└── src/
    ├── auth.ts                   # NextAuth v5 config, owner role, Redis user upsert
    ├── middleware.ts             # guards /dashboard /topup /order /history /admin
    ├── lib/
    │   ├── redis.ts              # Upstash client + key schema helpers
    │   ├── ruangotp.ts            # typed provider client, caching, 429 retry
    │   ├── telegram.ts            # bot API calls + approve/reject mutation logic
    │   ├── geo.ts                 # Vercel edge geo headers → normalized location
    │   ├── blob.ts                # Vercel Blob proof upload helper
    │   ├── settings.ts            # business settings (markup, min top-up)
    │   └── utils.ts               # ID generation, IDR formatting, rounding
    ├── types/index.ts             # shared TypeScript records
    ├── types/next-auth.d.ts       # session.user.role augmentation
    ├── components/                # Navbar, Footer, Vanta, RoughTitle, Lottie, forms, tables
    └── app/
        ├── page.tsx               # public landing (hero + cara order + reasons)
        ├── login/                 # Google sign-in card
        ├── dashboard/             # balance, active orders, latest transactions
        ├── topup/                 # amount form, QRIS card, proof upload, history
        ├── order/                 # country → service → server picker
        ├── order/[id]/            # live OTP polling page
        ├── history/               # transactions + orders tabs
        ├── admin/                 # owner overview, users, top-ups, orders
        └── api/                   # all route handlers (auth, topup, telegram, orders, admin)
```

## API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET/POST | `/api/auth/[...nextauth]` | Public | NextAuth Google OAuth handlers |
| POST | `/api/topup/create` | User | Creates a pending top-up record |
| POST | `/api/topup/upload` | User | Uploads proof image to Blob and notifies the bot |
| POST | `/api/telegram/webhook` | Secret header | Telegram updates (callbacks + `/start`) |
| GET | `/api/telegram/set-webhook` | Bearer secret | Registers the Telegram webhook once |
| GET | `/api/ruangotp/products` | User | Countries, or services when `?country=` given |
| GET | `/api/ruangotp/price` | User | Servers with sell price (markup applied) |
| POST | `/api/ruangotp/webhook` | HMAC | Optional provider push of OTP codes |
| POST | `/api/orders/create` | User | Atomic debit → buy on provider → refund on failure |
| GET | `/api/orders/[id]/status` | Owner/Owner | Polls provider status, syncs OTP into Redis |
| POST | `/api/orders/[id]/cancel` | Owner/Owner | Cancels on provider and refunds sell price |
| POST | `/api/orders/[id]/complete` | Owner/Owner | Marks the order completed |
| GET/POST | `/api/admin/topups` | Owner | Lists top-ups; approve/reject actions |
| GET | `/api/admin/stats` | Owner | Aggregate counters and revenue |
| POST | `/api/admin/users/adjust` | Owner | Manual balance adjustment + transaction record |

## Top-up Flow (Step by Step)

1. User opens `/topup`, enters an amount (minimum `MIN_TOPUP`) or picks a preset (10k / 25k / 50k / 100k).
2. `POST /api/topup/create` stores a `pending` record and returns the top-up ID.
3. The page shows the QRIS image, the exact nominal and the large reference ID to write in the transfer note.
4. After paying, the user selects the receipt image and submits it.
5. `POST /api/topup/upload` saves the image to Vercel Blob, stores `proof_url`, and sends a `sendPhoto` to the owner chat with inline `✅ Verifikasi` and `❌ Tolak` buttons.
6. The owner taps a button; the webhook either increments the user balance and writes a `topup` transaction, or marks the top-up `rejected`. The original Telegram message is edited to the final state.
7. The user sees the updated balance on `/dashboard` and the latest entry in `/history`.

## Order Flow (Step by Step)

1. User opens `/order` and selects a country (loaded from `GET /country-v2/list`, cached 1 hour).
2. Services for that country load from `GET /services-v2/list?country=<id>`.
3. After choosing a service, servers load from `GET /cekharga-v2/info?service=<>&country=<>`; the sell price = provider price × (1 + markup%) rounded up to the nearest 100.
4. Clicking **Beli** sends `POST /api/orders/create`. The balance is debited atomically with a Lua script before the provider call.
5. The route calls `GET /order-v2/buy` with `expected_price`; on provider error the sell price is refunded and a `refund` transaction is recorded.
6. On success the order status becomes `WAIT_CODE`, the order page polls `GET /api/orders/[id]/status` every 5 seconds, which calls `GET /order-v2/check-status`.
7. When the OTP arrives it is displayed prominently with a copy button; **Tandai Selesai** closes the order, while **Batalkan & Refund** calls `/order-v2/cancel` and refunds the sell price.

## Theme Customization

- **Colors** — edit the palette in `tailwind.config.ts`: `biru_muda`, `biru_tua`, `hitam`, `kuning`, `putih`, `krem_foto`, `aksen_hijau`, `aksen_merah`.
- **Fonts** — both fonts come from `next/font/google` in `src/app/layout.tsx` (`Space Grotesk`, `Archivo Black`); swap the imports to change the typography.
- **Markup** — set `DEFAULT_MARKUP_PERCENT`; the owner can later change `settings:config.markup_percent` directly in Redis.
- **Minimum top-up** — set `MIN_TOPUP`; likewise `settings:config.min_topup` overrides it at runtime.
- **Blueprint grid** — the 40px grid pattern lives in `body` inside `src/app/globals.css`; adjust `background-size` or the `#E5E5E5` alpha for density.
- **Shadows / borders** — `shadow-neo`, `shadow-neo-sm` and the `border-4 border-black` utilities are defined once in the Tailwind config and `globals.css`.

## Troubleshooting

1. **Google OAuth redirect error (`redirect_uri_mismatch`)**
   Add both `http://localhost:3000/api/auth/callback/google` and the production callback URL in the Google Console, then restart the dev server. Ensure `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` match the active environment.

2. **Telegram buttons do nothing / no webhook message arrives**
   Confirm `NEXTAUTH_URL` matches the public HTTPS domain and call `GET /api/telegram/set-webhook` with the bearer secret. Check `getUpdates` remains empty while the webhook is active (a registered webhook disables polling). Verify `TELEGRAM_WEBHOOK_SECRET` equals the value sent at registration.

3. **RuangOTP returns HTTP 403**
   The provider rejected the `x-user-id` or blocked the server IP. Double-check `RUANGOTP_USER_ID`, and whitelist the Vercel egress IPs (or temporarily disable IP restrictions) in the RuangOTP dashboard.

4. **Geo fields show `Unknown` on localhost**
   Vercel injects `x-vercel-ip-*` headers only on deployed traffic. Local development intentionally falls back to `Unknown`; deploy a Preview deployment to verify location capture.

5. **Proof upload fails (`502` from `/api/topup/upload`)**
   Make sure `BLOB_READ_WRITE_TOKEN` exists in the environment and the Blob store is linked to the Vercel project. Files are limited to 5 MB and must be PNG/JPEG/WEBP/GIF; otherwise the route returns a validation error.

6. **Order creation says "Saldo tidak mencukupi" after a top-up approval**
   The sell price is rounded up to the nearest 100 and may exceed the nominal balance; top up a slightly larger amount. Refunds for failed provider buys appear as `refund` entries in `/history`.

## License

Released under the [MIT License](./LICENSE).

## Credits

- Design language: neobrutalist utilities built on TailwindCSS.
- Number and OTP supply: [RuangOTP](https://ruangotp.net).
- Animations: Vanta.NET, rough-notation, LottieFiles public animations.
