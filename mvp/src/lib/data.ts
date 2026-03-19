import { unstable_noStore as noStore } from 'next/cache';
import { pool } from './db';
import { MonthSummary } from './types';

export async function getDashboardData(): Promise<{ months: MonthSummary[]; warningMonth: string | null }> {
  noStore();
  const monthsRes = await pool.query(
    'SELECT id, month_key, label, is_skipped, notes FROM utility_months ORDER BY month_key DESC LIMIT 12',
  );
  const months = monthsRes.rows;
  const ids = months.map((month) => month.id);
  if (!ids.length) {
    return { months: [], warningMonth: null };
  }

  const readingsRes = await pool.query(
    'SELECT * FROM readings WHERE month_id = ANY($1::int[]) ORDER BY reading_date DESC, id DESC',
    [ids],
  );
  const billsRes = await pool.query('SELECT * FROM bills WHERE month_id = ANY($1::int[]) ORDER BY id DESC', [ids]);

  const readingsByMonth = new Map<number, any[]>();
  for (const row of readingsRes.rows) {
    readingsByMonth.set(row.month_id, [...(readingsByMonth.get(row.month_id) ?? []), { ...row, reading_value: Number(row.reading_value) }]);
  }

  const billsByMonth = new Map<number, any[]>();
  for (const row of billsRes.rows) {
    billsByMonth.set(row.month_id, [
      ...(billsByMonth.get(row.month_id) ?? []),
      { ...row, charge_amount: Number(row.charge_amount), payment_amount: Number(row.payment_amount) },
    ]);
  }

  const normalized: MonthSummary[] = months.map((month) => {
    const bills = billsByMonth.get(month.id) ?? [];
    const charges = bills.reduce((sum, bill) => sum + bill.charge_amount, 0);
    const payments = bills.reduce((sum, bill) => sum + bill.payment_amount, 0);
    return {
      ...month,
      readings: readingsByMonth.get(month.id) ?? [],
      bills,
      totals: { charges, payments, debt: charges - payments },
    };
  });

  const chronological = [...normalized].reverse();
  let warningMonth: string | null = null;
  for (let index = 1; index < chronological.length; index += 1) {
    if (chronological[index - 1].is_skipped && !chronological[index].is_skipped) {
      warningMonth = chronological[index].month_key;
    }
  }

  return { months: normalized, warningMonth };
}

export async function getPreviousReading(serviceKey: string, monthKey: string) {
  const result = await pool.query(
    `SELECT r.reading_value, m.month_key
     FROM readings r
     JOIN utility_months m ON m.id = r.month_id
     WHERE r.service_key = $1 AND m.month_key < $2
     ORDER BY m.month_key DESC
     LIMIT 1`,
    [serviceKey, monthKey],
  );
  return result.rows[0] ? { value: Number(result.rows[0].reading_value), monthKey: result.rows[0].month_key } : null;
}
