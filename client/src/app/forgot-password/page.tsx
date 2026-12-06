"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ApiClientError } from "@/lib/api";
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
    <div className="min-h-screen bg-[#f5f7fa] text-[#111827] flex flex-col justify-between px-6 py-8">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-sm text-[#4b5565] hover:text-[#111827]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Back to sign in
        </Link>
      </div>

      <div className="mx-auto w-full max-w-md my-8">
        <div className="rounded-2xl border border-[#111827]/[0.09] bg-white p-8 shadow-[0_8px_24px_rgba(17,24,39,0.06)]">
          <BrandLogo href="/" variant="light" />
          <h1 className="mt-6 text-2xl font-medium tracking-[-0.02em] text-[#111827]">
            Reset your password
          </h1>
          <p className="mt-1.5 text-sm text-[#4b5565]">
            Recover access to your StateSync Studio account
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#dc2626]/20 bg-[#dc2626]/5 px-3.5 py-3 text-sm text-[#dc2626]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          {info && step === "reset" && (
            <div className="mt-5 rounded-lg border border-[#111827]/[0.08] bg-[#f5f7fa] px-3.5 py-3 text-xs text-[#4b5565]">
              {info}
            </div>
          )}

          {step === "request" && (
            <form onSubmit={handleRequestToken} className="mt-6 space-y-4">
              <Input
                label="Account email address"
                type="email"
                required
                placeholder="alex@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button
                type="submit"
                variant="primary"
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
                label="Reset token"
                type="text"
                required
                placeholder="Paste your reset token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
              <Input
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
                variant="primary"
                size="lg"
                className="w-full"
                isLoading={isLoading}
              >
                Update password
              </Button>
            </form>
          )}

          {step === "done" && (
            <div className="mt-6 rounded-xl border border-[#16a34a]/20 bg-[#16a34a]/5 p-5 text-center space-y-3">
              <CheckCircle2 className="h-6 w-6 text-[#16a34a] mx-auto" strokeWidth={1.5} />
              <p className="text-sm font-medium text-[#111827]">
                Password updated
              </p>
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#111827] px-5 text-sm font-medium text-white hover:bg-[#1f2937]"
              >
                Sign in with new password
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-md text-center text-xs text-[#6b7487]">
        StateSync Studio
      </div>
    </div>
  );
}
