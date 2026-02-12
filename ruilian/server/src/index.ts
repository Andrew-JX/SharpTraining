import cors from 'cors';
import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import {
  canWrite,
  createSpace,
  createUser,
  ensureSchema,
  getMemberRole,
  getSpaceById,
  getState,
  getUserByEmail,
  getUserById,
  joinSpaceByInviteCode,
  listMembers,
  listSpacesForUser,
  putState,
  type SpaceRole,
  type UserRow,
} from './db.js';
import { getBearerToken, hashPassword, signUserToken, verifyPassword, verifyUserToken } from './auth.js';

const PORT = Number(process.env.PORT || 3000);

function parseAllowedOrigins(): string[] | true {
  const raw = (process.env.CORS_ORIGIN || '').trim();
  if (!raw) return true;
  return raw
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

type AuthedRequest = express.Request & { user?: UserRow };

async function attachUser(req: AuthedRequest): Promise<void> {
  const token = getBearerToken(req);
  if (!token) return;
  try {
    const payload = verifyUserToken(token);
    if (!payload.sub) return;
    const u = await getUserById(payload.sub);
    if (u) req.user = u;
  } catch {
    // ignore
  }
}

function requireAuth(req: AuthedRequest, res: express.Response, next: express.NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'UNAUTHORIZED' });
    return;
  }
  next();
}

async function requireSpaceRole(req: AuthedRequest, res: express.Response, spaceId: string, roles: SpaceRole[]) {
  const role = await getMemberRole(spaceId, req.user!.id);
  if (!role || !roles.includes(role)) {
    res.status(403).json({ error: 'FORBIDDEN' });
    return null;
  }
  return role;
}

type WsClient = {
  socket: import('ws').WebSocket;
  spaceId: string;
  clientId: string;
  userId?: string;
};

const clientsBySpace = new Map<string, Set<WsClient>>();

function broadcast(spaceId: string, payload: unknown, exceptClientId?: string) {
  const set = clientsBySpace.get(spaceId);
  if (!set) return;
  const data = JSON.stringify(payload);
  for (const c of set) {
    if (exceptClientId && c.clientId === exceptClientId) continue;
    if (c.socket.readyState === c.socket.OPEN) c.socket.send(data);
  }
}

function isLegacyPublicSpace(spaceId: string): boolean {
  return spaceId === 'public';
}

