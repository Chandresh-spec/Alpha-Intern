"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  X,
} from "lucide-react";
import { authService } from "@/services/auth";
import { ApiError } from "@/lib/api-client";
import { AUTH_ME_KEY } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const emailSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

const passwordLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type EmailValues = z.infer<typeof emailSchema>;
type PasswordLoginValues = z.infer<typeof passwordLoginSchema>;

function extractApiError(err: unknown, fallback: string): string {
  if (!(err instanceof ApiError)) return fallback;
  if (err.retryAfter) {
    return `Too many requests. Please wait ${err.retryAfter}s before trying again.`;
  }
  const details = err.details as Record<string, unknown> | undefined;
  if (details && typeof details === "object") {
    for (const val of Object.values(details)) {
      if (Array.isArray(val) && val.length > 0 && typeof val[0] === "string") {
        return val[0];
      }
      if (typeof val === "string" && val.trim()) {
        return val;
      }
    }
  }
  return err.message || fallback;
}

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function LoginModal({ open, onClose, onSuccess }: LoginModalProps) {
  const queryClient = useQueryClient();

  const [mode, setMode] = useState<"otp" | "password">("otp");
  const [step, setStep] = useState<1 | 2>(1);
  const [targetEmail, setTargetEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpSubmitting, setOtpSubmitting] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [resending, setResending] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showRegisterLink, setShowRegisterLink] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const emailForm = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  const passwordForm = useForm<PasswordLoginValues>({
    resolver: zodResolver(passwordLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (!open) return;
    authService.getCsrf().catch(() => {});
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  if (!open) return null;

  const otpCode = otpDigits.join("");

  const resetModalErrors = () => {
    setServerError(null);
    setShowRegisterLink(false);
    setUnverifiedEmail(null);
  };

  const handleClose = () => {
    resetModalErrors();
    onClose();
  };

  const completeLogin = (user: unknown) => {
    queryClient.setQueryData(AUTH_ME_KEY, user);
    queryClient.invalidateQueries({
      predicate: (query) => query.queryKey[0] !== "auth",
    });
    setStep(1);
    setOtpDigits(["", "", "", "", "", ""]);
    resetModalErrors();
    onClose();
    if (onSuccess) onSuccess();
  };

  const handleSendOtp = async (values: EmailValues) => {
    resetModalErrors();
    const normalized = values.email.trim().toLowerCase();
    try {
      const res = await authService.sendLoginOtp({ email: normalized });
      setTargetEmail(normalized);
      setOtpDigits(["", "", "", "", "", ""]);
      setCooldownSeconds(res.resend_cooldown || 60);
      setStep(2);
      setTimeout(() => otpInputRefs.current[0]?.focus(), 80);
    } catch (err) {
      const msg = extractApiError(err, "Unable to send verification code.");
      setServerError(msg);
      if (
        msg.toLowerCase().includes("not found") ||
        (err instanceof ApiError && err.status === 404)
      ) {
        setShowRegisterLink(true);
      } else if (msg.toLowerCase().includes("verify your email")) {
        setUnverifiedEmail(normalized);
      }
    }
  };

  const handleOtpDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...otpDigits];
      next[index] = "";
      setOtpDigits(next);
      return;
    }
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setOtpDigits(next);
      otpInputRefs.current[Math.min(chars.length, 5)]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);
    if (index < 5) otpInputRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (otpDigits[index]) {
        const next = [...otpDigits];
        next[index] = "";
        setOtpDigits(next);
      } else if (index > 0) {
        const next = [...otpDigits];
        next[index - 1] = "";
        setOtpDigits(next);
        otpInputRefs.current[index - 1]?.focus();
      }
      e.preventDefault();
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((ch, idx) => {
      next[idx] = ch;
    });
    setOtpDigits(next);
    otpInputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.length !== 6) {
      setServerError("Please enter all 6 digits.");
      return;
    }
    resetModalErrors();
    setOtpSubmitting(true);
    try {
      const res = await authService.verifyLoginOtp({
        email: targetEmail,
        otp: otpCode,
      });
      completeLogin(res.user);
    } catch (err) {
      setServerError(extractApiError(err, "Invalid or expired verification code."));
    } finally {
      setOtpSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!targetEmail || cooldownSeconds > 0) return;
    resetModalErrors();
    setResending(true);
    try {
      const res = await authService.sendLoginOtp({ email: targetEmail });
      setCooldownSeconds(res.resend_cooldown || 60);
    } catch (err) {
      if (err instanceof ApiError && err.retryAfter) {
        setCooldownSeconds(err.retryAfter);
      }
      setServerError(extractApiError(err, "Could not resend OTP."));
    } finally {
      setResending(false);
    }
  };

  const handlePasswordLogin = async (values: PasswordLoginValues) => {
    resetModalErrors();
    try {
      const res = await authService.login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      completeLogin(res.user);
    } catch (err) {
      const msg = extractApiError(err, "Unable to sign in.");
      setServerError(msg);
      if (msg.toLowerCase().includes("verify your email")) {
        setUnverifiedEmail(values.email);
      }
    }
  };

  const fieldClass =
    "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#1152F3] focus:outline-none focus:ring-2 focus:ring-[#1152F3]/15";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to Alpha Intern"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-[420px] rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-[0_24px_60px_rgba(15,23,42,0.18)] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close login modal"
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Brand Mark */}
        <div className="mb-4 flex items-center gap-2">
          <svg viewBox="0 0 36 36" className="h-8 w-8 shrink-0" fill="none" aria-hidden="true">
            <path d="M18 3L5 32H11.2L18 16.2L24.8 32H31L18 3Z" fill="#1152F3" />
            <path d="M13 24H21.5L19.5 29H11L13 24Z" fill="#1152F3" />
            <circle cx="27" cy="10" r="3" fill="#1152F3" />
          </svg>
          <span className="text-sm font-extrabold tracking-tight text-slate-900">
            ALPHA <span className="text-[#1152F3]">INTERN</span>
          </span>
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          {mode === "otp" && step === 2 ? "Verify your OTP" : "Get Started"}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {mode === "otp"
            ? step === 1
              ? "Enter your email to receive a 6-digit login code."
              : `Enter the code sent to ${targetEmail}.`
            : "Sign in with your email and password."}
        </p>

        {serverError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            <div>{serverError}</div>
            {showRegisterLink && (
              <Link
                href="/register"
                onClick={handleClose}
                className="mt-1.5 inline-block font-semibold text-[#1152F3] underline"
              >
                Register first →
              </Link>
            )}
            {unverifiedEmail && (
              <Link
                href={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}
                onClick={handleClose}
                className="mt-1.5 inline-block font-semibold text-[#1152F3] underline"
              >
                Verify your email now →
              </Link>
            )}
          </div>
        )}

        {/* OTP STEP 1: EMAIL */}
        {mode === "otp" && step === 1 && (
          <form onSubmit={emailForm.handleSubmit(handleSendOtp)} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="modal-login-email"
                className="mb-1.5 block text-[13px] font-semibold text-slate-800"
              >
                Enter your email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="modal-login-email"
                  type="email"
                  autoFocus
                  placeholder="your@email.com"
                  className={cn(fieldClass, "pl-10")}
                  {...emailForm.register("email")}
                />
              </div>
              {emailForm.formState.errors.email && (
                <p className="mt-1 text-xs text-red-600">
                  {emailForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={emailForm.formState.isSubmitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1152F3] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B41D1] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {emailForm.formState.isSubmitting ? "Sending OTP..." : "Continue"}
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center gap-2 pt-1 text-[13px] text-slate-500">
              <button
                type="button"
                onClick={() => {
                  resetModalErrors();
                  setMode("password");
                }}
                className="text-xs font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900"
              >
                Sign in with password instead
              </button>
              <span>
                New here?{" "}
                <Link
                  href="/register"
                  onClick={handleClose}
                  className="font-semibold text-[#1152F3] hover:underline"
                >
                  Create an account
                </Link>
              </span>
            </div>
          </form>
        )}

        {/* OTP STEP 2: VERIFY RIGHT IN THE SAME MODAL */}
        {mode === "otp" && step === 2 && (
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-5">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-[13px] font-semibold text-slate-800">
                  6-Digit Login OTP
                </label>
                <button
                  type="button"
                  onClick={() => {
                    resetModalErrors();
                    setStep(1);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1152F3] hover:underline"
                >
                  <ArrowLeft className="h-3 w-3" /> Change email
                </button>
              </div>

              <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                {[0, 1, 2].map((idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpInputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    aria-label={`OTP digit ${idx + 1}`}
                    value={otpDigits[idx]}
                    onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    onPaste={handleOtpPaste}
                    className={cn(
                      "h-12 w-full max-w-[48px] rounded-xl border text-center text-lg font-bold text-slate-900 transition focus:border-[#1152F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1152F3]/20",
                      otpDigits[idx]
                        ? "border-[#1152F3]/50 bg-blue-50/30"
                        : "border-slate-200 bg-slate-50/60",
                    )}
                  />
                ))}
                <span className="px-0.5 text-lg font-bold text-slate-300" aria-hidden="true">
                  ·
                </span>
                {[3, 4, 5].map((idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpInputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    aria-label={`OTP digit ${idx + 1}`}
                    value={otpDigits[idx]}
                    onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    onPaste={handleOtpPaste}
                    className={cn(
                      "h-12 w-full max-w-[48px] rounded-xl border text-center text-lg font-bold text-slate-900 transition focus:border-[#1152F3] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1152F3]/20",
                      otpDigits[idx]
                        ? "border-[#1152F3]/50 bg-blue-50/30"
                        : "border-slate-200 bg-slate-50/60",
                    )}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={otpSubmitting || otpCode.length !== 6}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1152F3] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B41D1] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {otpSubmitting ? "Verifying..." : "Verify & Sign in"}
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              {cooldownSeconds > 0 ? (
                <span>Resend code in {cooldownSeconds}s</span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resending}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#1152F3] hover:underline"
                >
                  <RefreshCw className={cn("h-3 w-3", resending && "animate-spin")} />
                  {resending ? "Sending..." : "Resend OTP"}
                </button>
              )}
              <span className="text-[11px] text-slate-400">
                Dev OTP: <code>celery_worker</code> logs
              </span>
            </div>
          </form>
        )}

        {/* PASSWORD FALLBACK */}
        {mode === "password" && (
          <form
            onSubmit={passwordForm.handleSubmit(handlePasswordLogin)}
            className="mt-5 space-y-4"
          >
            <div>
              <label
                htmlFor="modal-pw-email"
                className="mb-1.5 block text-[13px] font-semibold text-slate-800"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="modal-pw-email"
                  type="email"
                  autoFocus
                  placeholder="your@email.com"
                  className={cn(fieldClass, "pl-10")}
                  {...passwordForm.register("email")}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="modal-pw-password"
                  className="text-[13px] font-semibold text-slate-800"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  onClick={handleClose}
                  className="text-xs font-medium text-[#1152F3] hover:underline"
                >
                  Forgot?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="modal-pw-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  className={cn(fieldClass, "pl-10 pr-10")}
                  {...passwordForm.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={passwordForm.formState.isSubmitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1152F3] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B41D1] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {passwordForm.formState.isSubmitting ? "Signing in..." : "Sign in"}
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                resetModalErrors();
                setMode("otp");
                setStep(1);
              }}
              className="w-full text-center text-xs font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900"
            >
              Sign in with Email OTP instead
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
