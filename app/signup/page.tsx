import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Sign up — Kyro",
};

export default function SignupPage() {
  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-bg">
      <Suspense>
        <AuthForm mode="signup" />
      </Suspense>
    </main>
  );
}
