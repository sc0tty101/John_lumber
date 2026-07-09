import { redirect } from "next/navigation";
import { auth, signIn } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { PixelPanel } from "@/components/PixelPanel";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const session = await auth();
  const { callbackUrl } = await searchParams;

  if (session?.user) {
    redirect(callbackUrl ?? "/");
  }

  return (
    <main className="flex-1 flex flex-col items-center justify-center gap-8 px-4 py-12">
      <div className="scale-125 sm:scale-150">
        <Logo size={40} />
      </div>

      <PixelPanel className="max-w-sm w-full flex flex-col items-center gap-4 text-center">
        <p className="text-sm text-ink/80">
          Tap in when you arrive, tap out when you leave. John keeps count so you don&apos;t
          have to.
        </p>

        <form
          className="w-full"
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: callbackUrl ?? "/" });
          }}
        >
          <button
            type="submit"
            className="pixel-border-sm w-full bg-forest-700 text-cream-50 pixel-font text-[10px] sm:text-xs px-4 py-3.5 flex items-center justify-center gap-2"
          >
            <span aria-hidden>🪓</span>
            SIGN IN WITH GOOGLE
          </button>
        </form>
      </PixelPanel>
    </main>
  );
}
