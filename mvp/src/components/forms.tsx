import { createBill, deleteBill, saveMonthMeta, saveReading, updateBillPayment } from '../lib/actions';
import { SERVICE_META, MonthSummary } from '../lib/types';
import { formatCurrency, formatNumber } from '../lib/utils';
import { SectionCard } from './ui';

export function MonthMetaForm({ currentMonth }: { currentMonth: string }) {
  return (
    <SectionCard className="p-6">
      <h2 className="text-lg text-white">Новый месяц или пропуск</h2>
      <p className="mt-2 text-sm text-slate-300">Можно заранее создать месяц, отметить его как полностью пропущенный и оставить заметку.</p>
      <form action={saveMonthMeta} className="mt-4 grid gap-3 md:grid-cols-3">
        <input name="monthKey" type="month" defaultValue={currentMonth} className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3" required />
        <textarea name="notes" placeholder="Комментарий по месяцу" className="min-h-24 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 md:col-span-2" />
        <label className="flex items-center gap-3 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          <input name="isSkipped" type="checkbox" className="size-4" />
          Месяц полностью пропущен
        </label>
        <button className="rounded-2xl bg-gradient-to-r from-fuchsia-500 to-cyan-400 px-5 py-3 font-semibold text-slate-950 md:col-span-2">Сохранить месяц</button>
      </form>
    </SectionCard>
  );
}

export function ReadingForm({ currentMonth, previousMap }: { currentMonth: string; previousMap: Record<string, number | null> }) {
  return (
    <SectionCard className="p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg text-white">Передать показания</h2>
          <p className="mt-2 text-sm text-slate-300">После сохранения запись блокируется. Значение не может быть меньше предыдущего.</p>
        </div>
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {SERVICE_META.map((service) => (
          <form key={service.key} action={saveReading} className="rounded-[24px] border border-white/10 bg-slate-950/60 p-4">
            <input type="hidden" name="monthKey" value={currentMonth} />
            <input type="hidden" name="serviceKey" value={service.key} />
            <div className="flex items-center justify-between">
              <h3 className="text-sm text-white">{service.name}</h3>
              <span className="text-xs text-cyan-200">Предыдущее: {previousMap[service.key] == null ? '—' : `${formatNumber(previousMap[service.key] ?? 0)} ${service.unit}`}</span>
            </div>
            <div className="mt-3 grid gap-3">
              <input name="readingValue" type="number" step="0.01" min={previousMap[service.key] ?? 0} placeholder={`Новое значение, ${service.unit}`} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3" required />
              <input name="readingDate" type="date" className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3" required />
              <textarea name="comment" placeholder="Комментарий к показанию" className="min-h-20 rounded-2xl border border-white/10 bg-white/5 px-4 py-3" />
              <button className="rounded-2xl border border-cyan-300/40 bg-cyan-400/15 px-4 py-3 font-medium text-cyan-100">Сохранить показание</button>
            </div>
          </form>
        ))}
      </div>
    </SectionCard>
  );
}

export function BillForm({ currentMonth }: { currentMonth: string }) {
  return (
    <SectionCard className="p-6">
      <h2 className="text-lg text-white">Добавить счет</h2>
      <p className="mt-2 text-sm text-slate-300">До 4 счетов в месяц. Начисления и оплаты можно вносить независимо от показаний.</p>
      <form action={createBill} className="mt-4 grid gap-3 md:grid-cols-2">
        <input type="hidden" name="monthKey" value={currentMonth} />
        <input name="sourceName" placeholder="Источник / поставщик" className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3" required />
        <input name="chargeAmount" type="number" min="0" step="0.01" placeholder="Начисление" className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3" required />
        <input name="paymentAmount" type="number" min="0" step="0.01" placeholder="Оплата" className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3" />
        <textarea name="comment" placeholder="Комментарий по счету" className="min-h-24 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 md:col-span-2" />
        <button className="rounded-2xl bg-white px-5 py-3 font-semibold text-slate-950 md:col-span-2">Добавить счет</button>
      </form>
    </SectionCard>
  );
}

export function BillsTable({ month }: { month: MonthSummary }) {
  return (
    <div className="mt-4 overflow-hidden rounded-[24px] border border-white/10">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-white/5 text-slate-300">
          <tr>
            <th className="px-4 py-3">Счет</th>
            <th className="px-4 py-3">Начислено</th>
            <th className="px-4 py-3">Оплачено</th>
            <th className="px-4 py-3">Статус</th>
            <th className="px-4 py-3">Действия</th>
          </tr>
        </thead>
        <tbody>
          {month.bills.map((bill) => {
            const status = bill.payment_amount <= 0 ? 'Не оплачен' : bill.payment_amount < bill.charge_amount ? 'Частично' : 'Оплачен';
            return (
              <tr key={bill.id} className="border-t border-white/10 bg-slate-950/40 align-top">
                <td className="px-4 py-4">
                  <div className="font-medium text-white">{bill.source_name}</div>
                  <div className="mt-1 text-xs text-slate-400">{bill.comment || 'Без комментария'}</div>
                </td>
                <td className="px-4 py-4 text-white">{formatCurrency(bill.charge_amount)}</td>
                <td className="px-4 py-4 text-white">{formatCurrency(bill.payment_amount)}</td>
                <td className="px-4 py-4 text-slate-200">{status}</td>
                <td className="px-4 py-4">
                  <div className="flex flex-col gap-2 md:flex-row">
                    <form action={updateBillPayment} className="flex gap-2">
                      <input type="hidden" name="billId" value={bill.id} />
                      <input name="paymentAmount" type="number" min="0" step="0.01" defaultValue={bill.payment_amount} className="w-28 rounded-xl border border-white/10 bg-white/5 px-3 py-2" />
                      <button className="rounded-xl border border-emerald-300/30 bg-emerald-400/15 px-3 py-2 text-emerald-100">Обновить</button>
                    </form>
                    <form action={deleteBill}>
                      <input type="hidden" name="billId" value={bill.id} />
                      <button className="rounded-xl border border-rose-300/30 bg-rose-400/15 px-3 py-2 text-rose-100">Удалить</button>
                    </form>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
