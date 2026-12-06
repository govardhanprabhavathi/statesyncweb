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
import { Input } from "@/components/ui/Input";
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
    { label: "Uppercase letter", met: /[A-Z]/.test(passwordValue) },
    { label: "Lowercase letter", met: /[a-z]/.test(passwordValue) },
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
              Create your account
            </h1>
            <p className="mt-1.5 text-sm text-[#4b5565]">
              Set up your cross-device workspace in StateSync Studio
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
              label="Full name"
              type="text"
              autoComplete="name"
              placeholder="Alex Morgan"
              error={errors.name?.message}
              {...register("name")}
            />

            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="alex@company.com"
              error={errors.email?.message}
              {...register("email")}
            />

            <div className="space-y-2">
              <Input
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
                      rule.met ? "text-[#16a34a] font-medium" : "text-[#6b7487]"
                    )}
                  >
                    <Check
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        rule.met ? "text-[#16a34a]" : "text-[#cbd5e1]"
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
              variant="primary"
              size="lg"
              className="w-full mt-2"
              isLoading={isSubmitting}
            >
              {isSubmitting ? "Creating account" : "Create account"}
            </Button>
          </form>

          <div className="mt-6 border-t border-[#111827]/[0.08] pt-5 text-center text-sm text-[#4b5565]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-[#2563eb] hover:text-[#1d4ed8]"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md text-center text-xs text-[#6b7487]">
        StateSync Studio &middot; Bcrypt password storage
      </div>
    </div>
  );
}
