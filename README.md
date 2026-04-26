# QRCodeTools Web App

QRCodeTools is a bilingual QR utility web app that supports generation, decoding, download/share, persistent theme and language preferences, and Render-ready deployment.

## Implemented Features

- QR generation from text, URL, email, phone, and Wi-Fi payloads.
- Live QR preview with configurable size and error correction.
- Download generated QR as PNG and SVG.
- Copy QR image to clipboard (when browser supports it).
- Share generated QR via Web Share API (when available).
- QR decoding from uploaded image files (`png`, `jpg`, `jpeg`, `webp`, max 5MB).
- QR decoding from camera stream with permission/error handling.
- Local history for generated/decoded items, auto-pruned after 48 hours.
- Theme support (`light`/`dark`) with persistence (`qrcode_tools_theme`).
- Language support (`en`/`vi`) with persistence (`qrcode_tools_lang`).
- Region-aware default language logic (`VN` -> `vi`, otherwise `en`).
- Express API endpoints for deployment health and region lookup.

## Tech Stack

- Frontend: React + TypeScript + Vite
- Backend: Node.js + Express + TypeScript
- QR generation: `qrcode`
- QR decoding: `jsqr`
- Routing: `react-router-dom` (`HashRouter` for static-host compatibility)
- Testing: Vitest

## Project Structure

```text
src/
	components/
	features/
		generator/
		decoder/
		history/
		settings/
	i18n/
	services/
	styles/
	theme/
server/
	routes/
docs/
render.yaml
```

## Run Locally

Prerequisites:
- Node.js 20+
- npm 10+

Install:

```bash
npm install
```

Development (frontend + backend):

```bash
npm run dev
```

Client default URL: `http://localhost:5173`
Server default URL: `http://localhost:8787`

Production build:

```bash
npm run build
```

Run built app (Render-compatible):

```bash
npm run start
```

## Scripts

- `npm run dev` - run frontend and backend in parallel.
- `npm run test` - run unit tests.
- `npm run build` - build frontend (`dist`) and backend (`server-dist`).
- `npm run start` - start Express server serving API and static frontend.

## API Endpoints

- `GET /api/health`
	- Response: `{ "status": "ok", ... }`
- `GET /api/region`
	- Response example: `{ "countryCode": "VN", "source": "proxy-header" }`

## Environment Variables

See `.env.example` for defaults.

Frontend:
- `VITE_API_BASE_URL`
- `VITE_ENABLE_REGION_LOOKUP`
- `VITE_REGION_LOOKUP_TIMEOUT_MS`
- `VITE_DEFAULT_LANGUAGE`
- `VITE_BASE_PATH`

Backend:
- `NODE_ENV`
- `PORT` (auto-provided on Render)
- `DEFAULT_LANGUAGE`
- `ENABLE_REGION_LOOKUP`
- `REGION_LOOKUP_TIMEOUT_MS`
- `CORS_ORIGIN`
- `LOG_LEVEL`

## Deploy on Render

This repo includes `render.yaml` configured for a single Node web service:

- Build command: `npm ci && npm run build`
- Start command: `npm run start`
- Health check path: `/api/health`

Quick steps:
1. Create a new Render Web Service from this repository.
2. Use the `main` branch.
3. Confirm Render reads `render.yaml`.
4. Set/verify environment variables in Render dashboard.
5. Deploy and verify app root + `/api/health`.
