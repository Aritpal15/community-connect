import { Suspense } from "react";
import type { Metadata } from "next";
import { SignupForm } from "@/features/auth/SignupForm";

export const metadata: Metadata = {
  title: "Sign up",
  description:
    "Create a volunteer or organizer account on Community Connect.",
};

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-20 md:px-8">
          <div className="editorial-skeleton h-96 w-full rounded-[4px]" />
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}
