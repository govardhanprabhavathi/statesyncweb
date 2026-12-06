"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { z } from "zod";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/hooks/useAuth";
import { ApiClientError } from "@/lib/api";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function getSafeRedirect(raw: string | null): string {
  if (!raw) return "/dashboard";
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return "/dashboard";
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isAuthenticated, isLoading } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const redirectTarget = getSafeRedirect(searchParams.get("redirect"));

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(redirectTarget);
    }
  }, [isLoading, isAuthenticated, redirectTarget, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values);
      router.replace(redirectTarget);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
      } else {
        setServerError("Unable to sign in right now. Please try again.");
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fa] text-[#111827] flex flex-col justify-between px-6 py-8">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-[#4b5565] hover:text-[#111827]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Back to home
        </Link>
      </div>

      <div className="mx-auto w-full max-w-md my-8">
        <div className="rounded-2xl border border-[#111827]/[0.09] bg-white p-8 shadow-[0_8px_24px_rgba(17,24,39,0.06)]">
          <div className="mb-6">
            <BrandLogo href="/" variant="light" />
            <h1 className="mt-6 text-2xl font-medium tracking-[-0.02em] text-[#111827]">
              Sign in to StateSync Studio
            </h1>
            <p className="mt-1.5 text-sm text-[#4b5565]">
              Open your workspace console and resume your latest session
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#dc2626]/20 bg-[#dc2626]/5 px-3.5 py-3 text-sm text-[#dc2626]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="alex@company.com"
              error={errors.email?.message}
              {...register("email")}
            />

            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              allowPasswordToggle
              error={errors.password?.message}
              {...register("password")}
            />

            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-[#2563eb] hover:text-[#1d4ed8]"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
            >
              {isSubmitting ? "Signing in" : "Sign in"}
            </Button>
          </form>

          <div className="mt-6 border-t border-[#111827]/[0.08] pt-5 text-center text-sm text-[#4b5565]">
            No account yet?{" "}
            <Link
              href="/register"
              className="font-medium text-[#2563eb] hover:text-[#1d4ed8]"
            >
              Create an account
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md text-center text-xs text-[#6b7487]">
        StateSync Studio &middot; HttpOnly JWT authentication
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f5f7fa] flex items-center justify-center px-6">
          <div className="h-96 w-full max-w-md rounded-2xl border border-[#111827]/[0.08] bg-white" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
