'use server';

import { revalidatePath } from 'next/cache';
import { pool } from './db';
import { SERVICE_META } from './types';
import { getPreviousReading } from './data';

async function ensureMonth(monthKey: string) {
  const existing = await pool.query('SELECT id FROM utility_months WHERE month_key = $1', [monthKey]);
  if (existing.rows[0]) return existing.rows[0].id as number;

  const date = new Date(`${monthKey}-01T00:00:00Z`);
  const label = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(date);
  const inserted = await pool.query(
    'INSERT INTO utility_months (month_key, label, is_skipped) VALUES ($1, $2, false) RETURNING id',
    [monthKey, label[0].toUpperCase() + label.slice(1)],
  );
  return inserted.rows[0].id as number;
}

export async function saveMonthMeta(formData: FormData) {
  const monthKey = String(formData.get('monthKey'));
  const notes = String(formData.get('notes') ?? '');
  const isSkipped = formData.get('isSkipped') === 'on';
  const monthId = await ensureMonth(monthKey);
  await pool.query('UPDATE utility_months SET is_skipped = $2, notes = $3, updated_at = NOW() WHERE id = $1', [monthId, isSkipped, notes]);
  revalidatePath('/');
}

export async function saveReading(formData: FormData) {
  const monthKey = String(formData.get('monthKey'));
  const serviceKey = String(formData.get('serviceKey'));
  const readingValue = Number(formData.get('readingValue'));
  const readingDate = String(formData.get('readingDate'));
  const comment = String(formData.get('comment') ?? '');
  const monthId = await ensureMonth(monthKey);
  const previous = await getPreviousReading(serviceKey, monthKey);
  if (previous && readingValue < previous.value) {
    throw new Error('Текущее значение не может быть меньше предыдущего.');
  }

  const service = SERVICE_META.find((item) => item.key === serviceKey);
  if (!service) {
    throw new Error('Неизвестный тип показания.');
  }

  const existing = await pool.query('SELECT id FROM readings WHERE month_id = $1 AND service_key = $2', [monthId, serviceKey]);
  if (existing.rows[0]) {
    throw new Error('Прошлые показания после сохранения не редактируются.');
  }

  await pool.query(
    'INSERT INTO readings (month_id, service_key, service_name, reading_value, reading_date, comment) VALUES ($1, $2, $3, $4, $5, $6)',
    [monthId, serviceKey, service.name, readingValue, readingDate, comment],
  );
  revalidatePath('/');
}

export async function createBill(formData: FormData) {
  const monthKey = String(formData.get('monthKey'));
  const monthId = await ensureMonth(monthKey);
  const sourceName = String(formData.get('sourceName'));
  const chargeAmount = Number(formData.get('chargeAmount'));
  const paymentAmount = Number(formData.get('paymentAmount') ?? 0);
  const comment = String(formData.get('comment') ?? '');

  const countRes = await pool.query('SELECT COUNT(*)::int AS count FROM bills WHERE month_id = $1', [monthId]);
  if (countRes.rows[0].count >= 4) {
    throw new Error('В MVP можно сохранить не больше 4 счетов в месяц.');
  }

  await pool.query(
    'INSERT INTO bills (month_id, source_name, charge_amount, payment_amount, comment) VALUES ($1, $2, $3, $4, $5)',
    [monthId, sourceName, chargeAmount, paymentAmount, comment],
  );
  revalidatePath('/');
}

export async function updateBillPayment(formData: FormData) {
  const billId = Number(formData.get('billId'));
  const paymentAmount = Number(formData.get('paymentAmount'));
  await pool.query('UPDATE bills SET payment_amount = $2 WHERE id = $1', [billId, paymentAmount]);
  revalidatePath('/');
}

export async function deleteBill(formData: FormData) {
  const billId = Number(formData.get('billId'));
  await pool.query('DELETE FROM bills WHERE id = $1', [billId]);
  revalidatePath('/');
}
