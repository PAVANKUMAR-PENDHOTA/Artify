# Artify Backend — Phase 1.1

Node.js + Express + Mongoose backend for the Artify digital asset marketplace. It is configured for **local MongoDB only** by default. This iteration adds real 5 MiB chunk assembly, a Node-based upload test helper, and a separate preview upload endpoint.

## Requirements
- Node.js 18+
- MongoDB Community Server running locally
- MongoDB Compass (the GUI client)

> Compass is not the database server. Install/start MongoDB Community Server first, then connect Compass to `mongodb://localhost:27017`.

## Run locally (Windows PowerShell)
1. Open the `server` folder in VS Code.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set a long private JWT secret:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/artify
   JWT_SECRET=replace_this_with_a_long_random_secret
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   DOWNLOAD_TOKEN_HOURS=24
   ```
4. Start MongoDB Community Server and connect Compass to `mongodb://localhost:27017`.
5. Run `npm run dev` and check `http://localhost:5000/api/health`.
6. The `artify` database and collections appear after the first records are written.

## API routes
Send `Authorization: Bearer <JWT>` on protected routes. Multipart field names are important.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/register` | Public | Register `{name,email,password,role,bio?}`; roles `CREATOR` or `BUYER` |
| POST | `/api/auth/login` | Public | Login `{email,password}` |
| GET | `/api/auth/me` | Authenticated | Current user |
| GET | `/api/auth/creators` | Public | Creator directory |
| GET | `/api/assets` | Public | Browse published assets, optional `?category=3D%20Model` |
| GET | `/api/assets/:id` | Public | Public asset details without original path |
| POST | `/api/assets` | CREATOR | Single-request upload; multipart text fields `title,description,price,category,royaltyPercent?` and file field `file`; max 100 MB |
| POST | `/api/assets/chunks/init` | CREATOR | Initialize chunked upload with JSON metadata below |
| POST | `/api/assets/chunks/:uploadId/:index` | CREATOR owner | Upload one 5 MiB-or-smaller chunk using multipart field `chunk` |
| POST | `/api/assets/chunks/:uploadId/complete` | CREATOR owner | Assemble chunks and create Asset |
| DELETE | `/api/assets/chunks/:uploadId` | CREATOR owner | Abort upload and remove temporary chunks |
| POST | `/api/assets/:id/preview` | CREATOR owner | Upload preview image using multipart field `preview` (PNG/JPG/JPEG/WEBP, max 10 MB) |
| GET | `/api/assets/:id/preview` | Public | Stream preview bytes; response is not the original asset |
| GET | `/api/assets/mine` | CREATOR | Creator's assets |
| DELETE | `/api/assets/:id` | CREATOR owner | Delete asset only if it has no completed purchase |
| POST | `/api/purchases/:assetId` | BUYER | Create a demo purchase record and a 24-hour download token |
| GET | `/api/purchases/mine` | BUYER | Purchase history and expiry status |
| GET | `/api/purchases/creator/earnings` | CREATOR | Sales and 85% earnings / 15% platform fee |
| GET | `/api/download/:token` | Token | Download original if token exists and has not expired; expired links return HTTP 410 |
| POST | `/api/commissions` | BUYER | Create `{creator,details,budget,deadline}` |
| GET | `/api/commissions/mine` | Authenticated | Buyer's requests or creator's assigned requests |
| PATCH | `/api/commissions/:id/status` | Assigned CREATOR | `{status:"Accepted"}` then `{status:"Delivered"}` |

## Test real chunked upload

Chunk size is fixed at 5 MiB (5,242,880 bytes), with a maximum complete file size of 100 MiB. Chunks are zero-indexed and sent in order, although the API does not require order. Each chunk must have its exact expected byte size. Upload sessions expire after two hours if abandoned.

### 1. Initialize a session

Send `POST http://localhost:5000/api/assets/chunks/init` with Bearer `CREATOR_TOKEN`, Body → raw → JSON:

```json
{
  "title": "Chunked Fantasy Model",
  "description": "Uploaded with chunk assembly",
  "price": 500,
  "category": "3D Model",
  "royaltyPercent": 85,
  "originalName": "sample.glb",
  "fileSize": 5242880
}
```

