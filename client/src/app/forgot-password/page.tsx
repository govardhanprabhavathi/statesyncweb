"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound } from "lucide-react";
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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to sign in
        </Link>
      </div>

      <div className="mx-auto w-full max-w-md my-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm">
          <BrandLogo href="/" variant="light" />
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-950">
            Reset your password
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Recover access to your StateSync Studio account safely.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && step === "reset" && (
            <div className="mt-5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3 text-xs text-blue-800">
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
                Request Reset Token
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
                placeholder="Min 8 chars, uppercase, lowercase, number"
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
                <KeyRound className="h-4 w-4" />
                Update Password
              </Button>
            </form>
          )}

          {step === "done" && (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-3">
              <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
              <p className="text-sm font-semibold text-emerald-950">
                Password updated successfully
              </p>
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-blue-600 px-5 text-sm font-medium text-white hover:bg-blue-700"
              >
                Sign in with new password
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-md text-center text-xs text-slate-500">
        StateSync Studio &middot; Your workspace. Your progress. Anywhere.
      </div>
    </div>
  );
}
