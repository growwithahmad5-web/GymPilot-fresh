import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import PrintButton from "../gym-qr/PrintButton";

export default async function QrCodePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("gym_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile?.gym_id) redirect("/setup-gym");

  const { data: gym } = await supabase
    .from("gyms")
    .select("id, name, gym_code")
    .eq("id", profile.gym_id)
    .maybeSingle();

  if (!gym) redirect("/");

  const checkInUrl = `https://gympilot-fresh.vercel.app/check-in/${gym.gym_code}`;
  const qrImageUrl = `https://quickchart.io/qr?text=${encodeURIComponent(checkInUrl)}&size=500&margin=2`;

  return (
    <main className="mx-auto max-w-4xl space-y-7">
      <header className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-violet-400">Member attendance</p>
        <h1 className="mt-2 text-3xl font-bold text-white">QR Code</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">Scan this QR code to open your gym's member attendance page.</p>
      </header>
      <section className="mx-auto max-w-xl rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl sm:p-8">
        <div id="gym-qr-print" className="flex flex-col items-center gap-4 rounded-2xl bg-white p-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-slate-500">Gym attendance</p>
          <h2 className="text-2xl font-extrabold text-slate-900">{gym.name}</h2>
          <img src={qrImageUrl} alt="Gym member attendance QR code" width={320} height={320} className="h-72 w-72 max-w-full object-contain" />
          <p className="text-base font-bold tracking-wide text-slate-900">SCAN TO MARK ATTENDANCE</p>
          <p className="text-sm text-slate-500">Scan with your phone camera to open the member attendance page.</p>
          <div className="mt-2 w-full border-t border-slate-200 pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Or open attendance using this link</p>
            <a href={checkInUrl} target="_blank" rel="noreferrer" className="mt-2 block break-all text-sm font-semibold text-blue-700 underline underline-offset-4">{checkInUrl}</a>
          </div>
        </div>
        <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-950 p-4">
          <p className="text-sm font-semibold text-slate-200">Your 8-digit Gym ID</p>
          <p className="mt-2 text-2xl font-black tracking-[0.2em] text-white">{gym.gym_code}</p>
          <p className="mt-4 text-sm font-semibold text-slate-200">Member attendance page</p>
          <a href={checkInUrl} target="_blank" rel="noreferrer" className="mt-3 flex w-full items-center justify-center rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-violet-500">Open Member Attendance Page ↗</a>
          <p className="mt-3 text-xs text-slate-400">Use the QR code above or tap the link printed below it.</p>
        </div>
        <div className="mt-5 flex justify-center print:hidden"><PrintButton /></div>
      </section>
      <style>{`@media print { body * { visibility: hidden !important; } #gym-qr-print, #gym-qr-print * { visibility: visible !important; } #gym-qr-print { position: absolute; inset: 0; width: 100%; } }`}</style>
    </main>
  );
}
