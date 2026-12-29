
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("gym_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError || !profile?.gym_id) {
    redirect("/setup-gym");
  }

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
    { label: "Total Members", value: members, error: membersError },
    { label: "Membership Plans", value: plans, error: plansError },
    { label: "Memberships", value: memberships, error: membershipsError },
    { label: "Payments Recorded", value: payments, error: paymentsError },
  ];


  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-medium text-slate-500">
          GYMPILOT OVERVIEW
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">
          Dashboard
        </h1>
        <p className="mt-2 text-slate-600">
          Welcome back, {user.email}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <article
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {item.error ? "—" : item.value ?? 0}
            </p>
            {item.error && (
              <p className="mt-2 text-xs text-red-600">
                Database error: {item.error.message} (code: {item.error.code})
              </p>
            )}
          </article>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Your gym workspace
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Figures are loaded from your gym's Supabase records.
        </p>
      </div>
    </section>
  );
}
