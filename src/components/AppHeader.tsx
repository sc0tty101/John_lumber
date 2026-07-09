import Link from "next/link";
import { signOut } from "@/lib/auth";
import { Logo } from "@/components/Logo";

export function AppHeader({ active }: { active: "home" | "history" }) {
  return (
    <header className="pixel-border-sm bg-panel mx-3 mt-3 sm:mx-6 sm:mt-6 flex items-center justify-between px-3 py-2.5 sm:px-4">
      <Link href="/" className="shrink-0">
        <Logo size={26} />
      </Link>

      <nav className="flex items-center gap-2 pixel-font text-[9px] sm:text-[10px]">
        <Link
          href="/"
          className={`px-2 py-1.5 pixel-border-sm ${
            active === "home"
              ? "bg-forest-700 text-cream-50"
              : "bg-cream-100 text-ink"
          }`}
        >
          HOME
        </Link>
        <Link
          href="/history"
          className={`px-2 py-1.5 pixel-border-sm ${
            active === "history"
              ? "bg-forest-700 text-cream-50"
              : "bg-cream-100 text-ink"
          }`}
        >
          LOG
        </Link>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/sign-in" });
          }}
        >
          <button
            type="submit"
            className="px-2 py-1.5 pixel-border-sm bg-flannel-500 text-cream-50"
          >
            OUT
          </button>
        </form>
      </nav>
    </header>
  );
}
