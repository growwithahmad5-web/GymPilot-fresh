
"use client";

import { useState } from "react";
import { useParams } from "next/navigation";

export default function CheckInPage() {
  const params = useParams();
  const gymId = params.gymId as string;

  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleCheckIn(e: React.FormEvent) {
    e.preventDefault();

    if (!name.trim()) {
      setMessage("Please enter your name.");
      return;
    }

    setLoading(true);
    setMessage("");
    setSuccess(false);

    try {
      const response = await fetch("/api/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gymId,
          fullName: name.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Check-in failed.");
      }

      setSuccess(true);
      setMessage("Attendance submitted successfully!");
      setName("");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl">
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-3xl text-white">
            G
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            GymPilot
          </h1>

          <p className="mt-2 text-slate-500">
            Member Attendance
          </p>
        </div>

        <form onSubmit={handleCheckIn} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Enter Your Full Name
            </label>

            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              required
              className="w-full rounded-xl border border-slate-300 p-4 text-slate-900 outline-none focus:border-blue-600"
            />
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">
              Check-in time
            </p>
            <p className="mt-1 font-semibold text-slate-800">
              Recorded automatically
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || !name.trim()}
            className="w-full rounded-xl bg-blue-600 p-4 font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Done – Check In"}
          </button>
        </form>

        {message && (
          <p
            className={`mt-5 rounded-xl p-3 text-center text-sm font-medium ${
              success
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {message}
          </p>
        )}

        <p className="mt-7 text-center text-xs text-slate-400">
          Powered by GymPilot
        </p>
      </div>
    </main>
  );
}

