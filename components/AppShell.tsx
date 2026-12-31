"use client";

import { useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { createClient } from "@/utils/supabase/client";

type GymBranding = { name: string; logoUrl: string | null };

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [gym, setGym] = useState<GymBranding>({ name: "GymPilot", logoUrl: null });
  const [loadingGym, setLoadingGym] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function loadGymBranding() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;
      setSignedIn(!!user);

      if (!user) {
        setLoadingGym(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("gym_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!active || !profile?.gym_id) {
        setLoadingGym(false);
        return;
      }

      const [{ data: details }, { data: gymRecord }] = await Promise.all([
        supabase
          .from("gym_details")
          .select("gym_name,logo_url")
          .eq("gym_id", profile.gym_id)
          .maybeSingle(),
        supabase
          .from("gyms")
          .select("name")
          .eq("id", profile.gym_id)
          .maybeSingle(),
      ]);

      if (!active) return;
      setGym({
        name: details?.gym_name?.trim() || gymRecord?.name?.trim() || "My Gym",
        logoUrl: details?.logo_url?.trim() || null,
      });
      setLoadingGym(false);
    }

    loadGymBranding();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      loadGymBranding();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <div className="min-h-screen">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="lg:ps-64">
        <Topbar
          onMenuClick={() => setMenuOpen(true)}
          gymName={gym.name}
          logoUrl={gym.logoUrl}
          loading={loadingGym}
          signedIn={signedIn}
        />
        <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
