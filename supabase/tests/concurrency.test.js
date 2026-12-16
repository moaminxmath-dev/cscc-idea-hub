import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({ connectionString: 'postgres://postgres:postgres@localhost:5432/ideahub_test' });

describe('IdeaHub Concurrency Tests (20 iterations each)', () => {
  const adminId = '11111111-1111-1111-1111-111111111111';
  const m1Id = '22222222-2222-2222-2222-222222222222';
  const m2Id = '33333333-3333-3333-3333-333333333333';
  const catId = '44444444-4444-4444-4444-444444444444';

  beforeAll(async () => {
    const client = await pool.connect();
    try {
      await client.query(
        `INSERT INTO auth.users (id, email, email_confirmed_at)
         VALUES ($1, 'a_conc@ex.com', NOW()), ($2, 'm1_conc@ex.com', NOW()), ($3, 'm2_conc@ex.com', NOW())
         ON CONFLICT (id) DO UPDATE SET email_confirmed_at = NOW();`,
        [adminId, m1Id, m2Id]
      );
      await client.query(
        `INSERT INTO profiles (id, username, display_name, role, account_status)
         VALUES ($1, 'admin_conc', 'Admin Conc', 'admin', 'active'),
                ($2, 'm1_conc', 'M1 Conc', 'member', 'active'),
                ($3, 'm2_conc', 'M2 Conc', 'member', 'active')
         ON CONFLICT (id) DO NOTHING;`,
        [adminId, m1Id, m2Id]
      );
      await client.query(
        `INSERT INTO categories (id, name, sort_order, is_active)
         VALUES ($1, 'Concurrency Cat', 99, TRUE)
         ON CONFLICT (id) DO NOTHING;`,
        [catId]
      );
    } finally {
      client.release();
    }
  }, 15000);

  afterAll(async () => {
    const client = await pool.connect();
    try {
      await client.query(`DELETE FROM votes WHERE user_id IN ($1, $2);`, [m1Id, m2Id]);
      await client.query(`DELETE FROM ideas WHERE author_id IN ($1, $2);`, [m1Id, m2Id]);
      await client.query(`DELETE FROM invitations WHERE created_by = $1;`, [adminId]);
      await client.query(`DELETE FROM profiles WHERE id IN ($1, $2, $3);`, [adminId, m1Id, m2Id]);
      await client.query(`DELETE FROM categories WHERE id = $1;`, [catId]);
      await client.query(`DELETE FROM auth.users WHERE id IN ($1, $2, $3);`, [adminId, m1Id, m2Id]);
    } finally {
      client.release();
    }
    await pool.end();
  });

  it('1. Double invitation redemption (20 iterations)', async () => {
    for (let i = 0; i < 20; i++) {
      const tokenHash = 'h_' + i + '_' + Math.random();
      const setup = await pool.connect();
      try {
        await setup.query(`DELETE FROM profiles WHERE id IN ($1, $2);`, [m1Id, m2Id]);
        await setup.query(
          `INSERT INTO invitations (token_hash, created_by, expires_at) VALUES ($1, $2, NOW() + INTERVAL '1 day');`,
          [tokenHash, adminId]
        );
      } finally {
        setup.release();
      }

      const c1 = await pool.connect();
      const c2 = await pool.connect();
      try {
        await c1.query('BEGIN');
        await c1.query('SET LOCAL ROLE authenticated');
        await c1.query(`SELECT set_config('request.jwt.claims.sub', $1, true);`, [m1Id]);

        await c2.query('BEGIN');
        await c2.query('SET LOCAL ROLE authenticated');
        await c2.query(`SELECT set_config('request.jwt.claims.sub', $1, true);`, [m2Id]);

        const p1 = c1
          .query(`SELECT redeem_invitation($1, $2, $3::varchar, $4::varchar);`, [
            tokenHash,
            m1Id,
            'u1_' + i,
            'User 1',
          ])
          .then(async (r) => { await c1.query('COMMIT'); return r; })
          .catch(async (e) => { await c1.query('ROLLBACK'); throw e; });

        const p2 = c2
          .query(`SELECT redeem_invitation($1, $2, $3::varchar, $4::varchar);`, [
            tokenHash,
            m2Id,
            'u2_' + i,
            'User 2',
          ])
          .then(async (r) => { await c2.query('COMMIT'); return r; })
          .catch(async (e) => { await c2.query('ROLLBACK'); throw e; });

        const res = await Promise.all([p1, p2]);
        const successes = res.filter((r) => r.rows[0].redeem_invitation.success === true);
        const failures = res.filter((r) => r.rows[0].redeem_invitation.success === false);

        expect(successes.length).toBe(1);
        expect(failures.length).toBe(1);

        const check = await pool.connect();
        try {
          const profRes = await check.query(`SELECT count(*) FROM profiles WHERE id IN ($1, $2);`, [m1Id, m2Id]);
          expect(parseInt(profRes.rows[0].count, 10)).toBe(1);
        } finally {
          check.release();
        }
      } finally {
        c1.release();
        c2.release();
      }
    }

    const restore = await pool.connect();
    try {
      await restore.query(
        `INSERT INTO profiles (id, username, display_name, role, account_status)
         VALUES ($1, 'm1_conc', 'M1 Conc', 'member', 'active'),
                ($2, 'm2_conc', 'M2 Conc', 'member', 'active')
         ON CONFLICT (id) DO NOTHING;`,
        [m1Id, m2Id]
      );
    } finally {
      restore.release();
    }
  }, 30000);

  it('2. Double edit of approved idea (20 iterations)', async () => {
    for (let i = 0; i < 20; i++) {
      let ideaId;
      const setup = await pool.connect();
      try {
        const res = await setup.query(
          `INSERT INTO ideas (author_id, category_id, title, description, status)
           VALUES ($1, $2, $3, 'Original description over twenty characters long.', 'approved') RETURNING id;`,
          [m1Id, catId, 'Orig Idea ' + i]
        );
        ideaId = res.rows[0].id;
      } finally {
        setup.release();
      }

      const c1 = await pool.connect();
      const c2 = await pool.connect();
      try {
        await c1.query('BEGIN');
        await c1.query('SET LOCAL ROLE authenticated');
        await c1.query(`SELECT set_config('request.jwt.claims.sub', $1, true);`, [m1Id]);

        await c2.query('BEGIN');
        await c2.query('SET LOCAL ROLE authenticated');
        await c2.query(`SELECT set_config('request.jwt.claims.sub', $1, true);`, [m1Id]);

        const p1 = c1
          .query(`SELECT archive_and_replace_idea($1, $2::varchar, $3::text, $4);`, [
            ideaId, 'Edit 1 ' + i, 'Updated description 1 over twenty characters long.', catId,
          ])
          .then(async (r) => { await c1.query('COMMIT'); return r; })
          .catch(async (e) => { await c1.query('ROLLBACK'); throw e; });

        const p2 = c2
          .query(`SELECT archive_and_replace_idea($1, $2::varchar, $3::text, $4);`, [
            ideaId, 'Edit 2 ' + i, 'Updated description 2 over twenty characters long.', catId,
          ])
          .then(async (r) => { await c2.query('COMMIT'); return r; })
          .catch(async (e) => { await c2.query('ROLLBACK'); throw e; });

        const results = await Promise.allSettled([p1, p2]);
        expect(results.filter((r) => r.status === 'fulfilled').length).toBe(1);
        expect(results.filter((r) => r.status === 'rejected').length).toBe(1);

        const check = await pool.connect();
        try {
          const oldRes = await check.query(`SELECT status FROM ideas WHERE id = $1;`, [ideaId]);
          expect(oldRes.rows[0].status).toBe('archived');
          const newRes = await check.query(
            `SELECT count(*) FROM ideas WHERE previous_idea_id = $1 AND status = 'pending';`,
            [ideaId]
          );
          expect(parseInt(newRes.rows[0].count, 10)).toBe(1);
        } finally {
          check.release();
        }
      } finally {
        c1.release();
        c2.release();
        const cleanup = await pool.connect();
        try {
          await cleanup.query(`DELETE FROM ideas WHERE previous_idea_id = $1 OR id = $1;`, [ideaId]);
        } finally {
          cleanup.release();
        }
      }
    }
  }, 30000);

  it('3. Double vote upsert (20 iterations)', async () => {
    let ideaId;
    const setup = await pool.connect();
    try {
      const res = await setup.query(
        `INSERT INTO ideas (author_id, category_id, title, description, status)
         VALUES ($1, $2, $3, 'Description over twenty characters long for voting.', 'approved') RETURNING id;`,
        [m1Id, catId, 'Vote Idea Conc']
      );
      ideaId = res.rows[0].id;
    } finally {
      setup.release();
    }

    try {
      for (let i = 0; i < 20; i++) {
        const c1 = await pool.connect();
        const c2 = await pool.connect();
        try {
          await c1.query('BEGIN');
          await c1.query('SET LOCAL ROLE authenticated');
          await c1.query(`SELECT set_config('request.jwt.claims.sub', $1, true);`, [m2Id]);

          await c2.query('BEGIN');
          await c2.query('SET LOCAL ROLE authenticated');
          await c2.query(`SELECT set_config('request.jwt.claims.sub', $1, true);`, [m2Id]);

          const p1 = c1
            .query(
              `INSERT INTO votes (user_id, idea_id, vote_value) VALUES ($1, $2, 1)
               ON CONFLICT (user_id, idea_id) DO UPDATE SET vote_value = EXCLUDED.vote_value;`,
              [m2Id, ideaId]
            )
            .then(async (r) => { await c1.query('COMMIT'); return r; })
            .catch(async (e) => { await c1.query('ROLLBACK'); throw e; });

          const p2 = c2
            .query(
              `INSERT INTO votes (user_id, idea_id, vote_value) VALUES ($1, $2, 1)
               ON CONFLICT (user_id, idea_id) DO UPDATE SET vote_value = EXCLUDED.vote_value;`,
              [m2Id, ideaId]
            )
            .then(async (r) => { await c2.query('COMMIT'); return r; })
            .catch(async (e) => { await c2.query('ROLLBACK'); throw e; });

          await Promise.all([p1, p2]);

          const check = await pool.connect();
          try {
            const vRes = await check.query(`SELECT count(*) FROM votes WHERE user_id = $1 AND idea_id = $2;`, [m2Id, ideaId]);
            expect(parseInt(vRes.rows[0].count, 10)).toBe(1);
          } finally {
            check.release();
          }
        } finally {
          c1.release();
          c2.release();
        }
      }
    } finally {
      const cleanup = await pool.connect();
      try {
        await cleanup.query(`DELETE FROM votes WHERE idea_id = $1;`, [ideaId]);
        await cleanup.query(`DELETE FROM ideas WHERE id = $1;`, [ideaId]);
      } finally {
        cleanup.release();
      }
    }
  }, 30000);
});