async function main() {
  await ensureSchema();

  const app = express();
  app.use(cors({ origin: parseAllowedOrigins() }));
  app.use(express.json({ limit: '2mb' }));

  // 先尝试解析 token（可选）
  app.use(async (req, _res, next) => {
    await attachUser(req as AuthedRequest);
    next();
  });

  app.get('/api/healthz', async (_req, res) => {
    res.json({ ok: true });
  });

  // -------- Auth --------

  app.post('/api/auth/register', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const nickname = String(req.body?.nickname || '').trim() || '锐练用户';

    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'INVALID_EMAIL' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'WEAK_PASSWORD' });
      return;
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'EMAIL_TAKEN' });
      return;
    }

    const passwordHash = await hashPassword(password);
    const user = await createUser({ email, passwordHash, nickname });
    const token = signUserToken(user.id);

    res.json({ token, user });
  });

  app.post('/api/auth/login', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    const u = await getUserByEmail(email);
    if (!u) {
      res.status(401).json({ error: 'INVALID_CREDENTIALS' });
      return;
    }

    const ok = await verifyPassword(password, u.passwordHash);
    if (!ok) {
      res.status(401).json({ error: 'INVALID_CREDENTIALS' });
      return;
    }

    const user: UserRow = { id: u.id, email: u.email, nickname: u.nickname, createdAt: u.createdAt };
    const token = signUserToken(user.id);
    res.json({ token, user });
  });

  app.get('/api/auth/me', requireAuth, async (req, res) => {
    res.json({ user: (req as AuthedRequest).user });
  });

  // -------- Spaces --------

  app.get('/api/spaces', requireAuth, async (req, res) => {
    const user = (req as AuthedRequest).user!;
    const list = await listSpacesForUser(user.id);
    res.json({
      spaces: list.map(({ space, role }) => ({
        id: space.id,
        name: space.name,
        role,
        ownerId: space.ownerId,
        createdAt: space.createdAt,
        inviteCode: role === 'owner' ? space.inviteCode : undefined,
      })),
    });
  });

  app.post('/api/spaces', requireAuth, async (req, res) => {
    const user = (req as AuthedRequest).user!;
    const name = String(req.body?.name || '').trim();
    const importFromLegacySpaceId = String(req.body?.importFromLegacySpaceId || '').trim();

    if (!name) {
      res.status(400).json({ error: 'INVALID_NAME' });
      return;
    }

    const created = await createSpace({ ownerId: user.id, name, importFromLegacySpaceId: importFromLegacySpaceId || undefined });
    res.json({
      space: {
        id: created.space.id,
        name: created.space.name,
        role: created.role,
        ownerId: created.space.ownerId,
        createdAt: created.space.createdAt,
        inviteCode: created.space.inviteCode,
      },
    });
  });

  app.post('/api/spaces/join', requireAuth, async (req, res) => {
    const user = (req as AuthedRequest).user!;
    const inviteCode = String(req.body?.inviteCode || '').trim();

    const joined = await joinSpaceByInviteCode({ userId: user.id, inviteCode });
    if (!joined) {
      res.status(404).json({ error: 'INVITE_NOT_FOUND' });
      return;
    }

    res.json({
      space: {
        id: joined.space.id,
        name: joined.space.name,
        role: joined.role,
        ownerId: joined.space.ownerId,
        createdAt: joined.space.createdAt,
      },
    });
  });

  app.get('/api/spaces/:spaceId/members', requireAuth, async (req, res) => {
    const spaceId = String(req.params.spaceId || '').trim();
    const userReq = req as AuthedRequest;

    const space = await getSpaceById(spaceId);
    if (!space) {
      res.status(404).json({ error: 'SPACE_NOT_FOUND' });
      return;
    }

    const role = await requireSpaceRole(userReq, res, spaceId, ['owner', 'admin']);
    if (!role) return;

    const members = await listMembers(spaceId);
    res.json({ members });
  });

  // -------- State (Cloud Sync Snapshot) --------

  app.get('/api/state/:spaceId', async (req, res) => {
    const spaceId = String(req.params.spaceId || '').trim() || 'public';

    if (!isLegacyPublicSpace(spaceId)) {
      const userReq = req as AuthedRequest;
      if (!userReq.user) {
        res.status(401).json({ error: 'UNAUTHORIZED' });
        return;
      }
      const space = await getSpaceById(spaceId);
      if (!space) {
        res.status(404).json({ error: 'SPACE_NOT_FOUND' });
        return;
      }
      const role = await getMemberRole(spaceId, userReq.user.id);
      if (!role) {
        res.status(403).json({ error: 'FORBIDDEN' });
        return;
      }
    }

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

    if (!isLegacyPublicSpace(spaceId)) {
      const userReq = req as AuthedRequest;
      if (!userReq.user) {
        res.status(401).json({ error: 'UNAUTHORIZED' });
        return;
      }
      const space = await getSpaceById(spaceId);
      if (!space) {
        res.status(404).json({ error: 'SPACE_NOT_FOUND' });
        return;
      }

      const role = await getMemberRole(spaceId, userReq.user.id);
      if (!role) {
        res.status(403).json({ error: 'FORBIDDEN' });
        return;
      }
      if (!canWrite(role)) {
        res.status(403).json({ error: 'READ_ONLY' });
        return;
      }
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
  wss.on('connection', async (socket, req) => {
    try {
      const url = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
      const spaceId = (url.searchParams.get('spaceId') || 'public').trim() || 'public';
      const clientId = (url.searchParams.get('clientId') || '').trim();
      const token = (url.searchParams.get('token') || '').trim();

      // public 继续保持“无账号演示/作业模式”
      if (!isLegacyPublicSpace(spaceId)) {
        if (!token) {
          socket.close(1008, 'unauthorized');
          return;
        }
        const payload = verifyUserToken(token);
        if (!payload.sub) {
          socket.close(1008, 'unauthorized');
          return;
        }
        const role = await getMemberRole(spaceId, payload.sub);
        if (!role) {
          socket.close(1008, 'forbidden');
          return;
        }

        const client: WsClient = { socket, spaceId, clientId, userId: payload.sub };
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

        return;
      }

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
    } catch {
      socket.close(1011, 'server_error');
    }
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
