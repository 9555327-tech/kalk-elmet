import { BillForm, BillsTable, MonthMetaForm, ReadingForm } from '../components/forms';
import { SectionCard, Pill } from '../components/ui';
import { getDashboardData, getPreviousReading } from '../lib/data';
import { SERVICE_META } from '../lib/types';
import { formatCurrency, formatNumber } from '../lib/utils';

function getCurrentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

export default async function Home() {
  const currentMonth = getCurrentMonthKey();

  try {
    const { months, warningMonth } = await getDashboardData();
    const previousEntries = await Promise.all(
      SERVICE_META.map(async (service) => [service.key, (await getPreviousReading(service.key, currentMonth))?.value ?? null] as const),
    );
    const previousMap = Object.fromEntries(previousEntries);
    const currentMonthCard = months.find((month) => month.month_key === currentMonth) ?? months[0];
    const totalCharges = months.reduce((sum, month) => sum + month.totals.charges, 0);
    const totalPayments = months.reduce((sum, month) => sum + month.totals.payments, 0);

    return (
      <main className="grid-backdrop min-h-screen px-4 py-8 md:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <SectionCard className="overflow-hidden p-8">
            <div className="relative grid gap-8 lg:grid-cols-[1.15fr,0.85fr]">
              <div>
                <Pill>ЖКУ · live dashboard</Pill>
                <h1 className="mt-5 max-w-3xl text-4xl leading-tight text-white md:text-6xl">Спокойный контроль за коммуналкой — показания, счета, оплаты и долг в одной живой панели.</h1>
                <p className="mt-5 max-w-2xl text-base text-slate-300 md:text-lg">MVP для одной квартиры: фиксированные счетчики, до 4 счетов в месяц, история за 12 месяцев, статус оплаты и предупреждения после пропуска месяца.</p>
                <div className="mt-8 grid gap-4 md:grid-cols-3">
                  <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                    <div className="text-sm text-slate-400">Начисления за 12 мес.</div>
                    <div className="mt-2 text-2xl font-bold text-white">{formatCurrency(totalCharges)}</div>
                  </div>
                  <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                    <div className="text-sm text-slate-400">Оплаты за 12 мес.</div>
                    <div className="mt-2 text-2xl font-bold text-white">{formatCurrency(totalPayments)}</div>
                  </div>
                  <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                    <div className="text-sm text-slate-400">Незаполненные счета</div>
                    <div className="mt-2 text-2xl font-bold text-white">{months.filter((month) => month.bills.length < 4).length}</div>
                  </div>
                </div>
              </div>
              <div className="rounded-[32px] border border-fuchsia-300/20 bg-slate-950/65 p-6 card-glow">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm uppercase tracking-[0.28em] text-slate-400">Фокус месяца</div>
                    <h2 className="mt-2 text-2xl text-white">{currentMonthCard?.label ?? 'Текущий месяц'}</h2>
                  </div>
                  <div className="rounded-full border border-cyan-300/30 bg-cyan-400/10 px-4 py-2 text-xs text-cyan-100">{currentMonth}</div>
                </div>
                <div className="mt-6 grid gap-4">
                  {SERVICE_META.map((service) => {
                    const reading = currentMonthCard?.readings.find((item) => item.service_key === service.key);
                    return (
                      <div key={service.key} className="rounded-[24px] border border-white/10 bg-white/5 p-4 transition duration-300 hover:-translate-y-1 hover:border-cyan-300/40">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <div className="text-sm text-slate-300">{service.name}</div>
                            <div className="mt-2 text-2xl font-semibold text-white">{reading ? formatNumber(reading.reading_value) : '—'}</div>
                          </div>
                          <div className="text-xs text-slate-400">{service.unit}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </SectionCard>

          {warningMonth ? (
            <SectionCard className="border-rose-300/30 bg-rose-500/12 p-5">
              <div className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-100">Предупреждение</div>
              <p className="mt-2 max-w-4xl text-sm text-rose-50">После полностью пропущенного месяца ({warningMonth}) нельзя пропускать показания подряд: УК может перейти на средние начисления, счет вырастет, а перерасчет потребует отдельного разбирательства.</p>
            </SectionCard>
          ) : null}

          <div className="grid gap-6 xl:grid-cols-[1.2fr,0.8fr]">
            <ReadingForm currentMonth={currentMonth} previousMap={previousMap} />
            <div className="space-y-6">
              <MonthMetaForm currentMonth={currentMonth} />
              <BillForm currentMonth={currentMonth} />
            </div>
          </div>

          <SectionCard className="p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Pill className="border-white/15 text-white/70">История 12 месяцев</Pill>
                <h2 className="mt-4 text-2xl text-white">Помесячная статистика, начисления, оплаты и долги</h2>
              </div>
            </div>

            <div className="mt-6 grid gap-4">
              {months.map((month, index) => {
                const prevMonth = months[index + 1];
                return (
                  <div key={month.id} className="rounded-[28px] border border-white/10 bg-slate-950/55 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-xl text-white">{month.label}</h3>
                          {month.is_skipped ? <span className="rounded-full bg-rose-500/15 px-3 py-1 text-xs text-rose-100">Пропущен</span> : null}
                        </div>
                        <p className="mt-2 max-w-3xl text-sm text-slate-400">{month.notes || 'Без комментариев по месяцу.'}</p>
                      </div>
                      <div className="grid gap-2 text-right text-sm text-slate-300">
                        <div>Начислено: <span className="font-semibold text-white">{formatCurrency(month.totals.charges)}</span></div>
                        <div>Оплачено: <span className="font-semibold text-white">{formatCurrency(month.totals.payments)}</span></div>
                        <div>Долг: <span className="font-semibold text-rose-100">{formatCurrency(month.totals.debt)}</span></div>
                        {prevMonth ? <div className="text-xs text-slate-400">Оплата за прошлый месяц: {formatCurrency(prevMonth.totals.payments)}</div> : null}
                      </div>
                    </div>

                    <div className="mt-5 grid gap-4 lg:grid-cols-4">
                      {SERVICE_META.map((service) => {
                        const currentReading = month.readings.find((item) => item.service_key === service.key);
                        const previousReading = prevMonth?.readings.find((item) => item.service_key === service.key);
                        const delta = currentReading && previousReading ? currentReading.reading_value - previousReading.reading_value : null;
                        return (
                          <div key={service.key} className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                            <div className="text-sm text-slate-300">{service.name}</div>
                            <div className="mt-2 text-2xl font-semibold text-white">{currentReading ? formatNumber(currentReading.reading_value) : '—'}</div>
                            <div className="mt-2 text-xs text-slate-400">Дата: {currentReading?.reading_date ?? '—'}</div>
                            <div className="mt-1 text-xs text-cyan-100">Расход: {delta == null ? '—' : `${formatNumber(delta)} ${service.unit}`}</div>
                          </div>
                        );
                      })}
                    </div>

                    {month.bills.length ? <BillsTable month={month} /> : <div className="mt-4 rounded-[24px] border border-dashed border-white/10 px-4 py-5 text-sm text-slate-400">Счета еще не добавлены. Месяц может оставаться частично заполненным.</div>}
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </div>
      </main>
    );
  } catch (error) {
    return (
      <main className="grid-backdrop flex min-h-screen items-center justify-center p-6">
        <SectionCard className="max-w-2xl p-8">
          <Pill>Нужна настройка БД</Pill>
          <h1 className="mt-5 text-4xl text-white">MVP собран, осталось подключить PostgreSQL.</h1>
          <p className="mt-4 text-slate-300">Создайте файл <code className="rounded bg-white/10 px-2 py-1">mvp/.env</code> с переменной <code className="rounded bg-white/10 px-2 py-1">DATABASE_URL</code>, затем выполните <code className="rounded bg-white/10 px-2 py-1">npm install</code>, <code className="rounded bg-white/10 px-2 py-1">npm run db:seed</code> и <code className="rounded bg-white/10 px-2 py-1">npm run dev</code>.</p>
          <p className="mt-4 text-sm text-rose-100">Причина: {(error as Error).message}</p>
        </SectionCard>
      </main>
    );
  }
}
