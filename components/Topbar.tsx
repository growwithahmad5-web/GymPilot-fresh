import { Menu } from "lucide-react";

export default function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
      <button onClick={onMenuClick} className="p-2 lg:hidden" aria-label="Open menu">
        <Menu size={22} />
      </button>
      <p className="font-semibold">Sample Gym</p>
      <span className="ms-auto rounded-full bg-plate/20 px-3 py-1 text-sm font-medium">
        Preview, not signed in
      </span>
    </header>
  );
}
