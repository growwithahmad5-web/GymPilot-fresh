import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import PrintButton from "./PrintButton";

export default async function GymQrPage() {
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
    .select("id, name")
    .eq("id", profile.gym_id)
    .maybeSingle();

  if (!gym) redirect("/");

  const checkInUrl = `https://gympilot-fresh.vercel.app/check-in/${gym.id}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=16&data=${encodeURIComponent(checkInUrl)}`;

  return (
    <main className="mx-auto max-w-4xl space-y-7">
      <header className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-violet-500">Attendance setup</p>
        <h1 className="mt-2 text-3xl font-bold text-white">QR Code</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">
          Members can scan this code to open your gym's attendance check-in page.
        </p>
      </header>

      <section className="mx-auto max-w-xl rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl sm:p-8">
        <div id="gym-qr-print" className="flex flex-col items-center gap-4 rounded-2xl bg-white p-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-slate-500">Gym attendance</p>
          <h2 className="text-2xl font-extrabold text-slate-900">{gym.name}</h2>
          <img
            src={qrImageUrl}
            alt="QR code for gym member attendance check-in"
            width={320}
            height={320}
            className="h-72 w-72 max-w-full object-contain"
          />
          <p className="text-base font-bold tracking-wide text-slate-900">SCAN TO MARK ATTENDANCE</p>
          <p className="text-sm text-slate-500">Scan with your phone camera, enter your registered name and submit.</p>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-950 p-4">
          <p className="text-sm font-semibold text-slate-200">Member check-in link</p>
          <a
            href={checkInUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2 block break-all text-sm font-medium text-violet-300 underline underline-offset-4"
          >
            {checkInUrl}
          </a>
        </div>

        <div className="mt-5 flex justify-center print:hidden">
          <PrintButton />
        </div>
      </section>
      <style>{`@media print { body * { visibility: hidden !important; } #gym-qr-print, #gym-qr-print * { visibility: visible !important; } #gym-qr-print { position: absolute; inset: 0; width: 100%; } }`}</style>
    </main>
  );
}
