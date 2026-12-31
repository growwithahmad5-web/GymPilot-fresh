
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Plus, Pencil, Power, Search, X } from "lucide-react";

type Plan = {
  id: string;
  name: string;
  duration_days: number;
  price: number;
  description: string | null;
  is_active: boolean;
};

const blankForm = {
  name: "",
  duration_days: "30",
  price: "",
  description: "",
  is_active: true,
};

export default function PlansPage() {
  const supabase = createClient();
  const [plans, setPlans] = useState<Plan[]>([]);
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

  async function loadPlans() {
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
    setProfileRole(profile.role || "staff");

    const { data, error: fetchError } = await supabase
      .from("membership_plans")
      .select("id,name,duration_days,price,description,is_active")
      .eq("gym_id", profile.gym_id)
      .order("created_at", { ascending: false });

    if (fetchError) setError(fetchError.message);
    else setPlans(data || []);

    setLoading(false);
  }

  useEffect(() => {
    loadPlans();
  }, []);

  function openAdd() {
    setEditingId(null);
    setForm(blankForm);
    setError("");
    setShowForm(true);
  }

  function openEdit(plan: Plan) {
    setEditingId(plan.id);
    setForm({
      name: plan.name,
      duration_days: String(plan.duration_days),
      price: String(plan.price),
      description: plan.description || "",
      is_active: plan.is_active,
    });
    setError("");
    setShowForm(true);
  }

  async function savePlan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!gymId) return;

    setSaving(true);
    setError("");

    const payload = {
      gym_id: gymId,
      name: form.name.trim(),
      duration_days: Number(form.duration_days),
      price: Number(form.price),
      description: form.description.trim() || null,
      is_active: form.is_active,
    };

    const result = editingId
      ? await supabase.from("membership_plans")
          .update(payload).eq("id", editingId).eq("gym_id", gymId)
      : await supabase.from("membership_plans").insert(payload);

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    setShowForm(false);
    setForm(blankForm);
    setEditingId(null);
    await loadPlans();
    setSaving(false);
  }

  async function deletePlan(id: string) {
    if (!confirm("Delete this plan?")) return;

    const { error: deleteError } = await supabase
      .from("membership_plans")
      .delete()
      .eq("id", id)
      .eq("gym_id", gymId);

    if (deleteError) setError(deleteError.message);
    else await loadPlans();
  }

  const filtered = plans.filter((plan) =>
    plan.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">GYM MANAGEMENT</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">
            Membership Plans
          </h1>
          <p className="mt-2 text-slate-600">
            Create and manage gym membership packages.
          </p>
        </div>

        <button
          onClick={openAdd}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white"
        >
          <Plus size={18} /> Add Plan
        </button>
      </div>

      <div className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3">
        <Search size={19} className="text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search plans..."
          className="w-full outline-none"
        />
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          <p className="p-8 text-slate-500">Loading plans...</p>
        ) : filtered.length === 0 ? (
          <p className="rounded-2xl border bg-white p-8 text-slate-500">
            No plans yet. Add your first membership plan.
          </p>
        ) : (
          filtered.map((plan) => (
            <article
              key={plan.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {plan.name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {plan.duration_days} days
                  </p>
                </div>
                <span className={plan.is_active
                  ? "rounded-full bg-green-50 px-3 py-1 text-xs text-green-700"
                  : "rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600"
                }>
                  {plan.is_active ? "Active" : "Inactive"}
                </span>
              </div>

              <p className="mt-5 text-2xl font-bold text-slate-900">
                Rs {Number(plan.price).toLocaleString("en-PK")}
              </p>

              <p className="mt-2 min-h-10 text-sm text-slate-500">
                {plan.description || "No description added."}
              </p>

              <div className="mt-5 flex gap-4 border-t pt-4">
                <button
                  onClick={() => openEdit(plan)}
                  className="flex items-center gap-2 text-sm font-medium"
                >
                  <Pencil size={16} /> Edit
                </button>
                <button
                  onClick={() => deletePlan(plan.id)}
                  className="flex items-center gap-2 text-sm font-medium text-red-600"
                >
                  <Trash2 size={16} /> Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={savePlan}
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingId ? "Edit Plan" : "Create Membership Plan"}
              </h2>
              <button type="button" onClick={() => setShowForm(false)}>
                <X />
              </button>
            </div>

            <input
              required
              placeholder="Plan name (e.g. Monthly)"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border p-3"
            />

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-sm text-slate-600">
                Duration (days)
                <input
                  required
                  min="1"
                  type="number"
                  value={form.duration_days}
                  onChange={(e) => setForm({ ...form, duration_days: e.target.value })}
                  className="w-full rounded-lg border p-3 text-base text-slate-900"
                />
              </label>

              <label className="space-y-1 text-sm text-slate-600">
                Price (Rs)
                <input
                  required
                  min="0"
                  step="0.01"
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full rounded-lg border p-3 text-base text-slate-900"
                />
              </label>
            </div>

            <textarea
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="min-h-24 w-full rounded-lg border p-3"
            />

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              Active plan
            </label>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              disabled={saving}
              className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : editingId ? "Update Plan" : "Save Plan"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}

