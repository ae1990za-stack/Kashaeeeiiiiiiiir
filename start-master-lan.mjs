// خادم المزامنة المحلي المستقل بدون إنترنت (Multi-POS Local Wi-Fi / Hotspot Master Hub)
// التشغيل: node start-master-lan.mjs
import http from 'node:http';
import dgram from 'node:dgram';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = 3000;
const UDP_PORT = 41234;
const STATE_FILE = path.join(process.cwd(), '.mizan-lan-master.json');

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch {}
  return { configured: false, syncPassword: '', masterName: 'الجهاز الرئيسي', revision: 0, updatedAt: null, snapshot: null, authorizedCopies: [], connectedClients: {} };
}

let state = loadState();
const saveState = () => fs.writeFileSync(STATE_FILE, JSON.stringify(state), 'utf8');

const udp = dgram.createSocket({ type: 'udp4', reuseAddr: true });
udp.bind(UDP_PORT, () => { try { udp.setBroadcast(true); } catch {} });
setInterval(() => {
  if (!state.configured) return;
  try {
    const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
    const msg = Buffer.from(JSON.stringify({ type: 'MIZAN_POS_MASTER_ANNOUNCE', masterName: state.masterName, ips, port: PORT, revision: state.revision }), 'utf8');
    udp.send(msg, 0, msg.length, UDP_PORT, '255.255.255.255');
  } catch {}
}, 3000);

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-sync-password, x-terminal-id, x-terminal-name, x-terminal-passcode');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const url = new URL(req.url || '/', 'http://localhost');
  if (url.pathname === '/api/lan-sync/info') {
    const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, ips, port: PORT, configured: state.configured, masterName: state.masterName, revision: state.revision, updatedAt: state.updatedAt, connectedClientsCount: Object.keys(state.connectedClients).length }));
    return;
  }

  let rawBody = '';
  req.on('data', (chunk) => { rawBody += chunk; });
  req.on('end', () => {
    const json = rawBody ? JSON.parse(rawBody) : {};
    if (url.pathname === '/api/lan-sync/configure' && req.method === 'POST') {
      state.configured = true;
      state.syncPassword = String(json.syncPassword || '');
      state.masterName = String(json.masterName || 'الجهاز الرئيسي');
      if (json.snapshot) { state.snapshot = json.snapshot; state.revision += 1; state.updatedAt = new Date().toISOString(); }
      saveState();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, revision: state.revision }));
      return;
    }
    res.writeHead(404);
    res.end();
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Mizan POS Master LAN Server running on port', PORT);
});
