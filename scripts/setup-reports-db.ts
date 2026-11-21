import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import { pool } from '../src/lib/db';
import { ensureReportsTables } from '../src/lib/reports-db';

async function setupReportsDatabase(): Promise<void> {
  console.log('Setting up credentials.reports and credentials.report_content tables...');
  try {
    await ensureReportsTables();
    console.log('Successfully initialized credentials.reports and credentials.report_content.');
  } catch (error) {
    console.error('Error setting up reports tables:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

void setupReportsDatabase();
