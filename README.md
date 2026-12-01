# OSCA INDIA STUDIO

A responsive, flat-folder **365-Day Poster & Readymade Frame Studio** with **Google Drive Auto-Sync**, built with separate HTML, CSS, JSON, JavaScript, and Node.js server files directly in the main project folder.

## Files in Main Folder

- `index.html` — Main studio UI shell
- `theme.css`, `layout.css`, `components.css` — Dark mode theme, responsive layout, and interactive component styles
- `festivals-365.json` — 365-day Hindi festival, daily suvichar, and hashtag database
- `calendar-data.js`, `store.js`, `canvas-engine.js`, `drive-sync.js`, `demo-assets.js`, `app.js` — Studio modules
- `server.js` & `package.json` — Lightweight Node.js HTTP server (`http://localhost:3000`)
- `start.bat` — Windows quick-launch script

## Running Locally

```bash
node server.js
```

Open [http://localhost:3000](http://localhost:3000) in Chrome/Edge or on mobile on the same network.

## Google Drive 5TB Auto-Sync Setup

1. Open [Google Cloud Console](https://console.cloud.google.com/) and enable the **Google Drive API**.
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Add your studio URL under **Authorized JavaScript origins** (e.g., `http://localhost:3000`).
4. Click **Client ID** in the studio header, paste your OAuth Client ID, save it, and click **Connect Google Drive**.
5. Uploaded posters (`POSTER_<Date>_<Month>_<timestamp>.png`), frames (`FRAME_OSCA_POSTER_<ratio>_<timestamp>.png`), and Hindi text files (`HINDI_<Date>_<Month>_<timestamp>.txt`) sync automatically across mobile and laptop devices.
