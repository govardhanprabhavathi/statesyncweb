"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { GrainyShimmerShape } from "@/components/ui/GrainyShimmerShape";
import { Input } from "@/components/ui/Input";
import {
  DARK_SHIMMER_PILL_SURFACE,
  MetallicShimmerLayers,
} from "@/components/ui/MetallicShimmer";
import { ApiClientError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { authService } from "@/services/authService";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleRequestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setIsLoading(true);
    try {
      const res = await authService.forgotPassword(email);
      setInfo(res.message);
      if (res.devResetToken) {
        setToken(res.devResetToken);
      }
      setStep("reset");
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Unable to process request"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await authService.resetPassword({ email, token, newPassword });
      setStep("done");
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Unable to reset password"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden min-h-screen bg-black text-white flex flex-col justify-between px-4 sm:px-6 py-6 sm:py-8">
      <GrainyShimmerShape variant="orb" palette="violet-cyan" />
      <div className="relative z-10 mx-auto w-full max-w-md">
        <Link
          href="/login"
          className={cn(
            "inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-[11px] sm:text-xs font-medium text-white/75",
            DARK_SHIMMER_PILL_SURFACE
          )}
        >
          <MetallicShimmerLayers compact />
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          Back to sign in
        </Link>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md my-6 sm:my-8">
        <div className="rounded-[28px] sm:rounded-[34px] border border-white/[0.14] bg-[#080a0f]/80 p-5 sm:p-8 backdrop-blur-2xl shadow-[0_32px_90px_rgba(0,0,0,0.85)] ring-1 ring-inset ring-white/[0.06]">
          <BrandLogo href="/" variant="dark" />
          <h1 className="mt-6 font-reference-serif text-3xl sm:text-[34px] leading-[1.04] font-normal tracking-[-0.025em] text-white">
            Reset your password
          </h1>
          <p className="mt-1.5 text-sm text-white/60">
            Recover access to your StateSync Studio account
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#e5484d]/30 bg-[#e5484d]/10 px-3.5 py-3 text-sm text-[#ff6b70]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          {info && step === "reset" && (
            <div className="mt-5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3.5 py-3 text-xs text-white/70">
              {info}
            </div>
          )}

          {step === "request" && (
            <form onSubmit={handleRequestToken} className="mt-6 space-y-4">
              <Input
                surface="dark"
                label="Account email address"
                type="email"
                required
                placeholder="you@studio.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button
                type="submit"
                variant="dark-primary"
                size="lg"
                className="w-full"
                isLoading={isLoading}
              >
                Request reset token
              </Button>
            </form>
          )}

          {step === "reset" && (
            <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
              <Input
                surface="dark"
                label="Reset token"
                type="text"
                required
                placeholder="Paste your reset token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
              <Input
                surface="dark"
                label="New password"
                type="password"
                required
                allowPasswordToggle
                placeholder="8+ chars, uppercase, lowercase, number"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Button
                type="submit"
                variant="dark-primary"
                size="lg"
                className="w-full"
                isLoading={isLoading}
              >
                Update password
              </Button>
            </form>
          )}

          {step === "done" && (
            <div className="mt-6 rounded-2xl border border-[#4cc38a]/25 bg-[#4cc38a]/10 p-5 text-center space-y-3">
              <CheckCircle2 className="h-6 w-6 text-[#4cc38a] mx-auto" strokeWidth={1.5} />
              <p className="text-sm font-medium text-white">
                Password updated
              </p>
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center whitespace-nowrap shrink-0 rounded-full bg-white px-5 sm:px-6 text-xs sm:text-sm font-medium text-[#0a0a0a] hover:bg-[#ededed] transition-colors duration-150"
              >
                Sign in with new password
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md text-center font-mono text-xs text-white/40">
        StateSync Studio
      </div>
    </div>
  );
}
