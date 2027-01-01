"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Plus, Search, Pencil, UserX, X } from "lucide-react";

type Member = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  gender: string | null;
  joined_at: string;
  status: string;
};
type MonthlyFee = { member_id: string; fee_status: "PAID" | "UNPAID" };

const emptyForm = {
  full_name: "",
  phone: "",
  email: "",
  gender: "",
  joined_at: new Date().toISOString().slice(0, 10),
  status: "active",
};

type MemberHistory = { memberships: { id: string; start_date: string; end_date: string; status: string; membership_plans?: { name: string } | { name: string }[] | null }[]; payments: { id: string; amount: number; status: string; paid_at: string; payment_method: string }[]; attendance: { id: string; attendance_date: string; check_in_time: string; method: string }[] };

export default function MembersPage() {
  const supabase = createClient();
  const [members, setMembers] = useState<Member[]>([]);
  const [monthlyFees, setMonthlyFees] = useState<Record<string, "PAID" | "UNPAID">>({});
  const [gymId, setGymId] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [memberHistory, setMemberHistory] = useState<MemberHistory>({ memberships: [], payments: [], attendance: [] });
  const [historyLoading, setHistoryLoading] = useState(false);

  async function loadMembers() {
    setLoading(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      setError("Please log in again.");
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("gym_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError || !profile?.gym_id) {
      setError(profileError?.message || "Gym profile not found.");
      setLoading(false);
      return;
    }

    setGymId(profile.gym_id);

    const { data, error: fetchError } = await supabase
      .from("members")
      .select("id,full_name,phone,email,gender,joined_at,status")
      .eq("gym_id", profile.gym_id)
      .order("created_at", { ascending: false });

    if (fetchError) setError(fetchError.message);
    else setMembers(data || []);

    const { data: feeRows, error: feeError } = await supabase
      .from("member_monthly_fee_status")
      .select("member_id,fee_status")
      .eq("gym_id", profile.gym_id);
    if (feeError) setError(feeError.message);
    else {
      const next: Record<string, "PAID" | "UNPAID"> = {};
      (feeRows as MonthlyFee[] || []).forEach(row => { next[row.member_id] = row.fee_status; });
      setMonthlyFees(next);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadMembers();
  }, []);

  function openAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError("");
  }

  function openEdit(member: Member) {
    setEditingId(member.id);
    setForm({
      full_name: member.full_name,
      phone: member.phone || "",
      email: member.email || "",
      gender: member.gender || "",
      joined_at: member.joined_at,
      status: member.status || "active",
    });
    setShowForm(true);
    setError("");
  }

  async function saveMember(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!gymId) return;

    setSaving(true);
    setError("");

    const payload = {
      ...form,
      phone: form.phone || null,
      email: form.email || null,
      gender: form.gender || null,
      gym_id: gymId,
    };

    const result = editingId
      ? await supabase.from("members").update(payload).eq("id", editingId).eq("gym_id", gymId)
      : await supabase.from("members").insert(payload);

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    setShowForm(false);
    setForm(emptyForm);
    setEditingId(null);
    await loadMembers();
    setSaving(false);
  }

  async function deactivateMember(id: string) {
    if (!confirm("Deactivate this member? Their history will be kept.")) return;
    const { error: updateError } = await supabase.from("members")
      .update({ status: "inactive" }).eq("id", id).eq("gym_id", gymId);
    if (updateError) setError(updateError.message);
    else await loadMembers();
  }

  async function openMemberProfile(member: Member) {
    setSelectedMember(member);
    setHistoryLoading(true);
    setMemberHistory({ memberships: [], payments: [], attendance: [] });

    const [membershipResult, paymentResult, attendanceResult] = await Promise.all([
      supabase.from("memberships")
        .select("id,start_date,end_date,status,membership_plans(name)")
        .eq("member_id", member.id)
        .eq("gym_id", gymId)
        .order("created_at", { ascending: false }),
      supabase.from("payments")
        .select("id,amount,status,paid_at,payment_method")
        .eq("member_id", member.id)
        .eq("gym_id", gymId)
        .order("paid_at", { ascending: false }),
      supabase.from("attendance")
        .select("id,attendance_date,check_in_time,method")
        .eq("member_id", member.id)
        .eq("gym_id", gymId)
        .order("check_in_time", { ascending: false })
        .limit(10),
    ]);

    if (membershipResult.error || paymentResult.error || attendanceResult.error) {
      setError(
        membershipResult.error?.message ||
        paymentResult.error?.message ||
        attendanceResult.error?.message ||
        "Could not load member history."
      );
    } else {
      setMemberHistory({
        memberships: membershipResult.data || [],
        payments: paymentResult.data || [],
        attendance: attendanceResult.data || [],
      });
    }
    setHistoryLoading(false);
  }

  const filtered = members.filter((m) =>
    `${m.full_name} ${m.phone || ""} ${m.email || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">GYM MANAGEMENT</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Members</h1>
          <p className="mt-2 text-slate-600">Manage your gym members.</p>
        </div>

        <button onClick={openAdd} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white">
          <Plus size={18} /> Add Member
        </button>
      </div>

      <div className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3">
        <Search size={19} className="text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone or email..."
          className="w-full outline-none"
        />
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-4">Member</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Joined</th>
              <th className="p-4">Member Status</th>
              <th className="p-4">Monthly Fee</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-8 text-center">Loading members...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-slate-500">No members found. Add your first member.</td></tr>
            ) : filtered.map((member) => (
              <tr key={member.id} className="border-t">
                <td className="p-4">
                  <button type="button" onClick={() => openMemberProfile(member)} className="text-left font-semibold text-blue-700 hover:underline">{member.full_name}</button>
                  <p className="text-xs text-slate-500">{member.email || "No email"}</p>
                </td>
                <td className="p-4">{member.phone || "—"}</td>
                <td className="p-4">{member.joined_at}</td>
                <td className="p-4">
                  <span className={member.status === "active" ? "rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700" : "rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600"}>
                    {member.status}
                  </span>
                </td>
                <td className="p-4">
                  <span className={monthlyFees[member.id] === "PAID" ? "rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700" : "rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700"}>
                    {monthlyFees[member.id] || "UNPAID"}
                  </span>
                  <p className="mt-1 text-[10px] text-slate-400">Current month</p>
                </td>
                <td className="p-4">
                  <div className="flex gap-3">
                    <button onClick={() => openEdit(member)} aria-label="Edit member"><Pencil size={17} /></button>
                    <button onClick={() => deactivateMember(member.id)} aria-label="Deactivate member" title="Deactivate member" className="text-amber-600"><UserX size={17} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-semibold tracking-wide text-slate-500">MEMBER PROFILE</p><h2 className="mt-1 text-2xl font-bold text-slate-900">{selectedMember.full_name}</h2><p className="mt-1 text-sm text-slate-500">{selectedMember.phone || "No phone"} · {selectedMember.email || "No email"}</p></div>
              <button type="button" onClick={() => setSelectedMember(null)} aria-label="Close profile"><X /></button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Joined</p><p className="font-semibold">{selectedMember.joined_at}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Status</p><p className="font-semibold capitalize">{selectedMember.status}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Gender</p><p className="font-semibold capitalize">{selectedMember.gender || "—"}</p></div></div>
            {historyLoading ? <p className="py-8 text-center text-slate-500">Loading member history...</p> : <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <section><h3 className="mb-2 font-bold">Membership history</h3>{memberHistory.memberships.length ? memberHistory.memberships.map(item => <div key={item.id} className="mb-2 rounded-lg border p-3 text-sm"><p className="font-semibold">{(Array.isArray(item.membership_plans) ? item.membership_plans[0]?.name : item.membership_plans?.name) || "Membership plan"}</p><p className="text-slate-500">{item.start_date} to {item.end_date} · <span className="capitalize">{item.status}</span></p></div>) : <p className="text-sm text-slate-500">No memberships recorded.</p>}</section>
              <section><h3 className="mb-2 font-bold">Payment history</h3>{memberHistory.payments.length ? memberHistory.payments.map(item => <div key={item.id} className="mb-2 flex justify-between gap-3 rounded-lg border p-3 text-sm"><span>{new Date(item.paid_at).toLocaleDateString("en-PK")} · <span className="capitalize">{item.status}</span></span><strong>Rs {Number(item.amount).toLocaleString("en-PK")}</strong></div>) : <p className="text-sm text-slate-500">No payments recorded.</p>}</section>
              <section className="lg:col-span-2"><h3 className="mb-2 font-bold">Recent attendance</h3>{memberHistory.attendance.length ? <div className="grid gap-2 sm:grid-cols-2">{memberHistory.attendance.map(item => <div key={item.id} className="rounded-lg border p-3 text-sm"><p className="font-semibold">{item.attendance_date}</p><p className="text-slate-500">{new Date(item.check_in_time).toLocaleTimeString("en-PK")} · {item.method}</p></div>)}</div> : <p className="text-sm text-slate-500">No attendance recorded.</p>}</section>
            </div>}
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={saveMember} className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">{editingId ? "Edit Member" : "Add New Member"}</h2>
              <button type="button" onClick={() => setShowForm(false)}><X /></button>
            </div>

            <input required placeholder="Full name" value={form.full_name} onChange={(e) => setForm({...form, full_name: e.target.value})} className="w-full rounded-lg border p-3" />
            <input placeholder="Phone number" value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} className="w-full rounded-lg border p-3" />
            <input type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} className="w-full rounded-lg border p-3" />

            <select value={form.gender} onChange={(e) => setForm({...form, gender: e.target.value})} className="w-full rounded-lg border p-3">
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>

            <label className="block text-sm text-slate-600">Joining date</label>
            <input type="date" required value={form.joined_at} onChange={(e) => setForm({...form, joined_at: e.target.value})} className="w-full rounded-lg border p-3" />

            <select value={form.status} onChange={(e) => setForm({...form, status: e.target.value})} className="w-full rounded-lg border p-3">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button disabled={saving} className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white disabled:opacity-50">
              {saving ? "Saving..." : editingId ? "Update Member" : "Save Member"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
