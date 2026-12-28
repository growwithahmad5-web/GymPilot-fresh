
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Building2, Save, Image as ImageIcon } from "lucide-react";

type GymForm = {
  gym_name: string;
  phone: string;
  email: string;
  address: string;
  logo_url: string;
  currency: string;
};

const emptyForm: GymForm = {
  gym_name: "",
  phone: "",
  email: "",
  address: "",
  logo_url: "",
  currency: "PKR",
};

export default function GymProfilePage() {
  const supabase = createClient();
  const [gymId, setGymId] = useState("");
  const [form, setForm] = useState<GymForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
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
        setError(profileError?.message || "Gym account not found.");
        setLoading(false);
        return;
      }

      setGymId(profile.gym_id);

      const { data, error: detailsError } = await supabase
        .from("gym_details")
        .select("gym_name,phone,email,address,logo_url,currency")
        .eq("gym_id", profile.gym_id)
        .maybeSingle();

      if (detailsError) {
        setError(detailsError.message);
      } else if (data) {
        setForm({
          gym_name: data.gym_name || "",
          phone: data.phone || "",
          email: data.email || "",
          address: data.address || "",
          logo_url: data.logo_url || "",
          currency: data.currency || "PKR",
        });
      }

      setLoading(false);
    }

    loadProfile();
  }, []);

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!gymId) return;

    setSaving(true);
    setError("");
    setMessage("");

    const { error: saveError } = await supabase
      .from("gym_details")
      .upsert({
        gym_id: gymId,
        gym_name: form.gym_name.trim(),
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        logo_url: form.logo_url.trim() || null,
        currency: form.currency,
        updated_at: new Date().toISOString(),
      }, { onConflict: "gym_id" });

    if (saveError) {
      setError(saveError.message);
    } else {
      setMessage("Gym profile saved successfully.");
    }

    setSaving(false);
  }

  function updateField<K extends keyof GymForm>(key: K, value: GymForm[K]) {
    setForm(previous => ({ ...previous, [key]: value }));
  }

  if (loading) {
    return <div className="rounded-2xl border bg-white p-8">Loading gym profile...</div>;
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm font-semibold text-slate-500">GYM SETTINGS</p>
        <h1 className="mt-1 flex items-center gap-3 text-3xl font-bold text-slate-900">
          <Building2 className="text-blue-600" /> Gym Profile
        </h1>
        <p className="mt-2 text-slate-600">Update your gym information.</p>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {message && <p className="rounded-xl bg-green-50 p-4 text-sm text-green-700">{message}</p>}

      <form onSubmit={saveProfile} className="space-y-5 rounded-2xl border bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 border-b pb-4">
          <ImageIcon className="text-slate-500" size={20} />
          <h2 className="font-semibold">Gym Information</h2>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Gym Name *</label>
          <input required value={form.gym_name}
            onChange={e => updateField("gym_name", e.target.value)}
            placeholder="Your gym name"
            className="w-full rounded-xl border p-3" />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Phone Number</label>
            <input value={form.phone}
              onChange={e => updateField("phone", e.target.value)}
              placeholder="Gym contact number"
              className="w-full rounded-xl border p-3" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Email Address</label>
            <input type="email" value={form.email}
              onChange={e => updateField("email", e.target.value)}
              placeholder="gym@example.com"
              className="w-full rounded-xl border p-3" />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Gym Address</label>
          <textarea rows={3} value={form.address}
            onChange={e => updateField("address", e.target.value)}
            placeholder="Complete gym address"
            className="w-full rounded-xl border p-3" />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Logo Image URL</label>
          <input type="url" value={form.logo_url}
            onChange={e => updateField("logo_url", e.target.value)}
            placeholder="https://example.com/logo.png"
            className="w-full rounded-xl border p-3" />
          <p className="text-xs text-slate-500">Paste a public image link. Direct upload will be added separately.</p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Currency</label>
          <select value={form.currency}
            onChange={e => updateField("currency", e.target.value)}
            className="w-full rounded-xl border bg-white p-3">
            <option value="PKR">PKR - Pakistani Rupee</option>
            <option value="USD">USD - US Dollar</option>
            <option value="AED">AED - UAE Dirham</option>
            <option value="SAR">SAR - Saudi Riyal</option>
            <option value="GBP">GBP - British Pound</option>
          </select>
        </div>

        <button type="submit" disabled={saving || !gymId}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 p-3 font-semibold text-white disabled:opacity-50">
          <Save size={18} />
          {saving ? "Saving..." : "Save Gym Profile"}
        </button>
      </form>
    </section>
  );
}

