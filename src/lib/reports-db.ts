import { pool, query } from '@/lib/db';
import {
  DEFAULT_EXECUTIVE_NOTES,
  DEFAULT_STRATEGIES,
  ExecutiveNotesInput,
  ReportSectionKey,
  SavedReport,
  SaveReportPayload,
  StrategyInput,
  StrategyMap,
} from '@/types/reports';

interface ReportRow {
  id: string;
  title: string;
  subtitle: string | null;
  created_at: Date | string;
  updated_at: Date | string;
  created_by: number | null;
  created_by_name: string | null;
  user_id: number | null;
  range_start: Date | string;
  range_end: Date | string;
  stream_month: string | null;
  pacing_start: Date | string | null;
  pacing_end: Date | string | null;
  event_ids: unknown;
  status: string | null;
  content_map?: Record<string, unknown> | null;
}

function formatDateColumn(val: Date | string | null | undefined): string | null {
  if (!val) return null;
  if (typeof val === 'string') {
    return val.slice(0, 10);
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  return null;
}

function formatTimestamp(val: Date | string | null | undefined): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString();
  }
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function normalizeStrategies(
  contentMap: Record<string, unknown> | null | undefined
): StrategyMap {
  const keys: Array<'event_strategy' | 'tiktok_strategy' | 'shopee_strategy'> = [
    'event_strategy',
    'tiktok_strategy',
    'shopee_strategy',
  ];

  const result: StrategyMap = {
    event_strategy: { ...DEFAULT_STRATEGIES.event_strategy },
    tiktok_strategy: { ...DEFAULT_STRATEGIES.tiktok_strategy },
    shopee_strategy: { ...DEFAULT_STRATEGIES.shopee_strategy },
  };

  if (!contentMap || typeof contentMap !== 'object') {
    return result;
  }

  for (const key of keys) {
    const raw = contentMap[key];
    if (raw && typeof raw === 'object') {
      const obj = raw as Partial<StrategyInput>;
      result[key] = {
        sectionKey: key,
        rightStrategy:
          typeof obj.rightStrategy === 'string'
            ? obj.rightStrategy
            : DEFAULT_STRATEGIES[key].rightStrategy,
        challenge:
          typeof obj.challenge === 'string'
            ? obj.challenge
            : DEFAULT_STRATEGIES[key].challenge,
        nextStrategy:
          typeof obj.nextStrategy === 'string'
            ? obj.nextStrategy
            : DEFAULT_STRATEGIES[key].nextStrategy,
      };
    }
  }

  return result;
}

function normalizeExecutiveNotes(
  contentMap: Record<string, unknown> | null | undefined
): ExecutiveNotesInput {
  if (!contentMap || typeof contentMap !== 'object') {
    return { ...DEFAULT_EXECUTIVE_NOTES };
  }

  const raw = contentMap.executive_notes;
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_EXECUTIVE_NOTES };
  }

  const obj = raw as Partial<ExecutiveNotesInput>;
  const lazadaMonthlyGmv: Record<string, number> = {};
  if (obj.lazadaMonthlyGmv && typeof obj.lazadaMonthlyGmv === 'object') {
    for (const [month, val] of Object.entries(obj.lazadaMonthlyGmv)) {
      const num = Number(val);
      if (!Number.isNaN(num)) {
        lazadaMonthlyGmv[month] = num;
      }
    }
  }

  return {
    ...DEFAULT_EXECUTIVE_NOTES,
    ...(typeof obj.coverSubtitle === 'string' ? { coverSubtitle: obj.coverSubtitle } : {}),
    ...(typeof obj.coverDescription === 'string' ? { coverDescription: obj.coverDescription } : {}),
    ...(typeof obj.presentationDate === 'string' ? { presentationDate: obj.presentationDate } : {}),
    ...(typeof obj.consortiumTrajectoryH1 === 'string'
      ? { consortiumTrajectoryH1: obj.consortiumTrajectoryH1 }
      : {}),
    ...(typeof obj.consortiumTrajectoryH2 === 'string'
      ? { consortiumTrajectoryH2: obj.consortiumTrajectoryH2 }
      : {}),
    ...(typeof obj.himObservation === 'string' ? { himObservation: obj.himObservation } : {}),
    ...(typeof obj.pacingNote === 'string' ? { pacingNote: obj.pacingNote } : {}),
    ...(typeof obj.reconciliationNote === 'string'
      ? { reconciliationNote: obj.reconciliationNote }
      : {}),
    lazadaMonthlyGmv,
  };
}

