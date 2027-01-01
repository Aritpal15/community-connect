import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to manage volunteer applications or community drives.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-20 md:px-8">
          <div className="editorial-skeleton h-80 w-full rounded-[4px]" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
