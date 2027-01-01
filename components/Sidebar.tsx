"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Dumbbell, X } from "lucide-react";
import { navItems } from "@/lib/navigation";

type Props = { open: boolean; onClose: () => void };

export default function Sidebar({ open, onClose }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      setLoggingOut(false);
      window.alert("Logout failed: " + error.message);
      return;
    }
    onClose();
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-20 bg-black/70 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed inset-y-0 start-0 z-30 w-64 overflow-y-auto border-e border-white/10 bg-[#0b0e0a] p-4 text-white shadow-2xl transition-all lg:visible lg:translate-x-0 rtl:lg:translate-x-0 ${
          open ? "visible translate-x-0" : "invisible -translate-x-full rtl:translate-x-full"
        }`}
      >
        <div className="mb-9 flex items-center justify-between px-1 pt-2">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-[#c8ff00] text-[#10130b] shadow-[0_0_24px_rgba(200,255,0,.18)]">
              <Dumbbell size={23} strokeWidth={2.8} />
            </span>
            <span>
              <span className="block text-xl font-black tracking-tight text-white">GYMPILOT</span>
              <span className="block text-[9px] font-bold tracking-[.28em] text-[#c8ff00]">GYM MANAGEMENT</span>
            </span>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-white/60 hover:bg-white/10 lg:hidden" aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.24em] text-white/35">Workspace</p>
        <nav className="space-y-1">
          {navItems.map(({ label, icon: Icon, href }) => {
            const active = !!href && (pathname === href || (href !== "/" && pathname.startsWith(href + "/")));
            return href ? (
              <Link
                key={label}
                href={href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-xl border px-3 py-3 text-[13px] font-semibold transition-all ${
                  active
                    ? "border-[#c8ff00]/25 bg-[#c8ff00] text-[#11150b] shadow-[0_8px_28px_rgba(200,255,0,.12)]"
                    : "border-transparent text-white/65 hover:border-white/10 hover:bg-white/[.06] hover:text-white"
                }`}
              >
                <Icon size={18} strokeWidth={active ? 2.6 : 2} />
                {label}
              </Link>
            ) : (
              <span
                key={label}
                aria-disabled="true"
                className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium text-white/30"
              >
                <Icon size={18} />
                {label}
                <span className="ms-auto rounded-md border border-white/10 px-1.5 py-0.5 text-[9px] uppercase tracking-wider">Soon</span>
              </span>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="mt-5 flex w-full items-center gap-3 rounded-xl border border-red-500/20 px-3 py-3 text-left text-[13px] font-bold text-red-300 transition hover:border-red-400/40 hover:bg-red-500/10 disabled:opacity-50"
        >
          <span aria-hidden="true">↪</span>
          {loggingOut ? "Logging out..." : "Logout"}
        </button>

        <div className="mt-6 rounded-2xl border border-[#c8ff00]/15 bg-gradient-to-br from-[#c8ff00]/10 to-transparent p-4">
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c8ff00]">Train smarter</p>
          <p className="mt-2 text-sm font-semibold leading-5 text-white">Your gym, one powerful workspace.</p>
          <p className="mt-1 text-xs leading-5 text-white/45">Members, attendance and payments in one place.</p>
        </div>
      </aside>
    </>
  );
}
