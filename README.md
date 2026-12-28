# Artify

Artify is a full-stack digital asset marketplace for creators and buyers. Creators can publish digital work, upload previews and original files, view earnings, and manage commission requests. Buyers can browse the marketplace, purchase demo listings, download originals through expiring links, and submit commissions.

This repository contains a React/Vite frontend and an Express/MongoDB backend.

## Features

- User registration and login with JWT authentication
- `CREATOR` and `BUYER` role-based access
- Marketplace browsing, search, and category filters
- Creator directory
- Asset uploads with a 5 MiB chunked upload flow
- Separate original and preview file storage
- Canvas-based preview watermarking
- Demo purchases with 24-hour download tokens
- Creator earnings and platform-fee summaries
- Buyer, creator, and delivery commission workflows
- MongoDB persistence with Mongoose

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React 18, Vite 6, React Router 6, Tailwind CSS 3, Axios |
| Backend | Node.js, Express 4, Mongoose 8, JWT, bcryptjs, Multer |
| Database | MongoDB |
| Uploads | Filesystem storage under `server/uploads` |

## Project Structure

```text
artify/
├── client/                 # React/Vite frontend
│   ├── src/
│   │   ├── api/            # Axios API and media URL helpers
│   │   ├── components/     # Shared layout and UI components
│   │   ├── context/        # Authentication context
│   │   ├── pages/          # Public and role-protected pages
│   │   └── utils/          # Formatting and watermark utilities
│   └── package.json
├── server/                 # Express/MongoDB backend
│   ├── config/             # MongoDB connection
│   ├── controllers/        # Request and business logic
│   ├── middleware/         # Authentication, uploads, and errors
│   ├── models/             # Mongoose models
│   ├── routes/             # Express API routes
│   ├── scripts/            # Chunked upload helper
│   └── uploads/            # Originals, previews, and temporary chunks
├── docs/                   # Project handbook and screenshots
└── README.md
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB Community Server

MongoDB Compass is optional and can be used to inspect the `artify` database.

## Local Setup

### 1. Start MongoDB

Start MongoDB Community Server and verify that it is available at:

```text
mongodb://localhost:27017
```

The default application database is `artify`.

### 2. Configure the backend

Create `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/artify
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
DOWNLOAD_TOKEN_HOURS=24
```

Install dependencies and start the API:

```powershell
cd server
npm install
npm run dev
```

The health endpoint should be available at `http://localhost:5000/api/health`.

### 3. Configure the frontend

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

In a second terminal:

```powershell
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

## Application Flow

1. Register a `CREATOR` account and a `BUYER` account.
2. Sign in as the creator and publish an asset.
3. Confirm the asset and preview appear in the marketplace.
4. Sign in as the buyer and purchase the asset.
5. Open the buyer dashboard to download the original through the expiring link.
6. Submit a commission to a creator from the creators page.
7. Sign in as the assigned creator to accept and deliver the commission.

## Key API Areas

All API routes are prefixed with `/api`.

| Area | Endpoints |
|---|---|
| Health | `GET /api/health` |
| Authentication | `/api/auth/register`, `/api/auth/login`, `/api/auth/me`, `/api/auth/creators` |
| Assets | `/api/assets`, `/api/assets/:id`, `/api/assets/mine`, `/api/assets/:id/preview` |
| Chunked uploads | `/api/assets/chunks/init`, `/api/assets/chunks/:uploadId/:index`, `/api/assets/chunks/:uploadId/complete` |
| Purchases | `/api/purchases/:assetId`, `/api/purchases/mine`, `/api/purchases/creator/earnings` |
| Downloads | `/api/download/:token` |
| Commissions | `/api/commissions`, `/api/commissions/mine`, `/api/commissions/:id/status` |

Protected endpoints require:

```text
Authorization: Bearer <JWT>
```

See [server/README.md](server/README.md) for complete route details and upload examples.

## Chunked Upload

The server accepts files up to 100 MiB in 5 MiB chunks. The Node helper can upload a file without manually splitting it:

```powershell
$env:ARTIFY_TOKEN = "PASTE_CREATOR_JWT_HERE"
cd server
node .\scripts\upload-chunked.js "C:\path\to\asset.glb" "Asset title" 500 "3D Model" "Asset description"
```

Set `ARTIFY_API_URL` if the API is not running on `http://localhost:5000`.

## Build and Run

Backend:

```powershell
cd server
npm start
```

Frontend production build:

```powershell
cd client
npm run build
npm run preview
```

## Upload and Storage Details

- Original assets are stored in `server/uploads/originals`.
- Public previews are stored in `server/uploads/previews`.
- Temporary chunk data is stored in `server/uploads/chunks`.
- Originals are not exposed through static-file hosting; downloads require a valid, unexpired token.
- Previews use a separate route and are not the original asset.
- Canvas watermarks are browser-side deterrents, not DRM.

## Demo Limitations

- Purchases are demo records; no payment gateway is included.
- The creator earning calculation is 85% of the purchase price, with a 15% platform fee.
- The frontend stores JWTs in `localStorage`.
- Download links expire according to `DOWNLOAD_TOKEN_HOURS` and are not reissued from the UI.
- Expired or abandoned chunk sessions require server-side cleanup and maintenance improvements before production use.
- Production use also needs stronger file validation, malware scanning, rate limiting, secure cookies, payment verification, and durable cloud object storage.

For MongoDB migration and deployment storage considerations, see [server/README.md](server/README.md).
