
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Plus, Search, Pencil, X, Users, ShieldCheck } from "lucide-react";

type Staff = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  role: string;
  joining_date: string;
  status: string;
  notes: string | null;
};

const blankForm = {
  full_name: "",
  phone: "",
  email: "",
  role: "trainer",
  joining_date: new Date().toISOString().slice(0, 10),
  status: "active",
  notes: "",
};

export default function StaffPage() {
  const supabase = createClient();
  const [staff, setStaff] = useState<Staff[]>([]);
  const [gymId, setGymId] = useState("");
  const [profileRole, setProfileRole] = useState("staff");
  const canManage = profileRole === "owner" || profileRole === "admin";
  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadStaff() {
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
      .select("gym_id, role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError || !profile?.gym_id) {
      setError(profileError?.message || "Gym profile not found.");
      setLoading(false);
      return;
    }

    setGymId(profile.gym_id);
    setProfileRole(profile.role || "staff");

    const { data, error: fetchError } = await supabase
      .from("staff")
      .select("*")
      .eq("gym_id", profile.gym_id)
      .order("created_at", { ascending: false });

    if (fetchError) setError(fetchError.message);
    else setStaff(data || []);

    setLoading(false);
  }

  useEffect(() => {
    loadStaff();
  }, []);

  function openAdd() {
    setEditingId(null);
    setForm(blankForm);
    setError("");
    setShowForm(true);
  }

  function openEdit(person: Staff) {
    setEditingId(person.id);
    setForm({
      full_name: person.full_name,
      phone: person.phone || "",
      email: person.email || "",
      role: person.role,
      joining_date: person.joining_date,
      status: person.status,
      notes: person.notes || "",
    });
    setError("");
    setShowForm(true);
  }

  async function saveStaff(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!gymId) return;

    setSaving(true);
    setError("");

    const payload = {
      gym_id: gymId,
      full_name: form.full_name.trim(),
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
      role: form.role,
      joining_date: form.joining_date,
      status: form.status,
      notes: form.notes.trim() || null,
    };

    const result = editingId
      ? await supabase.from("staff").update(payload)
          .eq("id", editingId).eq("gym_id", gymId)
      : await supabase.from("staff").insert(payload);

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    setShowForm(false);
    setForm(blankForm);
    setEditingId(null);
    await loadStaff();
    setSaving(false);
  }

  async function deleteStaff(id: string) {
    if (!confirm("Delete this staff member?")) return;

    const { error: deleteError } = await supabase
      .from("staff")
      .delete()
      .eq("id", id)
      .eq("gym_id", gymId);

    if (deleteError) setError(deleteError.message);
    else await loadStaff();
  }

  const filtered = staff.filter((person) =>
    `${person.full_name} ${person.phone || ""} ${person.email || ""} ${person.role}`
      .toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = staff.filter((s) => s.status === "active").length;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">GYM MANAGEMENT</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Staff Management</h1>
          <p className="mt-2 text-slate-600">Manage your gym team and staff details.</p>
        </div>
        <button onClick={openAdd}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white">
          <Plus size={18} /> Add Staff
        </button>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-300">\n        <ShieldCheck size={18} className="text-violet-400" />\n        Your access: <span className="font-semibold capitalize text-white">{profileRole}</span>\n        <span className="text-slate-500">— {canManage ? "You can add and edit staff." : "View-only access. Ask an owner or admin to make changes."}</span>\n      </div>\n\n      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border bg-white p-5">
          <div className="flex items-center gap-3 text-slate-500">
            <Users size={20} /> Total Staff
          </div>
          <p className="mt-3 text-3xl font-bold">{staff.length}</p>
        </div>
        <div className="rounded-2xl border bg-white p-5">
          <p className="text-slate-500">Active Staff</p>
          <p className="mt-3 text-3xl font-bold text-green-600">{activeCount}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3">
        <Search size={19} className="text-slate-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, email or role..."
          className="w-full outline-none" />
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-4">Staff Member</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Role</th>
              <th className="p-4">Joining Date</th>
              <th className="p-4">Status</th>
              {canManage && <th className="p-4">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={canManage ? 6 : 5} className="p-8 text-center">Loading staff...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={canManage ? 6 : 5} className="p-8 text-center text-slate-500">No staff found. {canManage ? "Add your first staff member." : ""}</td></tr>
            ) : filtered.map((person) => (
              <tr key={person.id} className="border-t">
                <td className="p-4">
                  <p className="font-semibold text-slate-900">{person.full_name}</p>
                  <p className="text-xs text-slate-500">{person.email || "No email"}</p>
                </td>
                <td className="p-4">{person.phone || "—"}</td>
                <td className="p-4 capitalize">{person.role}</td>
                <td className="p-4">{person.joining_date}</td>
                <td className="p-4">
                  <span className={person.status === "active"
                    ? "rounded-full bg-green-50 px-3 py-1 text-xs text-green-700"
                    : "rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600"}>
                    {person.status}
                  </span>
                </td>
                <td className="p-4">
                  <div className="flex gap-3">
                    <button onClick={() => openEdit(person)} aria-label="Edit staff">
                      <Pencil size={17} />
                    </button>
                    <button onClick={() => deleteStaff(person.id)}
                      aria-label="Delete staff" className="text-red-600">
                      <Trash2 size={17} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={saveStaff}
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">{editingId ? "Edit Staff" : "Add New Staff"}</h2>
              <button type="button" onClick={() => setShowForm(false)}><X /></button>
            </div>

            <input required placeholder="Full name" value={form.full_name}
              onChange={(e) => setForm({...form, full_name: e.target.value})}
              className="w-full rounded-lg border p-3" />

            <input placeholder="Phone number" value={form.phone}
              onChange={(e) => setForm({...form, phone: e.target.value})}
              className="w-full rounded-lg border p-3" />

            <input type="email" placeholder="Email address" value={form.email}
              onChange={(e) => setForm({...form, email: e.target.value})}
              className="w-full rounded-lg border p-3" />

            <label className="block text-sm text-slate-600">Staff Role</label>
            <select value={form.role}
              onChange={(e) => setForm({...form, role: e.target.value})}
              className="w-full rounded-lg border p-3">
              <option value="trainer">Trainer</option>
              <option value="receptionist">Receptionist</option>
              <option value="manager">Manager</option>
              <option value="other">Other</option>
            </select>

            <label className="block text-sm text-slate-600">Joining Date</label>
            <input type="date" required value={form.joining_date}
              onChange={(e) => setForm({...form, joining_date: e.target.value})}
              className="w-full rounded-lg border p-3" />

            <label className="block text-sm text-slate-600">Status</label>
            <select value={form.status}
              onChange={(e) => setForm({...form, status: e.target.value})}
              className="w-full rounded-lg border p-3">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <textarea placeholder="Notes (optional)" value={form.notes}
              onChange={(e) => setForm({...form, notes: e.target.value})}
              className="min-h-20 w-full rounded-lg border p-3" />

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button disabled={saving}
              className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white disabled:opacity-50">
              {saving ? "Saving..." : editingId ? "Update Staff" : "Save Staff"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}

