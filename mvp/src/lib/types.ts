export type ServiceKey =
  | 'hot_water'
  | 'cold_water'
  | 'electricity_day'
  | 'electricity_night';

export const SERVICE_META: Array<{ key: ServiceKey; name: string; unit: string }> = [
  { key: 'hot_water', name: 'Горячая вода', unit: 'м³' },
  { key: 'cold_water', name: 'Холодная вода', unit: 'м³' },
  { key: 'electricity_day', name: 'Электричество день', unit: 'кВт⋅ч' },
  { key: 'electricity_night', name: 'Электричество ночь', unit: 'кВт⋅ч' },
];

export type ReadingRow = {
  id: number;
  month_id: number;
  service_key: ServiceKey;
  service_name: string;
  reading_value: number;
  reading_date: string;
  comment: string | null;
};

export type BillRow = {
  id: number;
  month_id: number;
  source_name: string;
  charge_amount: number;
  payment_amount: number;
  comment: string | null;
};

export type MonthSummary = {
  id: number;
  month_key: string;
  label: string;
  is_skipped: boolean;
  notes: string | null;
  readings: ReadingRow[];
  bills: BillRow[];
  totals: {
    charges: number;
    payments: number;
    debt: number;
  };
};
