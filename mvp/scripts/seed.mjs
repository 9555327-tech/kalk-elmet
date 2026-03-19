import fs from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const schema = await fs.readFile(path.join(process.cwd(), 'scripts/schema.sql'), 'utf8');
await pool.query(schema);

const months = [
  ['2025-04', 'Апрель 2025', false, 'Старт истории'],
  ['2025-05', 'Май 2025', false, 'Плановая передача показаний'],
  ['2025-06', 'Июнь 2025', false, 'Рост расхода воды из-за гостей'],
  ['2025-07', 'Июль 2025', false, ''],
  ['2025-08', 'Август 2025', false, 'Повышенный расход электроэнергии'],
  ['2025-09', 'Сентябрь 2025', true, 'Полностью пропущенный месяц'],
  ['2025-10', 'Октябрь 2025', false, 'Возврат к регулярному учету'],
  ['2025-11', 'Ноябрь 2025', false, ''],
  ['2025-12', 'Декабрь 2025', false, 'Праздничные траты'],
  ['2026-01', 'Январь 2026', false, 'Высокое отопление в квитанции'],
  ['2026-02', 'Февраль 2026', false, ''],
  ['2026-03', 'Март 2026', false, 'Текущий месяц']
];

await pool.query('TRUNCATE bills, readings RESTART IDENTITY CASCADE');
for (const month of months) {
  await pool.query(
    `INSERT INTO utility_months (month_key, label, is_skipped, notes)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (month_key) DO UPDATE SET label = EXCLUDED.label, is_skipped = EXCLUDED.is_skipped, notes = EXCLUDED.notes, updated_at = NOW()`,
    month,
  );
}

const services = [
  ['hot_water', 'Горячая вода', 112],
  ['cold_water', 'Холодная вода', 238],
  ['electricity_day', 'Электричество день', 15440],
  ['electricity_night', 'Электричество ночь', 8240],
];

const monthRows = await pool.query('SELECT id, month_key, is_skipped FROM utility_months ORDER BY month_key');
let increment = 0;
for (const month of monthRows.rows) {
  if (month.is_skipped) continue;
  for (const [key, name, start] of services) {
    increment += 1;
    const value = start + increment * (key.includes('water') ? 1.7 : 34);
    await pool.query(
      `INSERT INTO readings (month_id, service_key, service_name, reading_value, reading_date, comment)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (month_id, service_key) DO UPDATE
       SET service_name = EXCLUDED.service_name, reading_value = EXCLUDED.reading_value, reading_date = EXCLUDED.reading_date, comment = EXCLUDED.comment`,
      [month.id, key, name, value, `${month.month_key}-25`, key === 'electricity_day' ? 'Проверено по фото счетчика' : ''],
    );
  }

  const bills = [
    ['УК', 3200 + increment * 12, 3200 + increment * 8, 'Базовая квитанция'],
    ['Мосэнергосбыт', 1450 + increment * 7, 1450 + increment * 6, 'День/ночь'],
    ['Водоканал', 980 + increment * 5, 800 + increment * 4, 'Холодная и горячая вода'],
  ];

  for (const bill of bills) {
    await pool.query(
      'INSERT INTO bills (month_id, source_name, charge_amount, payment_amount, comment) VALUES ($1, $2, $3, $4, $5)',
      [month.id, ...bill],
    );
  }
}

console.log('Seed complete');
await pool.end();
