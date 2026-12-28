"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export default function SetupGymPage() {
  const router = useRouter();
  const supabase = createClient();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const { error: registerError } = await supabase.rpc(
      "register_gym",
      {
        gym_name: name,
        gym_phone: phone || null,
        gym_email: email || null,
        gym_address: address || null,
      }
    );

    if (registerError) {
      setError(registerError.message);
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg space-y-5 rounded-2xl border border-slate-700 bg-slate-900 p-8"
      >
        <h1 className="text-3xl font-bold text-white">
          Set Up Your Gym
        </h1>

        <p className="text-slate-400">
          Enter your gym details to get started.
        </p>

        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Gym Name"
          className="w-full rounded-lg bg-slate-800 p-3 text-white"
        />

        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone Number"
          className="w-full rounded-lg bg-slate-800 p-3 text-white"
        />

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Gym Email"
          className="w-full rounded-lg bg-slate-800 p-3 text-white"
        />

        <textarea
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Gym Address"
          className="w-full rounded-lg bg-slate-800 p-3 text-white"
        />

        {error && (
          <p className="text-sm text-red-400">{error}</p>
        )}

        <button
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Creating Gym..." : "Create My Gym"}
        </button>
      </form>
    </main>
  );
}
