import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import PrintButton from "./PrintButton";

export default async function GymQrPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("gym_id, role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile?.gym_id) redirect("/setup-gym");

  const { data: gym } = await supabase
    .from("gyms")
    .select("id, name")
    .eq("id", profile.gym_id)
    .maybeSingle();

  if (!gym) redirect("/");

  const checkInUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://gympilot-fresh.vercel.app"}/check-in/${gym.id}`;
  const qrImageUrl = `https://quickchart.io/qr?text=${encodeURIComponent(checkInUrl)}&size=500&margin=2`;

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-medium text-slate-500">MEMBER ATTENDANCE</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">Gym QR Code</h1>
        <p className="mt-2 text-slate-600">Print this one QR code and display it at your gym. Every member scans the same code.</p>
      </div>
      <div className="max-w-xl rounded-2xl border-2 border-blue-500 bg-blue-50 p-6 shadow-sm">
        <h2 className="text-lg font-extrabold text-slate-900">YOUR GYM'S UNIQUE QR LINKS</h2>
        <p className="mt-1 text-sm text-slate-700">Save these links or open your QR code directly.</p>
        <a href={qrImageUrl} target="_blank" rel="noreferrer" className="mt-4 block rounded-xl bg-blue-700 px-5 py-4 text-center text-base font-extrabold text-white">OPEN QR CODE IMAGE</a>
        <a href={checkInUrl} target="_blank" rel="noreferrer" className="mt-3 block rounded-xl border-2 border-blue-700 bg-white px-5 py-4 text-center text-base font-extrabold text-blue-800">OPEN MEMBER CHECK-IN PAGE</a>
        <p className="mt-3 break-all rounded-lg bg-white p-3 text-xs font-medium text-slate-800">Check-in URL: {checkInUrl}</p>
      </div>
      <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div id="gym-qr-print" className="flex flex-col items-center gap-4 text-center">
          <h2 className="text-xl font-bold text-slate-900">{gym.name}</h2>
          <img
            src={qrImageUrl}
            alt="Gym member attendance QR code"
            width={320}
            height={320}
            className="h-80 w-80 max-w-full object-contain"
          />
          <p className="font-semibold text-slate-800">SCAN TO MARK ATTENDANCE</p>
          <p className="text-sm text-slate-500">Enter your registered name, then tap Enter.</p>

        </div>
        <div className="mt-6 flex justify-center print:hidden">
          <PrintButton />
        </div>
      </div>
      <div className="max-w-xl rounded-2xl bg-slate-50 p-5 text-sm text-slate-600 print:hidden">
        <p className="font-semibold text-slate-800">How members use it</p>
        <ol className="mt-2 list-inside list-decimal space-y-1">
          <li>Open their phone camera and scan the printed QR.</li>
          <li>Enter their registered full name.</li>
          <li>Tap Enter. Attendance is saved with the date and time.</li>
        </ol>
      </div>
      <style>{`@media print { body * { visibility: hidden !important; } #gym-qr-print, #gym-qr-print * { visibility: visible !important; } #gym-qr-print { position: absolute; inset: 0; width: 100%; } }`}</style>
    </section>
  );
}
