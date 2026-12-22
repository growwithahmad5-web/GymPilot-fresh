import Link from "next/link";
import { Dumbbell, X } from "lucide-react";
import { navItems } from "@/lib/navigation";

type Props = { open: boolean; onClose: () => void };

export default function Sidebar({ open, onClose }: Props) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-20 bg-black/50 lg:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed inset-y-0 start-0 z-30 w-64 overflow-y-auto bg-ink p-4 text-white transition-all lg:visible lg:translate-x-0 rtl:lg:translate-x-0 ${
          open ? "visible translate-x-0" : "invisible -translate-x-full rtl:translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-plate text-ink">
              <Dumbbell size={22} />
            </span>
            <span className="text-2xl font-bold">GymPilot</span>
          </div>
          <button onClick={onClose} className="p-2 lg:hidden" aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map(({ label, icon: Icon, href }) =>
            href ? (
              <Link
                key={label}
                href={href}
                onClick={onClose}
                aria-current="page"
                className="flex items-center gap-3 rounded-lg bg-brand px-3 py-2.5 font-semibold"
              >
                <Icon size={18} />
                {label}
              </Link>
            ) : (
              <span
                key={label}
                aria-disabled="true"
                className="flex cursor-not-allowed items-center gap-3 px-3 py-2.5 text-white/50"
              >
                <Icon size={18} />
                {label}
                <span className="ms-auto text-xs">Soon</span>
              </span>
            )
          )}
        </nav>
      </aside>
    </>
  );
}
