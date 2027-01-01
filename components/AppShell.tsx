
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { createClient } from "@/utils/supabase/client";

type GymBranding = {
  name: string;
  gymCode: string | null;
  logoUrl: string | null;
};

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [gym, setGym] = useState<GymBranding>({
    name: "GymPilot",
    gymCode: null,
    logoUrl: null,
  });
  const [loadingGym, setLoadingGym] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [subscriptionOk, setSubscriptionOk] = useState(true);
  const [subscriptionStatus, setSubscriptionStatus] = useState("inactive");
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function loadGymBranding() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      setSignedIn(!!user);

      if (!user) {
        setLoadingGym(false);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("gym_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!active) return;

      if (profileError || !profile?.gym_id) {
        console.error("Gym profile loading error:", profileError);
        setLoadingGym(false);
        setSubscriptionOk(true);
        if (pathname !== "/setup-gym") {
          router.replace("/setup-gym");
        }
        return;
      }

      const [
        { data: details },
        { data: gymRecord, error: gymError },
        { data: sub },
      ] = await Promise.all([
        supabase
          .from("gym_details")
          .select("gym_name,logo_url")
          .eq("gym_id", profile.gym_id)
          .maybeSingle(),

        supabase
          .from("gyms")
          .select("name,gym_code")
          .eq("id", profile.gym_id)
          .maybeSingle(),

        supabase
          .from("gym_subscriptions")
          .select("status,expires_at")
          .eq("gym_id", profile.gym_id)
          .maybeSingle(),
      ]);

      if (!active) return;

      if (gymError) {
        console.error("Gym ID loading error:", gymError);
      }

      setGym({
        name:
          details?.gym_name?.trim() ||
          gymRecord?.name?.trim() ||
          "My Gym",
        gymCode: gymRecord?.gym_code
          ? String(gymRecord.gym_code)
          : null,
        logoUrl: details?.logo_url?.trim() || null,
      });

      const isActive =
        sub?.status === "active" &&
        !!sub.expires_at &&
        new Date(sub.expires_at).getTime() > Date.now();

      setSubscriptionStatus(
        isActive ? "active" : sub?.status || "inactive"
      );

      setSubscriptionOk(
        isActive ||
          user.email?.toLowerCase() === "growwithahmad5@gmail.com"
      );

      setLoadingGym(false);
    }

    loadGymBranding();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadGymBranding();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [pathname, router]);

  if (pathname.startsWith("/check-in/")) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen">
      <Sidebar
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <div className="lg:ps-64">
        <Topbar
          onMenuClick={() => setMenuOpen(true)}
          gymName={gym.name}
          gymCode={gym.gymCode}
          logoUrl={gym.logoUrl}
          loading={loadingGym}
          signedIn={signedIn}
        />

        <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
          {signedIn &&
          !loadingGym &&
          !subscriptionOk &&
          pathname !== "/subscription" &&
          !pathname.startsWith("/platform-admin") ? (
            <section className="mx-auto mt-12 max-w-xl rounded-3xl border border-[#c8ff00]/20 bg-[#171b14] p-8 text-center text-white">
              <p className="text-xs font-black uppercase tracking-widest text-[#c8ff00]">
                GYMPILOT BILLING
              </p>

              <h1 className="mt-4 text-3xl font-black">
                {subscriptionStatus === "pending"
                  ? "Payment under review"
                  : "Subscription required"}
              </h1>

              <p className="mt-3 text-sm text-white/60">
                Rs. 4,000 gives your gym 30 days of access.
                Renew to keep your workspace active.
              </p>

              <Link
                href="/subscription"
                className="mt-6 inline-flex rounded-xl bg-[#c8ff00] px-6 py-3 text-sm font-black text-[#11150b]"
              >
                Manage subscription
              </Link>
            </section>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
