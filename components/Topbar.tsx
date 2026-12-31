import { Menu, Dumbbell } from "lucide-react";

type Props = {
  onMenuClick: () => void;
  gymName: string;
  logoUrl: string | null;
  loading: boolean;
  signedIn: boolean;
};

export default function Topbar({ onMenuClick, gymName, logoUrl, loading, signedIn }: Props) {
  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-slate-800 bg-ink px-4 text-white sm:px-6">
      <button onClick={onMenuClick} className="p-2 lg:hidden" aria-label="Open menu">
        <Menu size={22} />
      </button>
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/10 bg-white/10">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <Dumbbell size={20} className="text-white" />
          )}
        </span>
        <p className="truncate font-semibold">
          {loading ? "Loading gym..." : gymName}
        </p>
      </div>
      <span className="ms-auto rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/80">
        {signedIn ? "Owner workspace" : "Not signed in"}
      </span>
    </header>
  );
}
