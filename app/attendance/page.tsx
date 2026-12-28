
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { CalendarCheck, Trash2, RefreshCw } from "lucide-react";

type Member = {
  id: string;
  full_name: string;
  phone: string | null;
};

type Record = {
  id: string;
  member_id: string;
  attendance_date: string;
  check_in_time: string;
  method: string;
  notes: string | null;
};

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function AttendancePage() {
  const supabase = createClient();
  const [gymId, setGymId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [records, setRecords] = useState<Record[]>([]);
  const [memberId, setMemberId] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(today());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData(selectedDate = date) {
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

    const [m, a] = await Promise.all([
      supabase
        .from("members")
        .select("id,full_name,phone")
        .eq("gym_id", profile.gym_id)
        .order("full_name"),

      supabase
        .from("attendance")
        .select("id,member_id,attendance_date,check_in_time,method,notes")
        .eq("gym_id", profile.gym_id)
        .eq("attendance_date", selectedDate)
        .order("check_in_time", { ascending: false }),
    ]);

    if (m.error) setError(m.error.message);
    else setMembers(m.data || []);

    if (a.error) setError(a.error.message);
    else setRecords(a.data || []);

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function checkIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const { error: insertError } = await supabase
      .from("attendance")
      .insert({
        gym_id: gymId,
        member_id: memberId,
        attendance_date: today(),
        check_in_time: new Date().toISOString(),
        method: "manual",
        notes: notes || null,
      });

    if (insertError) {
      setError(insertError.message);
    } else {
      setSuccess("Member checked in successfully!");
      setMemberId("");
      setNotes("");
      setDate(today());
      await loadData(today());
    }

    setSaving(false);
  }

  async function deleteRecord(id: string) {
    if (!confirm("Delete this attendance record?")) return;

    const { error: deleteError } = await supabase
      .from("attendance")
      .delete()
      .eq("id", id)
      .eq("gym_id", gymId);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setSuccess("Attendance record deleted.");
      await loadData();
    }
  }

  const memberMap = new Map(members.map(m => [m.id, m]));

  return (
    <main className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-slate-500">
          GYM MANAGEMENT
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">
          Attendance
        </h1>
        <p className="mt-2 text-slate-600">
          Manage daily member check-ins.
        </p>
      </div>

      <form
        onSubmit={checkIn}
        className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm"
      >
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <CalendarCheck size={20} /> Member Check-in
        </h2>

        <label className="block text-sm font-medium text-slate-600">
          Select member
          <select
            required
            value={memberId}
            onChange={e => setMemberId(e.target.value)}
            className="mt-1 w-full rounded-lg border p-3 text-base text-slate-900"
          >
            <option value="">Choose a member</option>
            {members.map(m => (
              <option key={m.id} value={m.id}>
                {m.full_name}{m.phone ? ` — ${m.phone}` : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-slate-600">
          Session note (optional)
          <select
            value={notes}
            onChange={e => setNotes(e.target.value)}
            className="mt-1 w-full rounded-lg border p-3 text-base text-slate-900"
          >
            <option value="">Select session note</option>
            <option value="Morning Workout">Morning Workout</option>
            <option value="Evening Session">Evening Session</option>
            <option value="Leg Day">Leg Day</option>
            <option value="Chest Day">Chest Day</option>
            <option value="Personal Training">Personal Training</option>
            <option value="Regular Gym Visit">Regular Gym Visit</option>
            <option value="Cardio">Cardio</option>
            <option value="Other">Other</option>
          </select>
        </label>

        <button
          disabled={saving || !memberId}
          className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          {saving ? "Checking in..." : "Check in member"}
        </button>

        {!members.length && !loading && (
          <p className="text-sm text-amber-700">
            Add a member first.
          </p>
        )}
      </form>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {success}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
          <div>
            <h2 className="text-lg font-bold">Attendance Records</h2>
            <p className="text-sm text-slate-500">
              {records.length} records
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="date"
              value={date}
              onChange={e => {
                setDate(e.target.value);
                loadData(e.target.value);
              }}
              className="rounded-lg border p-2"
            />

            <button
              type="button"
              onClick={() => loadData()}
              className="rounded-lg border p-2"
            >
              <RefreshCw size={18} />
            </button>
          </div>
        </div>

        {loading ? (
          <p className="p-6 text-slate-500">Loading...</p>
        ) : records.length === 0 ? (
          <p className="p-8 text-center text-slate-500">
            No attendance records for this date.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-3">Member</th>
                  <th className="px-5 py-3">Check-in</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Notes</th>
                  <th className="px-5 py-3">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {records.map(r => (
                  <tr key={r.id}>
                    <td className="px-5 py-4 font-medium">
                      {memberMap.get(r.member_id)?.full_name || "Member"}
                    </td>

                    <td className="px-5 py-4">
                      {new Date(r.check_in_time).toLocaleTimeString(
                        "en-PK",
                        { hour: "2-digit", minute: "2-digit" }
                      )}
                    </td>

                    <td className="px-5 py-4 capitalize">
                      {r.method}
                    </td>

                    <td className="px-5 py-4">
                      {r.notes || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => deleteRecord(r.id)}
                        className="text-red-600"
                        aria-label="Delete record"
                      >
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
