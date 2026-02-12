import pg from 'pg';

const { Pool } = pg;

export interface AppStateRow {
  spaceId: string;
  version: number;
  data: unknown;
  updatedAt: string;
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('Missing env DATABASE_URL');
}

export const pool = new Pool({
  connectionString: databaseUrl,
});

export async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_state (
      space_id TEXT PRIMARY KEY,
      version BIGINT NOT NULL DEFAULT 0,
      data JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

export async function getState(spaceId: string): Promise<AppStateRow> {
  await pool.query(
    `INSERT INTO app_state(space_id) VALUES ($1) ON CONFLICT (space_id) DO NOTHING;`,
    [spaceId],
  );
  const r = await pool.query(
    `SELECT space_id, version, data, updated_at FROM app_state WHERE space_id = $1`,
    [spaceId],
  );
  const row = r.rows[0];
  return {
    spaceId: row.space_id as string,
    version: Number(row.version),
    data: row.data as unknown,
    updatedAt: new Date(row.updated_at as string).toISOString(),
  };
}

export async function putState(params: {
  spaceId: string;
  baseVersion: number;
  data: unknown;
}): Promise<AppStateRow> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO app_state(space_id) VALUES ($1) ON CONFLICT (space_id) DO NOTHING;`,
      [params.spaceId],
    );

    const current = await client.query(
      `SELECT version FROM app_state WHERE space_id = $1 FOR UPDATE;`,
      [params.spaceId],
    );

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
