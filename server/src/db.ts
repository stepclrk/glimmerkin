import pg from 'pg';

export type Db = pg.Pool;

export function connect(databaseUrl: string): Db {
  return new pg.Pool({ connectionString: databaseUrl, max: 10 });
}

/**
 * Schema changes, in order. Never edit one that has shipped: add another. Each runs once, inside a
 * transaction, and is recorded in schema_migrations.
 */
const MIGRATIONS: Array<{ id: string; sql: string }> = [
  {
    id: '001_accounts',
    sql: `
      CREATE TABLE accounts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        username text NOT NULL,
        password_hash text NOT NULL,
        role text NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'owner')),
        must_change_password boolean NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now(),
        last_seen_at timestamptz
      );
      CREATE UNIQUE INDEX accounts_username_key ON accounts (lower(username));

      CREATE TABLE sessions (
        token_hash text PRIMARY KEY,
        account_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        created_at timestamptz NOT NULL DEFAULT now(),
        expires_at timestamptz NOT NULL
      );
      CREATE INDEX sessions_account_id ON sessions (account_id);

      CREATE TABLE invites (
        code text PRIMARY KEY,
        created_at timestamptz NOT NULL DEFAULT now(),
        used_by uuid REFERENCES accounts (id) ON DELETE SET NULL,
        used_at timestamptz,
        cancelled_at timestamptz
      );

      CREATE TABLE saves (
        account_id uuid PRIMARY KEY REFERENCES accounts (id) ON DELETE CASCADE,
        doc jsonb NOT NULL,
        saved_at bigint NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `,
  },
  {
    // Which copy of the save this is, counted up by the server on every write. A device sends the one its copy
    // grew from, so the server can tell when another device saved in between, whatever the devices' clocks say.
    id: '002_save_rev',
    sql: `ALTER TABLE saves ADD COLUMN rev integer NOT NULL DEFAULT 1;`,
  },
  {
    // Neighbours: each account's code to share, who has asked to be whose neighbour (both ways makes them
    // neighbours), and the gifts they send, at most one a day from one neighbour to another.
    id: '003_neighbours',
    sql: `
      CREATE TABLE neighbour_codes (
        account_id uuid PRIMARY KEY REFERENCES accounts (id) ON DELETE CASCADE,
        code text NOT NULL UNIQUE
      );
      CREATE TABLE neighbours (
        account_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        other_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (account_id, other_id),
        CHECK (account_id <> other_id)
      );
      CREATE INDEX neighbours_other_id ON neighbours (other_id);
      CREATE TABLE gifts (
        id bigserial PRIMARY KEY,
        from_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        to_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        item text NOT NULL,
        day integer NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        opened_at timestamptz
      );
      CREATE UNIQUE INDEX gifts_one_a_day ON gifts (from_id, to_id, day);
      CREATE INDEX gifts_waiting ON gifts (to_id) WHERE opened_at IS NULL;
    `,
  },
  {
    // Saying no thanks to an ask: the asker cannot ask again, until the player who said no asks them.
    id: '004_neighbour_blocks',
    sql: `
      CREATE TABLE neighbour_blocks (
        account_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        other_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (account_id, other_id)
      );
    `,
  },
  {
    // Marks: what neighbours leave each other with no words. A wave, heart, flower or sparkle left on a visit, at most
    // one a day from one neighbour to another, and a thank-you sent by itself when a gift is opened. Each waits until
    // the player it was left for has seen it.
    id: '005_marks',
    sql: `
      CREATE TABLE marks (
        id bigserial PRIMARY KEY,
        from_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        to_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        kind text NOT NULL,
        item text,
        day integer NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        seen_at timestamptz
      );
      CREATE UNIQUE INDEX marks_one_a_day ON marks (from_id, to_id, day) WHERE kind IN ('wave', 'heart', 'flower', 'star');
      CREATE INDEX marks_unseen ON marks (to_id) WHERE seen_at IS NULL;
    `,
  },
  {
    // A neighbour's Glimmerkin entered in someone's Saturday fair: the place it came, told to its owner once a day.
    id: '006_fair_marks',
    sql: `CREATE UNIQUE INDEX marks_fair_one_a_day ON marks (from_id, to_id, day) WHERE kind = 'fair';`,
  },
  {
    // Sleepovers: one little at a time from a player's nest staying a night at a neighbour's. Asked, then staying once
    // the neighbour says yes, until back_at; the row goes when the little is home. How the little looks, the friend it
    // makes there and the neighbour's Glimmerkin are kept for drawing, and nothing else.
    id: '007_sleepovers',
    sql: `
      CREATE TABLE sleepovers (
        id bigserial PRIMARY KEY,
        from_id uuid NOT NULL UNIQUE REFERENCES accounts (id) ON DELETE CASCADE,
        to_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
        little jsonb NOT NULL,
        tz integer NOT NULL DEFAULT 0,
        state text NOT NULL DEFAULT 'asked' CHECK (state IN ('asked', 'staying')),
        asked_at timestamptz NOT NULL DEFAULT now(),
        back_at bigint,
        friend jsonb,
        host_pet jsonb
      );
      CREATE INDEX sleepovers_to_id ON sleepovers (to_id);
    `,
  },
  {
    // Gifts worth sending: a picture travels as the data to draw it. And what each player's requests board asks for
    // today, so a neighbour choosing a gift can see what would help.
    id: '008_gift_data',
    sql: `
      ALTER TABLE gifts ADD COLUMN data jsonb;
      ALTER TABLE neighbour_codes ADD COLUMN wants jsonb, ADD COLUMN wants_day integer;
    `,
  },
  {
    // Neighbour hearts: a visit counts as a day spent together, once a day, already seen so it is never news.
    id: '009_visit_days',
    sql: `
      CREATE UNIQUE INDEX marks_visit_a_day ON marks (from_id, to_id, day) WHERE kind = 'visit';
      CREATE INDEX marks_pair ON marks (from_id, to_id);
      CREATE INDEX gifts_pair ON gifts (from_id, to_id);
    `,
  },
];

/** Bring the database up to date. Safe to run from several processes at once. */
export async function migrate(db: Db): Promise<string[]> {
  const client = await db.connect();
  const ran: string[] = [];
  try {
    await client.query('SELECT pg_advisory_lock(7777)');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (id text PRIMARY KEY, ran_at timestamptz NOT NULL DEFAULT now())');
    const done = new Set((await client.query<{ id: string }>('SELECT id FROM schema_migrations')).rows.map((r) => r.id));
    for (const m of MIGRATIONS) {
      if (done.has(m.id)) continue;
      await client.query('BEGIN');
      try {
        await client.query(m.sql);
        await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [m.id]);
        await client.query('COMMIT');
        ran.push(m.id);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock(7777)').catch(() => undefined);
    client.release();
  }
  return ran;
}

/** Wait for Postgres to accept connections: the stack starts both containers together. */
export async function waitForDb(db: Db, attempts = 30, delayMs = 1000): Promise<void> {
  for (let i = 1; ; i++) {
    try {
      await db.query('SELECT 1');
      return;
    } catch (error) {
      if (i >= attempts) throw error;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}
