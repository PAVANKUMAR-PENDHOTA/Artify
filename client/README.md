# Artify Frontend (Phase 2)

React + Vite frontend for the Artify creator digital-rights and commission portal.

## What is included

- React Router pages for home, marketplace, creator discovery, login, and registration.
- JWT authentication wired to the existing Artify API. Role-based routing for `CREATOR` and `BUYER`.
- Marketplace search and category filters, with preview images rendered through an HTML5 canvas watermark utility (`src/utils/watermark.js`).
- Creator dashboard: chunked uploads using the backend's 5 MiB chunk protocol, optional separate preview upload, asset listing/deletion, creator earnings, and commission status updates.
- Buyer dashboard: demo purchase history, live link-expiry countdown, original download link, and commission tracking.
- Responsive layout styled with Tailwind CSS configuration plus custom CSS.

## Prerequisites

- Node.js 18 or newer
- Artify backend running on `http://localhost:5000`
- Local MongoDB running at `mongodb://localhost:27017/artify`

## Run the frontend

1. Put this `client` folder inside your existing `artify` project, next to `server`.
2. Open a terminal in `artify/client`.
3. Install packages and start Vite:

   ```bash
   npm install
   copy .env.example .env
   npm run dev
   ```

   On macOS/Linux, use `cp .env.example .env` instead of `copy`.

4. Open `http://localhost:5173`.
5. Keep the backend running in another terminal. The backend's `.env` should contain:

   ```env
   CLIENT_URL=http://localhost:5173
   MONGO_URI=mongodb://localhost:27017/artify
   ```

6. Register one `CREATOR` account and one `BUYER` account to test the full flow.

## API configuration

The client defaults to `http://localhost:5000/api`. To use a different API origin, set `VITE_API_URL` in `client/.env`, for example:

```env
VITE_API_URL=http://localhost:5000/api
```

Restart Vite after changing `.env` values.

## Suggested end-to-end test

1. Register or log in as a creator.
2. Open Creator Dashboard → Upload asset. Choose a supported original file (`.glb`, `.fbx`, `.png`, `.jpg`, `.jpeg`, `.psd`) up to 100 MB. Choose a separate PNG/JPG/WEBP preview image (max 10 MB) for the marketplace card.
3. Confirm the asset appears in Marketplace. Its uploaded preview is drawn onto a canvas with a diagonal `Artify Preview` watermark. The source shown in the marketplace is the separate preview endpoint, not the original download file.
4. Log out and register/log in as a buyer.
5. Purchase the asset. This is a demo purchase record; it does not collect payment.
6. Open Buyer Dashboard → My purchases → Download original. The backend enforces the 24-hour download-token expiry.
7. In Creators, send a commission request as the buyer. Log in as the assigned creator to accept, then mark the commission delivered.

## Important project limitations

- A client-side watermark is a deterrent, not DRM; a user can still take a screenshot. Never publish original files as static assets.
- The current purchase route records a demo purchase only. Add a real payment provider and verified payment webhook before production use.
- Expired download tokens cannot currently be renewed by the UI; that needs a dedicated backend token-reissue endpoint with ownership checks.
- The creator share is shown as 85%, matching the current backend purchase calculation. The `royaltyPercent` value is metadata in the current model and does not override that calculation.
- JWTs are stored in localStorage for this educational demo. Production applications should consider HttpOnly secure cookies and additional CSRF protections.
