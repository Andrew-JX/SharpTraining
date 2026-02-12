import pg from 'pg';
import { randomBytes } from 'node:crypto';

const { Pool } = pg;

export interface AppStateRow {
  spaceId: string;
  version: number;
  data: unknown;
  updatedAt: string;
}

export type SpaceRole = 'owner' | 'admin' | 'member' | 'viewer';

export type UserRow = {
  id: string;
  email: string;
  nickname: string;
  createdAt: string;
};

export type SpaceRow = {
  id: string;
  name: string;
  ownerId: string;
  inviteCode: string;
  createdAt: string;
};

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('Missing env DATABASE_URL');
}

export const pool = new Pool({
  connectionString: databaseUrl,
});

function toIso(x: any): string {
  return new Date(x as string).toISOString();
}

function mapUser(row: any): UserRow {
  return {
    id: String(row.id),
    email: String(row.email),
    nickname: String(row.nickname || ''),
    createdAt: toIso(row.created_at),
  };
}

function mapSpace(row: any): SpaceRow {
  return {
    id: String(row.id),
    name: String(row.name),
    ownerId: String(row.owner_id),
    inviteCode: String(row.invite_code),
    createdAt: toIso(row.created_at),
  };
}

async function createInviteCode(): Promise<string> {
  // 12~16 位的 base64url，足够用于“作业级”邀请
  return randomBytes(9).toString('base64url');
}