`fileSize` must be the real number of bytes in the local file. The example above only demonstrates a 5 MiB file; do not use that size for another file. Response includes `uploadId`, `chunkSize`, and `totalChunks`.

### 2. Send each chunk

For each index from `0` through `totalChunks - 1`, POST to:

`http://localhost:5000/api/assets/chunks/UPLOAD_ID/INDEX`

Use Bearer `CREATOR_TOKEN`; Body → form-data; key `chunk`, type **File**, select the corresponding exact chunk file. For small test files, create a single chunk containing the entire original file and use index `0`. For larger files, split the original into 5 MiB pieces and send each piece using its index.

### 3. Complete the upload

POST `http://localhost:5000/api/assets/chunks/UPLOAD_ID/complete` using Bearer `CREATOR_TOKEN`. Successful completion returns HTTP 201 and a new asset record. Temporary pieces are deleted after assembly.

For convenient end-to-end testing from PowerShell, use the included Node 18+ helper. It reads the file in 5 MiB blocks, sends each block, and calls the completion endpoint:

```powershell
$env:ARTIFY_TOKEN = "PASTE_CREATOR_JWT_HERE"
node .\scripts\upload-chunked.js "C:\Artify\sample.glb" "Chunked Fantasy Model" 500 "3D Model" "Uploaded with real chunks"
```

Replace the file path and token with real values. This helper uses built-in Node APIs and adds no dependency.

## Test preview upload

First create an asset (ordinary or chunked). Then send `POST http://localhost:5000/api/assets/ASSET_ID/preview` with the creator token, Body → form-data, key `preview`, type **File**, select a `.png`, `.jpg`, `.jpeg`, or `.webp` file. Browse `GET /api/assets`; the record exposes `previewUrl`, not a local filesystem path. Preview bytes are returned by `GET /api/assets/ASSET_ID/preview`.

## Quick purchase test

1. Register one creator and one buyer.
2. Upload an asset as the creator; copy the returned `_id`.
3. Use the buyer token and call `POST /api/purchases/ASSET_ID`.
4. Open the returned `downloadUrl` to download the original.
5. After 24 hours, the endpoint responds `410 Link Expired`.
6. Create a commission as the buyer and accept/deliver it as the creator.

**Important:** this is a demo purchase record, not a real payment. Do not represent it as payment-gateway integration. Client-side canvas watermarking will be implemented in the frontend; it is a deterrent, not strong DRM.

## Security notes
- Original assets live in `uploads/originals` and are **not** served using `express.static`. All original downloads must pass through `/api/download/:token`.
- Previews are stored separately in `uploads/previews`. The preview route exposes the preview image, not the original asset. Client-side watermarking cannot prevent someone from retrieving that preview image directly; do not treat it as an original-file protection mechanism.
- Temporary chunks live in `uploads/chunks` and are removed on successful completion or explicit abort. If the server is terminated while uploading, expired temporary files may require manual cleanup from this directory.
- Download tokens are bearer secrets. Anyone possessing an unexpired link can download the associated original.
- Before real payments or production use, add payment-provider verification, stronger content sniffing, rate limiting, malware scanning, transactional handling, and automated temporary-file cleanup.

## Later: local MongoDB to Atlas
Local development remains on `MONGO_URI=mongodb://localhost:27017/artify`. When you choose to migrate:

1. Install MongoDB Database Tools (`mongodump` and `mongorestore`).
2. Back up the local database:
   ```powershell
   mongodump --uri="mongodb://localhost:27017/artify" --out="./artify-backup"
   ```
3. Create an Atlas cluster and database user, configure Network Access, and copy the Atlas connection string privately.
4. Restore the backup (replace `YOUR_ATLAS_URI` with the private URI):
   ```powershell
   mongorestore --uri="YOUR_ATLAS_URI" --nsInclude="artify.*" .\artify-backup\artify
   ```
5. Update the deployed application's `MONGO_URI`; never commit `.env` or publish the URI.
6. MongoDB stores metadata, not these local files. Copy `uploads/originals` and `uploads/previews` to the chosen deployment storage and update file paths or implement a storage adapter. Temporary `uploads/chunks` should not be migrated.

Never migrate only the database and forget the files; existing asset records would otherwise point to missing originals/previews.
