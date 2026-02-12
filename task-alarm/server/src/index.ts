import cors from 'cors';
import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import { ensureSchema, getState, putState } from './db.js';

const PORT = Number(process.env.PORT || 3000);

function parseAllowedOrigins(): string[] | true {
  const raw = (process.env.CORS_ORIGIN || '').trim();
  if (!raw) return true;
  return raw
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

type WsClient = {
  socket: import('ws').WebSocket;
  spaceId: string;
  clientId: string;
};

const clientsBySpace = new Map<string, Set<WsClient>>();

function broadcast(spaceId: string, payload: unknown, exceptClientId?: string) {
  const set = clientsBySpace.get(spaceId);
  if (!set) return;
  const data = JSON.stringify(payload);
  for (const c of set) {
    if (exceptClientId && c.clientId === exceptClientId) continue;
    if (c.socket.readyState === c.socket.OPEN) {
      c.socket.send(data);
    }
  }
}

async function main() {
  await ensureSchema();

  const app = express();
  app.use(cors({ origin: parseAllowedOrigins() }));
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/healthz', async (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/state/:spaceId', async (req, res) => {
    const spaceId = String(req.params.spaceId || '').trim() || 'public';
    const state = await getState(spaceId);
    res.json(state);
  });

  app.put('/api/state/:spaceId', async (req, res) => {
    const spaceId = String(req.params.spaceId || '').trim() || 'public';
    const baseVersion = Number(req.body?.baseVersion);
    const data = req.body?.data as unknown;
    const clientId = String(req.body?.clientId || '');

    if (!Number.isFinite(baseVersion) || baseVersion < 0) {
      res.status(400).json({ error: 'INVALID_BASE_VERSION' });
      return;
    }

    try {
      const next = await putState({ spaceId, baseVersion, data });

      broadcast(
        spaceId,
        { type: 'state', spaceId, version: next.version, data: next.data, updatedAt: next.updatedAt, clientId },
        clientId || undefined,
      );

      res.json(next);
    } catch (e: any) {
      if (e?.code === 'VERSION_CONFLICT') {
        res.status(409).json({ error: 'VERSION_CONFLICT', latest: e.latest });
        return;
      }
      // eslint-disable-next-line no-console
      console.error('PUT /api/state error', e);
      res.status(500).json({ error: 'SERVER_ERROR' });
    }
  });

  const server = http.createServer(app);

  const wss = new WebSocketServer({ server, path: '/ws' });
  wss.on('connection', (socket, req) => {
    const url = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
    const spaceId = (url.searchParams.get('spaceId') || 'public').trim() || 'public';
    const clientId = (url.searchParams.get('clientId') || '').trim();

    const client: WsClient = { socket, spaceId, clientId };
    const set = clientsBySpace.get(spaceId) ?? new Set<WsClient>();
    set.add(client);
    clientsBySpace.set(spaceId, set);

    socket.on('close', () => {
      const s = clientsBySpace.get(spaceId);
      if (!s) return;
      for (const item of s) {
        if (item.socket === socket) {
          s.delete(item);
          break;
        }
      }
      if (s.size === 0) clientsBySpace.delete(spaceId);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    // eslint-disable-next-line no-console
    console.log(`[ruilian-api] listening on :${PORT}`);
  });
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
