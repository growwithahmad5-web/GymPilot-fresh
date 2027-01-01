
import { Menu, Dumbbell } from "lucide-react";

type Props = {
  onMenuClick: () => void;
  gymName: string;
  gymCode: string | null;
  logoUrl: string | null;
  loading: boolean;
  signedIn: boolean;
};

export default function Topbar({
  onMenuClick,
  gymName,
  gymCode,
  logoUrl,
  loading,
  signedIn,
}: Props) {
  return (
    <header className="sticky top-0 z-10 flex min-h-[76px] items-center gap-3 border-b border-white/[.08] bg-[#10130f]/90 px-4 text-white backdrop-blur-xl sm:px-6">
      <button
        onClick={onMenuClick}
        className="rounded-xl border border-white/10 p-2.5 text-white/70 hover:bg-white/10 lg:hidden"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#c8ff00]/20 bg-[#c8ff00]/[.08]">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <Dumbbell
              size={19}
              className="text-[#c8ff00]"
            />
          )}
        </span>

        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <p className="truncate text-sm font-bold tracking-wide text-white">
              {loading ? "Loading gym..." : gymName}
            </p>

            {!loading && gymCode && (
              <span className="shrink-0 rounded-md border border-[#c8ff00]/20 bg-[#c8ff00]/[.08] px-2 py-1 text-[10px] font-extrabold tracking-wider text-[#c8ff00]">
                ID: {gymCode}
              </span>
            )}

            {!loading && signedIn && !gymCode && (
              <span className="text-[10px] text-red-400">
                ID unavailable
              </span>
            )}
          </div>

          <p className="text-[9px] font-bold uppercase tracking-[.22em] text-white/35">
            Gym workspace
          </p>
        </div>
      </div>

      <span className="ms-auto flex shrink-0 items-center gap-2 rounded-full border border-[#c8ff00]/15 bg-[#c8ff00]/[.06] px-3 py-2 text-[10px] font-bold uppercase tracking-[.12em] text-[#c8ff00]">
        <span
          className={`size-1.5 rounded-full ${
            signedIn
              ? "bg-[#c8ff00] shadow-[0_0_9px_#c8ff00]"
              : "bg-white/30"
          }`}
        />
        {signedIn ? "Workspace active" : "Not signed in"}
      </span>
    </header>
  );
}
