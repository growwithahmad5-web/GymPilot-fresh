import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, ArrowUpRight, CreditCard, Dumbbell, Users, Wallet } from "lucide-react";
import { createClient } from "@/utils/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("gym_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError || !profile?.gym_id) redirect("/setup-gym");

  const gymId = profile.gym_id;
  const [
    { count: members, error: membersError },
    { count: plans, error: plansError },
    { count: memberships, error: membershipsError },
    { count: payments, error: paymentsError },
  ] = await Promise.all([
    supabase.from("members").select("*", { count: "exact", head: true }).eq("gym_id", gymId),
    supabase.from("membership_plans").select("*", { count: "exact", head: true }).eq("gym_id", gymId),
    supabase.from("memberships").select("*", { count: "exact", head: true }).eq("gym_id", gymId),
    supabase.from("payments").select("*", { count: "exact", head: true }).eq("gym_id", gymId),
  ]);

  const stats = [
    { label: "Total Members", value: members, error: membersError, icon: Users, note: "Member database" },
    { label: "Membership Plans", value: plans, error: plansError, icon: Dumbbell, note: "Available plans" },
    { label: "Memberships", value: memberships, error: membershipsError, icon: Activity, note: "All memberships" },
    { label: "Payments Recorded", value: payments, error: paymentsError, icon: Wallet, note: "Payment records" },
  ];

  return (
    <section className="space-y-7">
      <div className="relative isolate overflow-hidden rounded-[28px] border border-[#c8ff00]/15 bg-[#191d17] px-6 py-8 shadow-2xl sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-12 -top-24 -z-10 h-72 w-72 rotate-45 bg-[#c8ff00]/[.08]" />
        <div className="pointer-events-none absolute -bottom-28 right-28 -z-10 h-56 w-56 rotate-45 border-[28px] border-[#c8ff00]/[.06]" />
        <div className="relative max-w-2xl">
          <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.3em] text-[#c8ff00]">
            <span className="h-px w-7 bg-[#c8ff00]" /> GYMPILOT / OVERVIEW
          </p>
          <h1 className="mt-4 text-4xl font-black uppercase leading-[.98] tracking-tight text-white sm:text-5xl">
            Your gym.<br /><span className="text-[#c8ff00]">Your command.</span>
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-white/55">
            Welcome back, {user.email}. Keep your members, memberships and daily operations moving from one place.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/members" className="inline-flex items-center gap-2 rounded-xl bg-[#c8ff00] px-5 py-3 text-xs font-black uppercase tracking-wider text-[#11150b] hover:-translate-y-0.5 hover:bg-[#d7ff4a]">
              Manage members <ArrowUpRight size={16} />
            </Link>
            <Link href="/reports" className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white/75 hover:border-[#c8ff00]/40 hover:text-[#c8ff00]">
              View analytics
            </Link>
          </div>
        </div>
        <div className="absolute bottom-5 right-6 hidden rotate-[-8deg] text-right sm:block">
          <p className="text-6xl font-black leading-none text-white/[.06]">GP</p>
          <p className="mt-1 text-[9px] font-bold tracking-[.3em] text-[#c8ff00]/50">PERFORMANCE SYSTEM</p>
        </div>
      </div>

      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.24em] text-[#c8ff00]">At a glance</p>
          <h2 className="mt-1 text-xl font-extrabold text-white">Workspace snapshot</h2>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/35">Live database counts</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item, index) => {
          const Icon = item.icon;
          return (
            <article key={item.label} className="group relative overflow-hidden rounded-2xl border border-white/[.08] bg-[#191d18] p-5 shadow-lg transition hover:-translate-y-1 hover:border-[#c8ff00]/30">
              <div className="flex items-start justify-between">
                <span className="grid size-10 place-items-center rounded-xl border border-[#c8ff00]/15 bg-[#c8ff00]/[.07] text-[#c8ff00]">
                  <Icon size={19} />
                </span>
                <span className="text-[10px] font-black tracking-widest text-white/20">0{index + 1}</span>
              </div>
              <p className="mt-6 text-xs font-semibold text-white/50">{item.label}</p>
              <p className="mt-1 text-4xl font-black tracking-tight text-white">
                {item.error ? "—" : item.value ?? 0}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-white/[.07] pt-3">
                <span className="text-[10px] uppercase tracking-wider text-white/35">{item.note}</span>
                <span className="h-1 w-10 rounded-full bg-[#c8ff00]/70" />
              </div>
              {item.error && <p className="mt-2 text-xs text-red-400">Database error: {item.error.message} ({item.error.code})</p>}
            </article>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-white/[.08] bg-[#191d18] p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#c8ff00] text-[#11150b]"><Dumbbell size={19} /></span>
            <div>
              <h2 className="font-extrabold text-white">Your gym workspace</h2>
              <p className="mt-0.5 text-xs text-white/40">Everything connected, all in one place.</p>
            </div>
          </div>
          <p className="mt-5 text-sm leading-6 text-white/55">Your dashboard figures are loaded directly from your gym’s Supabase records. Use the navigation to manage day-to-day operations.</p>
        </div>
        <Link href="/payments" className="group flex items-center justify-between rounded-2xl border border-[#c8ff00]/15 bg-[#c8ff00]/[.06] p-6 hover:border-[#c8ff00]/40">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#c8ff00]">Quick access</p>
            <h2 className="mt-2 text-lg font-extrabold text-white">Payment records</h2>
            <p className="mt-1 text-xs text-white/45">Review and manage gym payments.</p>
          </div>
          <span className="grid size-11 place-items-center rounded-full border border-[#c8ff00]/25 text-[#c8ff00] transition group-hover:bg-[#c8ff00] group-hover:text-[#11150b]"><CreditCard size={19} /></span>
        </Link>
      </div>
    </section>
  );
}
