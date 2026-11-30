import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { Button } from "@/components/atoms/Button";

const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
const hasValidClerk =
  (clerkKey.startsWith("pk_test_") || clerkKey.startsWith("pk_live_")) &&
  !clerkKey.includes("placeholder");

export default function SignInPage() {
  return (
    <div className="container-tight py-16 flex flex-col items-center justify-center min-h-[65vh]">
      {hasValidClerk ? (
        <SignIn
          path="/sign-in"
          routing="path"
          signUpUrl="/sign-up"
          forceRedirectUrl="/account"
        />
      ) : (
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm text-center space-y-4">
          <h1 className="font-display text-3xl font-medium">Sign In</h1>
          <p className="text-sm text-muted-foreground">
            Authentication (Email + Google Sign-In) uses Clerk. Add your real{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
            </code>{" "}
            and{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              CLERK_SECRET_KEY
            </code>{" "}
            in <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">.env.local</code>{" "}
            to enable login.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Button asChild>
              <Link href="/account">Preview Account Page</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/">Back Home</Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