export async function ensureSchema() {
  await pool.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_state (
      space_id TEXT PRIMARY KEY,
      version BIGINT NOT NULL DEFAULT 0,
      data JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      nickname TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS spaces (
      id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      name TEXT NOT NULL,
      owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      invite_code TEXT NOT NULL UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS space_members (
      space_id TEXT NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY(space_id, user_id)
    );
  `);

  await pool.query(`CREATE INDEX IF NOT EXISTS idx_space_members_user_id ON space_members(user_id);`);
}

// -------- 用户 --------

export async function getUserByEmail(email: string): Promise<(UserRow & { passwordHash: string }) | null> {
  const e = email.trim().toLowerCase();
  const r = await pool.query(`SELECT id, email, nickname, created_at, password_hash FROM users WHERE email = $1`, [e]);
  if (!r.rows[0]) return null;
  const row = r.rows[0];
  return {
    ...mapUser(row),
    passwordHash: String(row.password_hash),
  };
}

export async function getUserById(id: string): Promise<UserRow | null> {
  const r = await pool.query(`SELECT id, email, nickname, created_at FROM users WHERE id = $1`, [id]);
  if (!r.rows[0]) return null;
  return mapUser(r.rows[0]);
}

export async function createUser(params: { email: string; passwordHash: string; nickname: string }): Promise<UserRow> {
  const e = params.email.trim().toLowerCase();
  const n = params.nickname.trim();
  const r = await pool.query(
    `INSERT INTO users(email, password_hash, nickname) VALUES ($1, $2, $3) RETURNING id, email, nickname, created_at`,
    [e, params.passwordHash, n],
  );
  return mapUser(r.rows[0]);
}

// -------- 空间/成员 --------

export async function getSpaceById(spaceId: string): Promise<SpaceRow | null> {
  const r = await pool.query(`SELECT id, name, owner_id, invite_code, created_at FROM spaces WHERE id = $1`, [spaceId]);
  if (!r.rows[0]) return null;
  return mapSpace(r.rows[0]);
}

export async function getMemberRole(spaceId: string, userId: string): Promise<SpaceRole | null> {
  const r = await pool.query(`SELECT role FROM space_members WHERE space_id = $1 AND user_id = $2`, [spaceId, userId]);
  const role = r.rows[0]?.role;
  if (!role) return null;
  return String(role) as SpaceRole;
}

export async function listSpacesForUser(userId: string): Promise<Array<{ space: SpaceRow; role: SpaceRole }>> {
  const r = await pool.query(
    `SELECT s.id, s.name, s.owner_id, s.invite_code, s.created_at, m.role
     FROM spaces s
     JOIN space_members m ON m.space_id = s.id
     WHERE m.user_id = $1
     ORDER BY s.created_at DESC`,
    [userId],
  );
  return r.rows.map((row) => ({ space: mapSpace(row), role: String(row.role) as SpaceRole }));
}

export async function createSpace(params: {
  ownerId: string;
  name: string;
  importFromLegacySpaceId?: string;
}): Promise<{ space: SpaceRow; role: SpaceRole }>
{
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 生成唯一 invite_code
    let inviteCode = await createInviteCode();
    for (let i = 0; i < 8; i++) {
      const dup = await client.query(`SELECT 1 FROM spaces WHERE invite_code = $1`, [inviteCode]);
      if (dup.rowCount === 0) break;
      inviteCode = await createInviteCode();
    }

    const r = await client.query(
      `INSERT INTO spaces(name, owner_id, invite_code)
       VALUES ($1, $2, $3)
       RETURNING id, name, owner_id, invite_code, created_at;`,
      [params.name.trim(), params.ownerId, inviteCode],
    );

    const space = mapSpace(r.rows[0]);

    await client.query(
      `INSERT INTO space_members(space_id, user_id, role) VALUES ($1, $2, $3)
       ON CONFLICT (space_id, user_id) DO UPDATE SET role = EXCLUDED.role;`,
      [space.id, params.ownerId, 'owner'],
    );

    // 可选：从旧的“自定义 spaceId（无权限）”导入一次快照
    const legacy = (params.importFromLegacySpaceId || '').trim();
    if (legacy && legacy !== 'public' && legacy !== space.id) {
      const legacyRow = await client.query(
        `SELECT space_id, version, data, updated_at FROM app_state WHERE space_id = $1`,
        [legacy],
      );
      if (legacyRow.rows[0]) {
        const lr = legacyRow.rows[0];
        await client.query(
          `INSERT INTO app_state(space_id, version, data, updated_at)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (space_id) DO NOTHING;`,
          [space.id, Number(lr.version || 0), lr.data, lr.updated_at],
        );
      }
    }

    await client.query('COMMIT');
    return { space, role: 'owner' };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function joinSpaceByInviteCode(params: { userId: string; inviteCode: string }): Promise<{ space: SpaceRow; role: SpaceRole } | null> {
  const code = params.inviteCode.trim();
  if (!code) return null;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const r = await client.query(`SELECT id, name, owner_id, invite_code, created_at FROM spaces WHERE invite_code = $1`, [code]);
    if (!r.rows[0]) {
      await client.query('ROLLBACK');
      return null;
    }
    const space = mapSpace(r.rows[0]);

    // 默认加入为 member
    await client.query(
      `INSERT INTO space_members(space_id, user_id, role) VALUES ($1, $2, $3)
       ON CONFLICT (space_id, user_id) DO NOTHING;`,
      [space.id, params.userId, 'member'],
    );

    await client.query('COMMIT');
    const role = (await getMemberRole(space.id, params.userId)) || 'member';
    return { space, role };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function listMembers(spaceId: string): Promise<Array<{ user: UserRow; role: SpaceRole }>> {
  const r = await pool.query(
    `SELECT u.id, u.email, u.nickname, u.created_at, m.role
     FROM space_members m
     JOIN users u ON u.id = m.user_id
     WHERE m.space_id = $1
     ORDER BY m.created_at ASC`,
    [spaceId],
  );
  return r.rows.map((row) => ({ user: mapUser(row), role: String(row.role) as SpaceRole }));
}

export function canWrite(role: SpaceRole): boolean {
  return role === 'owner' || role === 'admin' || role === 'member';
}

// -------- 状态（快照） --------

export async function getState(spaceId: string): Promise<AppStateRow> {
  await pool.query(`INSERT INTO app_state(space_id) VALUES ($1) ON CONFLICT (space_id) DO NOTHING;`, [spaceId]);
  const r = await pool.query(`SELECT space_id, version, data, updated_at FROM app_state WHERE space_id = $1`, [spaceId]);
  const row = r.rows[0];
  return {
    spaceId: row.space_id as string,
    version: Number(row.version),
    data: row.data as unknown,
    updatedAt: new Date(row.updated_at as string).toISOString(),
  };
}

export async function putState(params: { spaceId: string; baseVersion: number; data: unknown }): Promise<AppStateRow> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(`INSERT INTO app_state(space_id) VALUES ($1) ON CONFLICT (space_id) DO NOTHING;`, [params.spaceId]);

    const current = await client.query(`SELECT version FROM app_state WHERE space_id = $1 FOR UPDATE;`, [params.spaceId]);

    const currentVersion = Number(current.rows[0]?.version ?? 0);
    if (params.baseVersion !== currentVersion) {
      await client.query('ROLLBACK');
      const latest = await getState(params.spaceId);
      const err = new Error('VERSION_CONFLICT');
      (err as any).code = 'VERSION_CONFLICT';
      (err as any).latest = latest;
      throw err;
    }

    const nextVersion = currentVersion + 1;
    const updated = await client.query(
      `UPDATE app_state
       SET version = $2, data = $3, updated_at = now()
       WHERE space_id = $1
       RETURNING space_id, version, data, updated_at;`,
      [params.spaceId, nextVersion, params.data],
    );

    await client.query('COMMIT');

    const row = updated.rows[0];
    return {
      spaceId: row.space_id as string,
      version: Number(row.version),
      data: row.data as unknown,
      updatedAt: new Date(row.updated_at as string).toISOString(),
    };
  } finally {
    client.release();
  }
}
