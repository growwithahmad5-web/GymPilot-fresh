import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();

  // Login check
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // User ka gym find karo
  const { data: profile } = await supabase
    .from("profiles")
    .select("gym_id")
    .eq("user_id", user.id)
    .single();

  if (!profile?.gym_id) {
    redirect("/setup-gym");
  }

  const gymId = profile.gym_id;

  // Karachi ki current date
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const nextWeek = new Date(`${today}T12:00:00+05:00`);
  nextWeek.setDate(nextWeek.getDate() + 7);

  const endDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(nextWeek);

  // Real dashboard data
  const [
    membersResult,
    activeMembersResult,
    activeMembershipsResult,
    plansResult,
    expiringResult,
  ] = await Promise.all([
    supabase
      .from("members")
      .select("id", { count: "exact", head: true })
      .eq("gym_id", gymId),

    supabase
      .from("members")
      .select("id", { count: "exact", head: true })
      .eq("gym_id", gymId)
      .eq("status", "active"),

    supabase
      .from("memberships")
      .select("id", { count: "exact", head: true })
      .eq("gym_id", gymId)
      .eq("status", "active")
      .gte("end_date", today),

    supabase
      .from("membership_plans")
      .select("id", { count: "exact", head: true })
      .eq("gym_id", gymId)
      .eq("is_active", true),

    supabase
      .from("memberships")
      .select("id, end_date, members(full_name), membership_plans(name)")
      .eq("gym_id", gymId)
      .eq("status", "active")
      .gte("end_date", today)
      .lte("end_date", endDate)
      .order("end_date", { ascending: true })
      .limit(5),
  ]);

  const stats = [
    {
      label: "Total Members",
      value: membersResult.count ?? 0,
    },
    {
      label: "Active Members",
      value: activeMembersResult.count ?? 0,
    },
    {
      label: "Active Memberships",
      value: activeMembershipsResult.count ?? 0,
    },
    {
      label: "Active Plans",
      value: plansResult.count ?? 0,
    },
  ];

  const expiringSoon = expiringResult.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="mt-2 text-slate-600">
          Welcome to your gym dashboard. Here is your latest overview.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-px overflow-hidden rounded-xl bg-slate-200 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <div key={item.label} className="bg-white p-5">
            <p className="text-slate-600">{item.label}</p>
            <p className="mt-1 text-3xl font-bold">{item.value}</p>
          </div>
        ))}
      </section>

      <section className="rounded-xl bg-white p-5">
        <h2 className="text-lg font-semibold">Memberships Expiring Soon</h2>

        {expiringSoon.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No memberships expiring in the next 7 days.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100">
            {expiringSoon.map((membership) => {
              const member = Array.isArray(membership.members)
                ? membership.members[0]
                : membership.members;

              const plan = Array.isArray(membership.membership_plans)
                ? membership.membership_plans[0]
                : membership.membership_plans;

              return (
                <li
                  key={membership.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-medium">
                      {member?.full_name ?? "Unknown member"}
                    </p>
                    <p className="text-sm text-slate-600">
                      {plan?.name ?? "Membership"}
                    </p>
                  </div>

                  <span className="text-sm font-semibold">
                    Expires: {membership.end_date}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
