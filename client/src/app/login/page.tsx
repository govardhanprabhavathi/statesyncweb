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
import { GrainyShimmerShape } from "@/components/ui/GrainyShimmerShape";
import { Input } from "@/components/ui/Input";
import { AuthPageSkeleton } from "@/components/ui/Skeleton";
import {
  DARK_SHIMMER_PILL_SURFACE,
  MetallicShimmerLayers,
} from "@/components/ui/MetallicShimmer";
import { useAuth } from "@/hooks/useAuth";
import { ApiClientError } from "@/lib/api";
import { cn } from "@/lib/utils";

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
    <div className="relative overflow-hidden min-h-screen bg-black text-white flex flex-col justify-between px-4 sm:px-6 py-6 sm:py-8">
      <GrainyShimmerShape variant="hero-arcs" palette="cyan" />
      <div className="relative z-10 mx-auto w-full max-w-md">
        <Link
          href="/"
          className={cn(
            "inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-[11px] sm:text-xs font-medium text-white/75",
            DARK_SHIMMER_PILL_SURFACE
          )}
        >
          <MetallicShimmerLayers compact />
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          Back
        </Link>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md my-6 sm:my-8">
        <div className="rounded-[28px] sm:rounded-[34px] border border-white/[0.14] bg-[#080a0f]/80 p-5 sm:p-8 backdrop-blur-2xl shadow-[0_32px_90px_rgba(0,0,0,0.85)] ring-1 ring-inset ring-white/[0.06]">
          <div className="mb-6">
            <BrandLogo href="/" variant="dark" />
            <h1 className="mt-6 font-reference-serif text-3xl sm:text-[34px] leading-[1.04] font-normal tracking-[-0.025em] text-white">
              Sign in to your workspace
            </h1>
            <p className="mt-1.5 text-sm text-white/60">
              Restore your live session and cross-device progress
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#e5484d]/30 bg-[#e5484d]/10 px-3.5 py-3 text-sm text-[#ff6b70]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              surface="dark"
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@studio.com"
              error={errors.email?.message}
              {...register("email")}
            />

            <Input
              surface="dark"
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
                className="text-xs font-medium text-white/60 hover:text-white"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="dark-primary"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
            >
              {isSubmitting ? "Signing in" : "Sign in"}
            </Button>
          </form>

          <div className="mt-6 border-t border-white/[0.1] pt-5 text-center text-sm text-white/60">
            No account yet?{" "}
            <Link
              href="/register"
              className="font-medium text-white underline underline-offset-4 hover:text-[#3b9eff]"
            >
              Create an account
            </Link>
          </div>
        </div>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md text-center font-mono text-xs text-white/40">
        StateSync Studio &middot; HttpOnly JWT sessions
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthPageSkeleton />}>
      <LoginFormContent />
    </Suspense>
  );
}
