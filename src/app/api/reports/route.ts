import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { createReport, listReports } from '@/lib/reports-db';
import {
  DEFAULT_EXECUTIVE_NOTES,
  DEFAULT_STRATEGIES,
  SaveReportPayload,
} from '@/types/reports';

interface SessionUser {
  id?: string | number;
  name?: string | null;
  email?: string | null;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const reports = await listReports();
    return NextResponse.json({ reports, total: reports.length });
  } catch (error) {
    console.error('Error in GET /api/reports:', error);
    const message = error instanceof Error ? error.message : 'Failed to list reports';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as Partial<SaveReportPayload>;

    const rangeStart = body.rangeStart || '2026-01-01';
    const rangeEnd = body.rangeEnd || '2026-10-31';
    const title =
      typeof body.title === 'string' && body.title.trim().length > 0
        ? body.title.trim()
        : 'Executive Report: Sales & Marketing';

    const payload: SaveReportPayload = {
      title,
      subtitle: body.subtitle,
      rangeStart,
      rangeEnd,
      streamMonth: body.streamMonth || rangeEnd.slice(0, 7),
      pacingStart: body.pacingStart || `${rangeEnd.slice(0, 7)}-01`,
      pacingEnd: body.pacingEnd || rangeEnd,
      eventIds: Array.isArray(body.eventIds) ? body.eventIds : [],
      status: body.status === 'published' ? 'published' : 'draft',
      strategies: body.strategies ?? DEFAULT_STRATEGIES,
      executiveNotes: body.executiveNotes ?? DEFAULT_EXECUTIVE_NOTES,
    };

    const user = (session.user ?? {}) as SessionUser;
    const createdBy = user.email || user.name || (user.id ? String(user.id) : 'System');
    const parsedUserId =
      user.id !== undefined && user.id !== null ? Number(user.id) : null;
    const userId =
      parsedUserId !== null && !Number.isNaN(parsedUserId) ? parsedUserId : null;

    const report = await createReport(payload, createdBy, userId);
    return NextResponse.json({ ...report, report }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/reports:', error);
    const message = error instanceof Error ? error.message : 'Failed to create report';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
