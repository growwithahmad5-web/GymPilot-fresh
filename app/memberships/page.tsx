"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Plus, RefreshCw, XCircle } from "lucide-react";

type Member = { id: string; full_name: string };
type Plan = { id: string; name: string; duration_days: number; price: number };
type Membership = {
  id: string; member_id: string; plan_id: string; start_date: string;
  end_date: string; status: "active" | "expired" | "cancelled";
  members?: { full_name: string } | null;
  membership_plans?: { name: string; price: number } | null;
};

function localDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function addDays(start: string, days: number) {
  const [y, m, d] = start.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days - 1);
  return localDate(date);
}

export default function MembershipsPage() {
  const supabase = createClient();
  const [gymId, setGymId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [items, setItems] = useState<Membership[]>([]);
  const [memberId, setMemberId] = useState("");
  const [planId, setPlanId] = useState("");
  const [startDate, setStartDate] = useState(localDate());
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    setLoading(true); setError("");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setError("Please log in again."); setLoading(false); return; }
    const { data: profile, error: profileError } = await supabase.from("profiles")
      .select("gym_id").eq("user_id", user.id).maybeSingle();
    if (profileError || !profile?.gym_id) {
      setError(profileError?.message || "Gym profile not found."); setLoading(false); return;
    }
    setGymId(profile.gym_id);
    const [m, p, ms] = await Promise.all([
      supabase.from("members").select("id,full_name").eq("gym_id", profile.gym_id).order("full_name"),
      supabase.from("membership_plans").select("id,name,duration_days,price")
        .eq("gym_id", profile.gym_id).eq("is_active", true).order("name"),
      supabase.from("memberships")
        .select("id,member_id,plan_id,start_date,end_date,status,members(full_name),membership_plans(name,price)")
        .eq("gym_id", profile.gym_id).order("created_at", { ascending: false }),
    ]);
    if (m.error) setError(m.error.message); else setMembers(m.data || []);
    if (p.error) setError(p.error.message); else setPlans(p.data || []);
    if (ms.error) setError(ms.error.message); else setItems((ms.data || []) as unknown as Membership[]);
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  async function saveMembership(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const plan = plans.find(p => p.id === planId);
    if (!gymId || !memberId || !plan) return;
    setSaving(true); setError(""); setSuccess("");
    const endDate = addDays(startDate, plan.duration_days);
    const { error: insertError } = await supabase.from("memberships").insert({
      gym_id: gymId, member_id: memberId, plan_id: planId,
      start_date: startDate, end_date: endDate, status: "active",
    });
    if (insertError) setError(insertError.message);
    else {
      setSuccess("Membership assigned successfully.");
      setShowForm(false); setMemberId(""); setPlanId(""); setStartDate(localDate());
      await loadData();
    }
    setSaving(false);
  }

  async function cancelMembership(id: string) {
    if (!confirm("Cancel this membership?")) return;
    const { error: updateError } = await supabase.from("memberships")
      .update({ status: "cancelled" }).eq("id", id).eq("gym_id", gymId);
    if (updateError) setError(updateError.message);
    else { setSuccess("Membership cancelled."); await loadData(); }
  }

  const today = localDate();
  const displayStatus = (item: Membership) =>
    item.status === "active" && item.end_date < today ? "expired" : item.status;

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-500">GYM MANAGEMENT</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Memberships</h1>
          <p className="mt-2 text-slate-600">Assign plans and track membership expiry.</p>
        </div>
        <button onClick={() => { setError(""); setShowForm(true); }}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white">
          <Plus size={18} /> Assign Membership
        </button>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</p>}

      {showForm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <form onSubmit={saveMembership} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Assign Membership</h2>
            <button type="button" onClick={() => setShowForm(false)}><XCircle /></button>
          </div>
          <label className="block text-sm font-medium text-slate-600">Member
            <select required value={memberId} onChange={e => setMemberId(e.target.value)} className="mt-1 w-full rounded-lg border p-3 text-slate-900">
              <option value="">Select member</option>
              {members.map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-600">Plan
            <select required value={planId} onChange={e => setPlanId(e.target.value)} className="mt-1 w-full rounded-lg border p-3 text-slate-900">
              <option value="">Select active plan</option>
              {plans.map(p => <option key={p.id} value={p.id}>{p.name} — {p.duration_days} days — Rs {Number(p.price).toLocaleString("en-PK")}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-600">Start date
            <input required type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1 w-full rounded-lg border p-3 text-slate-900" />
          </label>
          {planId && <p className="text-sm text-slate-500">End date: {addDays(startDate, plans.find(p => p.id === planId)?.duration_days || 1)}</p>}
          {!members.length && <p className="text-sm text-amber-700">Add a member first.</p>}
          {!plans.length && <p className="text-sm text-amber-700">Create an active plan first.</p>}
          <button disabled={saving || !memberId || !planId} className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white disabled:opacity-50">
            {saving ? "Saving..." : "Assign Membership"}
          </button>
        </form>
      </div>}

      <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex items-center justify-between border-b p-5">
          <div><h2 className="text-lg font-bold">Membership Records</h2><p className="text-sm text-slate-500">{items.length} records</p></div>
          <button onClick={loadData} className="rounded-lg border p-2" aria-label="Refresh"><RefreshCw size={18} /></button>
        </div>
        {loading ? <p className="p-6 text-slate-500">Loading memberships...</p> : items.length === 0 ? (
          <p className="p-8 text-center text-slate-500">No memberships yet. Assign the first plan to a member.</p>
        ) : <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500"><tr>
            <th className="p-4">Member</th><th className="p-4">Plan</th><th className="p-4">Start</th><th className="p-4">Expiry</th><th className="p-4">Status</th><th className="p-4">Action</th>
          </tr></thead>
          <tbody className="divide-y">{items.map(item => {
            const status = displayStatus(item);
            return <tr key={item.id}>
              <td className="p-4 font-semibold">{item.members?.full_name || members.find(m => m.id === item.member_id)?.full_name || "Member"}</td>
              <td className="p-4">{item.membership_plans?.name || plans.find(p => p.id === item.plan_id)?.name || "Plan"}</td>
              <td className="p-4">{item.start_date}</td><td className="p-4">{item.end_date}</td>
              <td className="p-4"><span className={status === "active" ? "rounded-full bg-green-50 px-3 py-1 text-xs text-green-700" : "rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600"}>{status}</span></td>
              <td className="p-4">{status === "active" && <button onClick={() => cancelMembership(item.id)} className="text-sm font-medium text-red-600">Cancel</button>}</td>
            </tr>;
          })}</tbody>
        </table></div>}
      </section>
    </main>
  );
}
