═══════════════════════════════════════════
  BINARY KING — PROXY SERVER SETUP GUIDE
═══════════════════════════════════════════

⚠️  IMPORTANT: Vercel does NOT support persistent WebSockets.
    Use Railway (free) or Render (free) instead.

═══════════════════════════════════════════
  OPTION 1 — RAILWAY (Recommended, Free)
═══════════════════════════════════════════

1. Go to https://railway.app and sign up (free)
2. Click "New Project" → "Deploy from GitHub repo"
   OR click "Deploy from local" and upload this folder
3. Railway auto-detects Node.js and runs "node server.js"
4. After deploy, go to Settings → Networking → Generate Domain
5. Your WebSocket URL will be:
   wss://YOUR-APP-NAME.up.railway.app

═══════════════════════════════════════════
  OPTION 2 — RENDER (Free)
═══════════════════════════════════════════

1. Go to https://render.com and sign up
2. New → Web Service → Connect your GitHub repo
3. Settings:
   - Build Command: npm install
   - Start Command: node server.js
4. Your URL: wss://YOUR-APP-NAME.onrender.com

═══════════════════════════════════════════
  OPTION 3 — LOCAL MACHINE
═══════════════════════════════════════════

  npm install
  node server.js

  ✓ HTTP:      http://localhost:3001/health
  ✓ WebSocket: ws://localhost:3001

═══════════════════════════════════════════
  OPTION 4 — VPS (always-on)
═══════════════════════════════════════════

  npm install -g pm2
  pm2 start server.js --name binary-king-proxy
  pm2 save
  pm2 startup

═══════════════════════════════════════════
  AFTER DEPLOY — Update your app:
═══════════════════════════════════════════

  Change PROXY_URL in Binary King app to:
  wss://YOUR-DEPLOYED-URL

  Health check endpoint:
  https://YOUR-DEPLOYED-URL/health

═══════════════════════════════════════════
  TROUBLESHOOTING:
═══════════════════════════════════════════

  "EADDRINUSE" → Change PORT env variable
  Connection failed → Check firewall / service logs
  PO auth failed → Get a fresh SSID from browser

═══════════════════════════════════════════
