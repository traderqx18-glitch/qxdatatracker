/**
 * BINARY KING — PocketOption WebSocket Proxy Server
 * Vercel/Railway/Render compatible
 */

const http = require('http');
const WebSocket = require('ws');

const PORT = process.env.PORT || 3001;
const PO_WS_URL = 'wss://api.po.market/socket.io/?EIO=4&transport=websocket';

// ─── HTTP server ─────────────────────────────────────────────────────────────
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      time: new Date().toISOString(),
      clients: wss.clients.size
    }));
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(`<html><body style="background:#0a0e1a;color:#00ff88;font-family:monospace;padding:40px">
    <h2>BINARY KING Proxy</h2>
    <p>Status: <strong>RUNNING</strong></p>
    <p>WebSocket: wss://${req.headers.host}</p>
    <p>Clients connected: ${wss.clients.size}</p>
    <p>Time: ${new Date().toISOString()}</p>
  </body></html>`);
});

// ─── WebSocket server ─────────────────────────────────────────────────────────
const wss = new WebSocket.Server({ server });

wss.on('connection', (clientWs, req) => {
  console.log(`[${new Date().toISOString()}] Client connected from ${req.socket.remoteAddress}`);

  let poWs = null;
  let connected = false;

  function connectToPO(ssid) {
    console.log(`[PO] Connecting to PocketOption...`);
    poWs = new WebSocket(PO_WS_URL, {
      headers: {
        'Origin': 'https://pocketoption.com',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }
    });

    poWs.on('open', () => {
      console.log('[PO] Connected. Sending handshake...');
      poWs.send('40');
      setTimeout(() => {
        if (ssid) {
          console.log('[PO] Sending SSID auth...');
          poWs.send(ssid);
        }
      }, 1000);
      connected = true;
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ type: 'proxy_status', status: 'po_connected' }));
      }
    });

    poWs.on('message', (data) => {
      const msg = data.toString();
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ type: 'po_message', data: msg }));
      }
      if (msg.includes('balance')) console.log('[PO] Balance received');
      if (msg.includes('successauth')) console.log('[PO] Auth success');
      if (msg.includes('asset')) console.log('[PO] Assets received');
    });

    poWs.on('close', (code, reason) => {
      console.log(`[PO] Disconnected: ${code} ${reason}`);
      connected = false;
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({
          type: 'proxy_status',
          status: 'po_disconnected',
          code,
          reason: reason.toString()
        }));
      }
    });

    poWs.on('error', (err) => {
      console.error('[PO] Error:', err.message);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ type: 'proxy_status', status: 'po_error', message: err.message }));
      }
    });

    // Keepalive ping every 20s
    const keepAlive = setInterval(() => {
      if (poWs && poWs.readyState === WebSocket.OPEN) {
        poWs.send('2');
      } else {
        clearInterval(keepAlive);
      }
    }, 20000);
  }

  clientWs.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());

      if (msg.type === 'connect') {
        connectToPO(msg.ssid);
      } else if (msg.type === 'send') {
        if (poWs && poWs.readyState === WebSocket.OPEN) {
          poWs.send(msg.data);
        }
      } else if (msg.type === 'subscribe_asset') {
        if (poWs && poWs.readyState === WebSocket.OPEN) {
          const payload = `42["subscribeSymbol",{"asset":"${msg.asset}","period":${msg.period || 300}}]`;
          poWs.send(payload);
        }
      } else if (msg.type === 'get_candles') {
        if (poWs && poWs.readyState === WebSocket.OPEN) {
          const payload = `42["loadHistoryPeriod",{"asset":"${msg.asset}","period":${msg.period || 300},"time":${Math.floor(Date.now() / 1000)},"index":0,"count":${msg.count || 100}}]`;
          poWs.send(payload);
        }
      }
    } catch (e) {
      // Not JSON — forward raw
      if (poWs && poWs.readyState === WebSocket.OPEN) {
        poWs.send(data.toString());
      }
    }
  });

  clientWs.on('close', () => {
    console.log('[Client] Browser disconnected. Closing PO connection.');
    if (poWs) { try { poWs.close(); } catch (e) {} }
  });

  clientWs.on('error', (err) => {
    console.error('[Client] Error:', err.message);
  });
});

server.listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════╗`);
  console.log(`║   BINARY KING PROXY — PORT ${PORT}      ║`);
  console.log(`╚══════════════════════════════════════╝`);
  console.log(`\n✓ HTTP:      http://localhost:${PORT}/health`);
  console.log(`✓ WebSocket: ws://localhost:${PORT}`);
  console.log(`\nWaiting for connections...\n`);
});

module.exports = server;
