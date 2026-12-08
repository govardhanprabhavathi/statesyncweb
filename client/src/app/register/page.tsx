"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, Check } from "lucide-react";
import { z } from "zod";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { GrainyShimmerShape } from "@/components/ui/GrainyShimmerShape";
import { Input } from "@/components/ui/Input";
import {
  DARK_SHIMMER_PILL_SURFACE,
  MetallicShimmerLayers,
} from "@/components/ui/MetallicShimmer";
import { useAuth } from "@/hooks/useAuth";
import { ApiClientError } from "@/lib/api";
import { cn } from "@/lib/utils";

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(80, "Full name cannot exceed 80 characters"),
    email: z
      .string()
      .trim()
      .email("Please enter a valid email address")
      .max(254, "Email address is too long"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password cannot exceed 128 characters")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[a-z]/, "Include at least one lowercase letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerUser, isAuthenticated, isLoading } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const passwordValue = useWatch({ control, name: "password", defaultValue: "" });

  const passwordChecks = [
    { label: "8+ characters", met: passwordValue.length >= 8 },
    { label: "Uppercase", met: /[A-Z]/.test(passwordValue) },
    { label: "Lowercase", met: /[a-z]/.test(passwordValue) },
    { label: "Number", met: /[0-9]/.test(passwordValue) },
  ];

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isLoading, isAuthenticated, router]);

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      router.replace("/dashboard");
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.details?.length) {
          for (const detail of error.details) {
            if (
              detail.field === "name" ||
              detail.field === "email" ||
              detail.field === "password"
            ) {
              setError(detail.field, { message: detail.message });
            }
          }
        }
        setServerError(error.message);
      } else {
        setServerError("Unable to create account right now. Please try again.");
      }
    }
  };

  return (
    <div className="relative overflow-hidden min-h-screen bg-black text-white flex flex-col justify-between px-4 sm:px-6 py-6 sm:py-8">
      <GrainyShimmerShape variant="rising-waves" palette="cyan" />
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
              Create your account
            </h1>
            <p className="mt-1.5 text-sm text-white/60">
              Start building resilient workspaces in StateSync Studio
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
              label="Full name"
              type="text"
              autoComplete="name"
              placeholder="Alex Morgan"
              error={errors.name?.message}
              {...register("name")}
            />

            <Input
              surface="dark"
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@studio.com"
              error={errors.email?.message}
              {...register("email")}
            />

            <div className="space-y-2">
              <Input
                surface="dark"
                label="Password"
                type="password"
                autoComplete="new-password"
                placeholder="Create a password"
                allowPasswordToggle
                error={errors.password?.message}
                {...register("password")}
              />
              <ul
                aria-label="Password requirements"
                className="grid grid-cols-2 gap-1.5 pt-1"
              >
                {passwordChecks.map((rule) => (
                  <li
                    key={rule.label}
                    className={cn(
                      "flex items-center gap-1.5 text-xs",
                      rule.met ? "text-[#4cc38a] font-medium" : "text-white/45"
                    )}
                  >
                    <Check
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        rule.met ? "text-[#4cc38a]" : "text-white/25"
                      )}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    {rule.label}
                  </li>
                ))}
              </ul>
            </div>

            <Input
              surface="dark"
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              allowPasswordToggle
              error={errors.confirmPassword?.message}
              {...register("confirmPassword")}
            />

            <Button
              type="submit"
              variant="dark-primary"
              size="lg"
              className="w-full mt-2"
              isLoading={isSubmitting}
            >
              {isSubmitting ? "Creating account" : "Create account"}
            </Button>
          </form>

          <div className="mt-6 border-t border-white/[0.1] pt-5 text-center text-sm text-white/60">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-white underline underline-offset-4 hover:text-[#3b9eff]"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md text-center font-mono text-xs text-white/40">
        StateSync Studio &middot; Bcrypt password storage
      </div>
    </div>
  );
}