function mapReportRow(row: ReportRow): SavedReport {
  const eventIds = Array.isArray(row.event_ids)
    ? row.event_ids.filter((item): item is string => typeof item === 'string')
    : [];

  const status: 'draft' | 'published' =
    row.status === 'published' ? 'published' : 'draft';

  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle ?? null,
    createdAt: formatTimestamp(row.created_at),
    updatedAt: formatTimestamp(row.updated_at),
    createdBy: row.created_by_name || 'System',
    userId: typeof row.user_id === 'number' ? row.user_id : null,
    rangeStart: formatDateColumn(row.range_start) || '2026-01-01',
    rangeEnd: formatDateColumn(row.range_end) || '2026-10-31',
    streamMonth: row.stream_month ?? null,
    pacingStart: formatDateColumn(row.pacing_start),
    pacingEnd: formatDateColumn(row.pacing_end),
    eventIds,
    status,
    strategies: normalizeStrategies(row.content_map),
    executiveNotes: normalizeExecutiveNotes(row.content_map),
  };
}

/**
 * Ensures `credentials.reports` and `credentials.report_content` exist with all required columns.
 */
export async function ensureReportsTables(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS credentials.reports (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title VARCHAR(255) NOT NULL,
      subtitle VARCHAR(255),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_by INTEGER REFERENCES credentials.users(id) ON DELETE SET NULL,
      created_by_name VARCHAR(255) DEFAULT 'System',
      user_id INTEGER REFERENCES credentials.users(id) ON DELETE SET NULL,
      range_start DATE NOT NULL DEFAULT CURRENT_DATE,
      range_end DATE NOT NULL DEFAULT CURRENT_DATE,
      stream_month VARCHAR(7),
      pacing_start DATE,
      pacing_end DATE,
      event_ids JSONB DEFAULT '[]'::jsonb,
      status VARCHAR(32) NOT NULL DEFAULT 'draft'
    );

    ALTER TABLE credentials.reports ADD COLUMN IF NOT EXISTS subtitle VARCHAR(255);
    ALTER TABLE credentials.reports ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    ALTER TABLE credentials.reports ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES credentials.users(id) ON DELETE SET NULL;
    ALTER TABLE credentials.reports ADD COLUMN IF NOT EXISTS created_by_name VARCHAR(255) DEFAULT 'System';
    ALTER TABLE credentials.reports ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES credentials.users(id) ON DELETE SET NULL;
    ALTER TABLE credentials.reports ADD COLUMN IF NOT EXISTS range_start DATE NOT NULL DEFAULT CURRENT_DATE;
    ALTER TABLE credentials.reports ADD COLUMN IF NOT EXISTS range_end DATE NOT NULL DEFAULT CURRENT_DATE;
    ALTER TABLE credentials.reports ADD COLUMN IF NOT EXISTS stream_month VARCHAR(7);
    ALTER TABLE credentials.reports ADD COLUMN IF NOT EXISTS pacing_start DATE;
    ALTER TABLE credentials.reports ADD COLUMN IF NOT EXISTS pacing_end DATE;
    ALTER TABLE credentials.reports ADD COLUMN IF NOT EXISTS event_ids JSONB DEFAULT '[]'::jsonb;
    ALTER TABLE credentials.reports ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'draft';

    CREATE TABLE IF NOT EXISTS credentials.report_content (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      report_id UUID NOT NULL REFERENCES credentials.reports(id) ON DELETE CASCADE,
      section_key VARCHAR(64) NOT NULL,
      content JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(report_id, section_key)
    );

    CREATE INDEX IF NOT EXISTS idx_report_content_report_id
      ON credentials.report_content(report_id);
  `);
}

/**
 * Lists all saved reports ordered by `updated_at DESC`, including aggregated `report_content`.
 */
export async function listReports(): Promise<SavedReport[]> {
  await ensureReportsTables();

  const res = await query(`
    SELECT
      r.id,
      r.title,
      r.subtitle,
      r.created_at,
      r.updated_at,
      r.created_by,
      COALESCE(r.created_by_name, 'System') AS created_by_name,
      COALESCE(r.user_id, r.created_by) AS user_id,
      r.range_start::text AS range_start,
      r.range_end::text AS range_end,
      r.stream_month,
      r.pacing_start::text AS pacing_start,
      r.pacing_end::text AS pacing_end,
      r.event_ids,
      r.status,
      COALESCE(
        jsonb_object_agg(rc.section_key, rc.content) FILTER (WHERE rc.section_key IS NOT NULL),
        '{}'::jsonb
      ) AS content_map
    FROM credentials.reports r
    LEFT JOIN credentials.report_content rc ON rc.report_id = r.id
    GROUP BY r.id
    ORDER BY r.updated_at DESC, r.created_at DESC
  `);

  return (res.rows as ReportRow[]).map(mapReportRow);
}

/**
 * Retrieves a single saved report by UUID along with all `report_content` sections.
 */
export async function getReportById(id: string): Promise<SavedReport | null> {
  await ensureReportsTables();

  const res = await query(
    `
    SELECT
      r.id,
      r.title,
      r.subtitle,
      r.created_at,
      r.updated_at,
      r.created_by,
      COALESCE(r.created_by_name, 'System') AS created_by_name,
      COALESCE(r.user_id, r.created_by) AS user_id,
      r.range_start::text AS range_start,
      r.range_end::text AS range_end,
      r.stream_month,
      r.pacing_start::text AS pacing_start,
      r.pacing_end::text AS pacing_end,
      r.event_ids,
      r.status,
      COALESCE(
        jsonb_object_agg(rc.section_key, rc.content) FILTER (WHERE rc.section_key IS NOT NULL),
        '{}'::jsonb
      ) AS content_map
    FROM credentials.reports r
    LEFT JOIN credentials.report_content rc ON rc.report_id = r.id
    WHERE r.id = $1
    GROUP BY r.id
    `,
    [id]
  );

  if (res.rows.length === 0) {
    return null;
  }

  return mapReportRow(res.rows[0] as ReportRow);
}

/**
 * Creates a new report in `credentials.reports` and inserts its `credentials.report_content` sections.
 */
export async function createReport(
  payload: SaveReportPayload,
  createdBy: string,
  userId?: number | null
): Promise<SavedReport> {
  await ensureReportsTables();

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const streamMonth = payload.streamMonth || payload.rangeEnd.slice(0, 7);
    const pacingStart = payload.pacingStart || `${payload.rangeEnd.slice(0, 7)}-01`;
    const pacingEnd = payload.pacingEnd || payload.rangeEnd;
    const eventIds = Array.isArray(payload.eventIds) ? payload.eventIds : [];
    const status = payload.status === 'published' ? 'published' : 'draft';
    const validUserId =
      typeof userId === 'number' && !Number.isNaN(userId) ? userId : null;

    const insertReportRes = await client.query(
      `
      INSERT INTO credentials.reports (
        title,
        subtitle,
        created_by,
        created_by_name,
        user_id,
        range_start,
        range_end,
        stream_month,
        pacing_start,
        pacing_end,
        event_ids,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12)
      RETURNING id
      `,
      [
        payload.title.trim() || 'Executive Report: Sales & Marketing',
        payload.subtitle ?? null,
        validUserId,
        createdBy || 'System',
        validUserId,
        payload.rangeStart,
        payload.rangeEnd,
        streamMonth,
        pacingStart,
        pacingEnd,
        JSON.stringify(eventIds),
        status,
      ]
    );

    const reportId = (insertReportRes.rows[0] as { id: string }).id;

    const sectionsToSave: Array<{ key: ReportSectionKey; content: unknown }> = [
      {
        key: 'event_strategy',
        content: payload.strategies?.event_strategy ?? DEFAULT_STRATEGIES.event_strategy,
      },
      {
        key: 'tiktok_strategy',
        content: payload.strategies?.tiktok_strategy ?? DEFAULT_STRATEGIES.tiktok_strategy,
      },
      {
        key: 'shopee_strategy',
        content: payload.strategies?.shopee_strategy ?? DEFAULT_STRATEGIES.shopee_strategy,
      },
      {
        key: 'executive_notes',
        content: {
          ...DEFAULT_EXECUTIVE_NOTES,
          ...(payload.executiveNotes ?? {}),
        },
      },
    ];

    for (const sec of sectionsToSave) {
      await client.query(
        `
        INSERT INTO credentials.report_content (report_id, section_key, content, updated_at)
        VALUES ($1, $2, $3::jsonb, NOW())
        ON CONFLICT (report_id, section_key)
        DO UPDATE SET content = EXCLUDED.content, updated_at = NOW()
        `,
        [reportId, sec.key, JSON.stringify(sec.content)]
      );
    }

    await client.query('COMMIT');

    const created = await getReportById(reportId);
    if (!created) {
      throw new Error('Failed to load newly created report');
    }
    return created;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Updates an existing report and upserts its `credentials.report_content` sections.
 */
export async function updateReport(
  id: string,
  payload: Partial<SaveReportPayload>
): Promise<SavedReport | null> {
  await ensureReportsTables();

  const existing = await getReportById(id);
  if (!existing) {
    return null;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const nextTitle =
      typeof payload.title === 'string' && payload.title.trim().length > 0
        ? payload.title.trim()
        : existing.title;
    const nextSubtitle =
      payload.subtitle !== undefined ? payload.subtitle || null : existing.subtitle;
    const nextRangeStart = payload.rangeStart || existing.rangeStart;
    const nextRangeEnd = payload.rangeEnd || existing.rangeEnd;
    const nextStreamMonth =
      payload.streamMonth !== undefined ? payload.streamMonth : existing.streamMonth;
    const nextPacingStart =
      payload.pacingStart !== undefined ? payload.pacingStart : existing.pacingStart;
    const nextPacingEnd =
      payload.pacingEnd !== undefined ? payload.pacingEnd : existing.pacingEnd;
    const nextEventIds =
      payload.eventIds !== undefined ? payload.eventIds : existing.eventIds;
    const nextStatus =
      payload.status === 'published' || payload.status === 'draft'
        ? payload.status
        : existing.status;

    await client.query(
      `
      UPDATE credentials.reports
      SET
        title = $2,
        subtitle = $3,
        range_start = $4,
        range_end = $5,
        stream_month = $6,
        pacing_start = $7,
        pacing_end = $8,
        event_ids = $9::jsonb,
        status = $10,
        updated_at = NOW()
      WHERE id = $1
      `,
      [
        id,
        nextTitle,
        nextSubtitle,
        nextRangeStart,
        nextRangeEnd,
        nextStreamMonth,
        nextPacingStart,
        nextPacingEnd,
        JSON.stringify(nextEventIds),
        nextStatus,
      ]
    );

    if (payload.strategies) {
      const strategyKeys: Array<'event_strategy' | 'tiktok_strategy' | 'shopee_strategy'> = [
        'event_strategy',
        'tiktok_strategy',
        'shopee_strategy',
      ];
      for (const key of strategyKeys) {
        const strat = payload.strategies[key];
        if (strat) {
          await client.query(
            `
            INSERT INTO credentials.report_content (report_id, section_key, content, updated_at)
            VALUES ($1, $2, $3::jsonb, NOW())
            ON CONFLICT (report_id, section_key)
            DO UPDATE SET content = EXCLUDED.content, updated_at = NOW()
            `,
            [id, key, JSON.stringify(strat)]
          );
        }
      }
    }

    if (payload.executiveNotes) {
      const mergedNotes: ExecutiveNotesInput = {
        ...existing.executiveNotes,
        ...payload.executiveNotes,
      };
      await client.query(
        `
        INSERT INTO credentials.report_content (report_id, section_key, content, updated_at)
        VALUES ($1, 'executive_notes', $2::jsonb, NOW())
        ON CONFLICT (report_id, section_key)
        DO UPDATE SET content = EXCLUDED.content, updated_at = NOW()
        `,
        [id, JSON.stringify(mergedNotes)]
      );
    }

    await client.query('COMMIT');

    return await getReportById(id);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Deletes a report by UUID (cascades to `credentials.report_content`).
 */
export async function deleteReport(id: string): Promise<boolean> {
  await ensureReportsTables();
  const res = await query('DELETE FROM credentials.reports WHERE id = $1 RETURNING id', [id]);
  return (res.rowCount ?? 0) > 0;
}
