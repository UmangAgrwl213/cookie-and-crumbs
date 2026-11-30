"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { LogIn, Sparkles, UserPlus, X } from "lucide-react";
import { Button } from "@/components/atoms/Button";

const DISMISS_KEY = "cc_login_prompt_dismissed";

const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
const hasValidClerk =
  (clerkKey.startsWith("pk_test_") || clerkKey.startsWith("pk_live_")) &&
  !clerkKey.includes("placeholder");

function PromptDialog({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to Cookie & Crumbs"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-[#FAF4EA] p-7 shadow-2xl animate-fade-in">
        <button
          type="button"
          onClick={onDismiss}
          className="absolute right-4 top-4 rounded-md p-1.5 text-muted-foreground hover:bg-[#F3E8D6] hover:text-foreground transition-colors"
          aria-label="Continue as guest"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#B8823D]/30 bg-[#F3E8D6] px-3 py-1 text-xs font-medium text-[#8F631F] mb-4">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          100% Eggless Artisanal Bakery
        </div>

        <h2 className="font-display text-3xl font-medium text-[#2A1B14]">
          Welcome to Cookie &amp; Crumbs
        </h2>
        <p className="mt-2 text-sm text-[#4A3226] leading-relaxed">
          Sign in with Google or email to save your delivery addresses, dietary preferences, and
          track your fresh-baked orders.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <Button
            asChild
            size="lg"
            onClick={onDismiss}
            className="w-full bg-[#B8823D] hover:bg-[#8F631F] text-white"
          >
            <Link href="/sign-in">
              <LogIn className="h-4 w-4 mr-2" aria-hidden="true" />
              Sign In / Continue with Google
            </Link>
          </Button>

          <Button
            asChild
            size="lg"
            variant="outline"
            onClick={onDismiss}
            className="w-full border-[#2A1B14]/20 bg-white/80 hover:bg-[#F3E8D6]"
          >
            <Link href="/sign-up">
              <UserPlus className="h-4 w-4 mr-2" aria-hidden="true" />
              Create an Account
            </Link>
          </Button>

          <button
            type="button"
            onClick={onDismiss}
            className="mt-1 text-center text-xs font-medium text-muted-foreground hover:text-foreground underline underline-offset-4 py-1.5"
          >
            Continue as Guest
          </button>
        </div>
      </div>
    </div>
  );
}

function ClerkLoginPrompt() {
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isLoaded || isSignedIn) return;
    if (pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up")) return;
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // ignore storage errors
    }
    setOpen(true);
  }, [isLoaded, isSignedIn, pathname]);

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
    setOpen(false);
  };

  if (!open || !isLoaded || isSignedIn) return null;
  return <PromptDialog onDismiss={dismiss} />;
}

function GuestLoginPrompt() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up")) return;
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // ignore
    }
    setOpen(true);
  }, [pathname]);

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
    setOpen(false);
  };

  if (!open) return null;
  return <PromptDialog onDismiss={dismiss} />;
}

export function LoginPromptModal() {
  return hasValidClerk ? <ClerkLoginPrompt /> : <GuestLoginPrompt />;
}
