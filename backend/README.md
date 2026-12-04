# Seraph Wisp Backend

This folder contains the **Wisp WebSocket backend** for the Scramjet proxy on Seraph.

> ⚠️ **This folder is for the backend host (Render, Fly.io, VPS, etc.), NOT for GitHub Pages.** GitHub Pages cannot run Node.js servers.

## Quick Deploy

### Render (Recommended)

1. Create a new **Web Service** on [Render](https://dashboard.render.com/)
2. Connect this repository (or push the `backend/` folder to a separate repo)
3. Settings:
   - **Build Command**: `npm ci`
   - **Start Command**: `npm start`
   - **Environment**: Node
4. Add environment variable:
   - `PORT` = `8080` (Render sets this automatically)
5. Deploy
6. Copy the service URL (e.g., `https://seraph-wisp.onrender.com`)
7. Update `WISP_URL` in `/DNS---DefNotSeraph/apps/proxy/index.js`:
   ```js
   const WISP_URL = "wss://seraph-wisp.onrender.com/wisp/";
   ```
8. Push to GitHub Pages and hard-refresh

### Fly.io

```bash
cd backend
fly launch --name seraph-wisp --region iad --no-deploy
# Edit fly.toml if needed
fly deploy
```

Then update `WISP_URL` to `wss://seraph-wisp.fly.dev/wisp/`

### VPS (Docker)

```dockerfile
# Dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY server.js ./
EXPOSE 8080
CMD ["node", "server.js"]
```

```bash
docker build -t seraph-wisp .
docker run -d -p 8080:8080 --restart unless-stopped seraph-wisp
```

Then put behind nginx with SSL and update `WISP_URL`.

## Configuration

- **Allowed Origin**: Hardcoded to `https://sawyerfox89-code.github.io` in `server.js`
- **DNS Servers**: Cloudflare (1.1.1.3, 1.0.0.3) with malware blocking
- **Blocked Hosts**: localhost, private IPs, example.com
- **UDP**: Disabled

## Updating the Frontend

After deploying the backend:

1. Edit `/DNS---DefNotSeraph/apps/proxy/index.js`
2. Change line 1:
   ```js
   const WISP_URL = "wss://YOUR-BACKEND/wisp/";
   ```
   to your actual backend URL, e.g.:
   ```js
   const WISP_URL = "wss://seraph-wisp.onrender.com/wisp/";
   ```
3. Commit and push to GitHub
4. Wait for Pages deploy
5. **Hard-refresh** (Ctrl+Shift+R) and **unregister old service workers** (DevTools → Application → Service Workers → Unregister)

## Troubleshooting

| Issue | Fix |
|-------|-----|
| "Service workers cannot be registered without https" | GitHub Pages is HTTPS by default. For local testing, use `localhost` or `127.0.0.1` |
| "Failed to register service worker" | Check console for scope errors. SW must be served from same origin. |
| "WebSocket connection failed" | Verify backend is running, `WISP_URL` is correct (wss://), and origin is allowed |
| Pages loads but proxy doesn't work | Open DevTools → Console → check for errors. Common: COOP/COEP headers missing on backend |
| CAPTCHAs don't work | Datacenter IPs (Render, Fly.io) often trigger CAPTCHAs. Use residential proxy or WireGuard |

## Local Development

```bash
cd backend
npm install
npm run dev
```

Then for local frontend testing, serve the repo root:
```bash
npx serve .
# Open http://localhost:3000/DNS---DefNotSeraph/apps/proxy/
```

Update `WISP_URL` in `index.js` to `ws://localhost:8080/wisp/` for local testing.

## License

AGPL-3.0-only (inherits from @mercuryworkshop/wisp-js)