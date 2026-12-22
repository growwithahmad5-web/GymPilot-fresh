import { expiringSoon, stats, weeklyCheckIns } from "@/lib/sample-data";

export default function DashboardPage() {
  const max = Math.max(...weeklyCheckIns.map((d) => d.count));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="mt-2 rounded-lg border border-plate bg-plate/10 px-4 py-3">
          Everything on this page is <strong>sample data</strong>. No real members or
          payments are stored yet.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-px overflow-hidden rounded-xl bg-slate-200 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white p-5">
            <p className="text-slate-600">{s.label}</p>
            <p className="mt-1 text-3xl font-bold">{s.value}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-xl bg-white p-5 lg:col-span-3">
          <h2 className="text-lg font-semibold">Weekly check-ins (sample)</h2>
          <div className="mt-4 flex h-52 items-end gap-2">
            {weeklyCheckIns.map((d) => (
              <div key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-sm">{d.count}</span>
                <div
                  className="w-full rounded-t bg-brand"
                  style={{ height: `${(d.count / max) * 75}%` }}
                />
                <span className="text-sm text-slate-600">{d.day}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl bg-white p-5 lg:col-span-2">
          <h2 className="text-lg font-semibold">Expiring soon (sample)</h2>
          <ul className="mt-2 divide-y divide-slate-100">
            {expiringSoon.map((m) => (
              <li key={m.name} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{m.name}</p>
                  <p className="text-sm text-slate-600">{m.plan} plan</p>
                </div>
                <span className="text-sm font-semibold">{m.daysLeft} days left</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
