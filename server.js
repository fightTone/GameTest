const http = require('http');
const fs   = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const MIME = {
    '.html': 'text/html', '.js': 'application/javascript',
    '.css': 'text/css',   '.glb': 'model/gltf-binary',
    '.gltf': 'model/gltf+json', '.png': 'image/png',
    '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
};

const httpServer = http.createServer((req, res) => {
    let filePath = path.join(__dirname, req.url === '/' ? '/game.html' : req.url);
    const ext = path.extname(filePath);
    fs.readFile(filePath, (err, data) => {
        if (err) { res.writeHead(404); res.end('Not found'); return; }
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        res.end(data);
    });
});

const wss = new WebSocketServer({ server: httpServer });

// Fixed world seed — same for all players every server run
const WORLD_SEED = Math.floor(Math.random() * 1000000);

// id -> { ws, state, glb: Buffer|null }
const players = new Map();
let nextId = 1;

wss.on('connection', (ws) => {
    const id = String(nextId++);
    players.set(id, { ws, state: { id, x: 0, z: 0, yaw: 0, anim: 'idle' }, glb: null });

    // Tell the new player their ID + world seed + everyone else's state
    ws.send(JSON.stringify({ type: 'init', id, seed: WORLD_SEED, players: [...players.values()].map(p => p.state) }));

    // Tell everyone else this player joined
    broadcast({ type: 'join', state: players.get(id).state }, id);

    // Send all existing GLBs to the new player
    players.forEach((p, pid) => {
        if (pid !== id && p.glb) {
            // First send a header so the client knows a GLB is coming
            ws.send(JSON.stringify({ type: 'glb_header', id: pid, size: p.glb.length }));
            ws.send(p.glb);   // raw binary follows immediately
        }
    });

    ws.on('message', (raw, isBinary) => {
        const p = players.get(id);
        if (!p) return;

        if (isBinary) {
            // Store this player's GLB and relay to everyone else
            p.glb = raw;
            broadcast({ type: 'glb_header', id, size: raw.length }, id);
            broadcastBinary(raw, id);
            return;
        }

        try {
            const msg = JSON.parse(raw);
            if (msg.type === 'update') {
                Object.assign(p.state, msg.state, { id });
                broadcast({ type: 'update', state: p.state }, id);
            }
        } catch(e) {}
    });

    ws.on('close', () => {
        players.delete(id);
        broadcast({ type: 'leave', id });
    });
});

function broadcast(msg, excludeId) {
    const data = JSON.stringify(msg);
    players.forEach((p, pid) => {
        if (pid !== excludeId && p.ws.readyState === 1) p.ws.send(data);
    });
}

function broadcastBinary(buf, excludeId) {
    players.forEach((p, pid) => {
        if (pid !== excludeId && p.ws.readyState === 1) p.ws.send(buf);
    });
}

const PORT = 3000;
httpServer.listen(PORT, () => console.log(`Vampirism running at http://localhost:${PORT}`));
