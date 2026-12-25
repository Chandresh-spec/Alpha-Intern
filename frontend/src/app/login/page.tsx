"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Menu,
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

function AlphaInternLogo() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" fill="none" aria-hidden="true">
        <path d="M18 3L5 32H11.2L18 16.2L24.8 32H31L18 3Z" fill="#1152F3" />
        <path d="M13 24H21.5L19.5 29H11L13 24Z" fill="#1152F3" />
        <circle cx="27" cy="10" r="3" fill="#1152F3" />
      </svg>
      <div className="leading-none">
        <div className="text-[15px] font-extrabold tracking-tight text-slate-900">ALPHA</div>
        <div className="text-[11px] font-extrabold tracking-widest text-[#1152F3]">INTERN</div>
      </div>
    </Link>
  );
}

export default function LoginPage() {
  const router = useRouter();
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
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    authService.getCsrf().catch(() => {});
  }, []);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (!noticeText) return;
    const timer = setTimeout(() => setNoticeText(null), 4000);
    return () => clearTimeout(timer);
  }, [noticeText]);

  const emailForm = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  const passwordForm = useForm<PasswordLoginValues>({
    resolver: zodResolver(passwordLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  const otpCode = otpDigits.join("");

  const handleSendOtp = async (values: EmailValues) => {
    setServerError(null);
    setShowRegisterLink(false);
    setUnverifiedEmail(null);
    const normalized = values.email.trim().toLowerCase();
    try {
      const res = await authService.sendLoginOtp({ email: normalized });
      setTargetEmail(normalized);
      setOtpDigits(["", "", "", "", "", ""]);
      setCooldownSeconds(res.resend_cooldown || 60);
      setStep(2);
      setNoticeText("Code sent");
      setTimeout(() => otpInputRefs.current[0]?.focus(), 80);
    } catch (err) {
      const msg = extractApiError(err, "Unable to send verification code.");
      setServerError(msg);
      if (msg.toLowerCase().includes("not found") || (err instanceof ApiError && err.status === 404)) {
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
    setServerError(null);
    setOtpSubmitting(true);
    try {
      const res = await authService.verifyLoginOtp({
        email: targetEmail,
        otp: otpCode,
      });
      queryClient.setQueryData(AUTH_ME_KEY, res.user);
      router.push("/dashboard");
    } catch (err) {
      setServerError(extractApiError(err, "Invalid or expired verification code."));
    } finally {
      setOtpSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!targetEmail || cooldownSeconds > 0) return;
    setServerError(null);
    setResending(true);
    try {
      const res = await authService.sendLoginOtp({ email: targetEmail });
      setCooldownSeconds(res.resend_cooldown || 60);
      setNoticeText("Code sent");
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
    setServerError(null);
    setShowRegisterLink(false);
    setUnverifiedEmail(null);
    try {
      const res = await authService.login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      queryClient.setQueryData(AUTH_ME_KEY, res.user);
      router.push("/dashboard");
    } catch (err) {
      const message = extractApiError(err, "Unable to sign in.");
      setServerError(message);
      if (message.toLowerCase().includes("verify your email")) {
        setUnverifiedEmail(values.email);
      }
    }
  };

  const fieldClass =
    "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#1152F3] focus:outline-none focus:ring-2 focus:ring-[#1152F3]/15";

  const navItems = [
    { href: "/subjects/dsa", label: "DSA Sheet" },
    { href: "/subjects", label: "Core CS" },
    { href: "/roadmaps", label: "Roadmaps" },
    { href: "/practice", label: "Practice" },
    { href: "/bookmarks", label: "Bookmarks" },
    { href: "/dashboard", label: "Dashboard" },
  ];

  const activeIllustration =
    mode === "otp" && step === 2 ? "/images/register-step2.png" : "/images/register-step1.png";

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#FDFDFC] text-slate-900">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-100/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-amber-100/70 blur-3xl"
      />

      {/* Responsive Header */}
      <header className="relative z-20 border-b border-slate-100/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <AlphaInternLogo />

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-[13.5px] font-medium text-slate-600 transition hover:text-[#1152F3]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/register"
              className="rounded-lg border border-[#1152F3]/50 bg-white px-4 py-1.5 text-[13.5px] font-semibold text-[#1152F3] transition hover:bg-blue-50"
            >
              Sign up
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-3 lg:hidden">
            <div className="mx-auto grid max-w-6xl grid-cols-2 gap-2 sm:grid-cols-3">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1152F3]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Main Split Canvas */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Login Card */}
          <div className="relative mx-auto w-full max-w-md lg:col-span-5">
            <svg
              aria-hidden="true"
              viewBox="0 0 40 36"
              className="pointer-events-none -mb-3 -ml-3 hidden h-8 w-8 text-amber-400 sm:block"
              fill="none"
            >
              <path d="M18 32L14 14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <path d="M26 28L34 14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <path d="M10 34L2 25" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>

            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.06)] sm:p-8">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Log in to Alpha Intern
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                {mode === "otp"
                  ? step === 1
                    ? "Enter your email to receive a one-time sign-in code."
                    : `Enter the 6-digit code sent to ${targetEmail}.`
                  : "Continue your placement preparation journey."}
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
                      className="mt-1.5 inline-block font-semibold text-[#1152F3] underline"
                    >
                      Register first →
                    </Link>
                  )}
                  {unverifiedEmail && (
                    <Link
                      href={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}
                      className="mt-1.5 inline-block font-semibold text-[#1152F3] underline"
                    >
                      Verify your email now →
                    </Link>
                  )}
                </div>
              )}

              {/* OTP MODE — STEP 1: EMAIL */}
              {mode === "otp" && step === 1 && (
                <form onSubmit={emailForm.handleSubmit(handleSendOtp)} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-1.5 block text-[13px] font-semibold text-slate-800"
                    >
                      Enter your email
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="login-email"
                        type="email"
                        autoFocus
                        placeholder="your@email.com"
                        className={cn(fieldClass, "pl-10")}
                        {...emailForm.register("email")}
                      />
                    </div>
                    {emailForm.formState.errors.email && (
                      <p className="mt-1.5 text-xs text-red-600">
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

                  <div className="flex flex-col items-center gap-2 pt-2 text-[13px] text-slate-500">
                    <button
                      type="button"
                      onClick={() => {
                        setServerError(null);
                        setShowRegisterLink(false);
                        setMode("password");
                      }}
                      className="text-xs font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900"
                    >
                      Sign in with password instead
                    </button>
                    <span>
                      Don&apos;t have an account?{" "}
                      <Link href="/register" className="font-semibold text-[#1152F3] hover:underline">
                        Sign up
                      </Link>
                    </span>
                  </div>
                </form>
              )}

              {/* OTP MODE — STEP 2: SPLIT 3·3 OTP BOXES */}
              {mode === "otp" && step === 2 && (
                <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5">
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label className="text-[13px] font-semibold text-slate-800">
                        6-Digit Login OTP
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setServerError(null);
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
                    {otpSubmitting ? "Signing in..." : "Verify & Sign in"}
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

              {/* PASSWORD MODE (OPTIONAL FALLBACK) */}
              {mode === "password" && (
                <form
                  onSubmit={passwordForm.handleSubmit(handlePasswordLogin)}
                  className="mt-6 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="pw-email"
                      className="mb-1.5 block text-[13px] font-semibold text-slate-800"
                    >
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="pw-email"
                        type="email"
                        placeholder="your@email.com"
                        className={cn(fieldClass, "pl-10")}
                        {...passwordForm.register("email")}
                      />
                    </div>
                    {passwordForm.formState.errors.email && (
                      <p className="mt-1 text-xs text-red-600">
                        {passwordForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="pw-password" className="text-[13px] font-semibold text-slate-800">
                        Password
                      </label>
                      <Link
                        href="/forgot-password"
                        className="text-xs font-medium text-[#1152F3] hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="pw-password"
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
                    {passwordForm.formState.errors.password && (
                      <p className="mt-1 text-xs text-red-600">
                        {passwordForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={passwordForm.formState.isSubmitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1152F3] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B41D1] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {passwordForm.formState.isSubmitting ? "Signing in..." : "Sign in"}
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <div className="flex flex-col items-center gap-2 pt-2 text-[13px] text-slate-500">
                    <button
                      type="button"
                      onClick={() => {
                        setServerError(null);
                        setUnverifiedEmail(null);
                        setMode("otp");
                        setStep(1);
                      }}
                      className="text-xs font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900"
                    >
                      Sign in with Email OTP instead
                    </button>
                    <span>
                      Don&apos;t have an account?{" "}
                      <Link href="/register" className="font-semibold text-[#1152F3] hover:underline">
                        Sign up
                      </Link>
                    </span>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Right Showcase Column */}
          <div className="flex flex-col items-center text-center lg:col-span-7">
            <div className="hidden max-w-xl lg:block">
              <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 xl:text-[38px]">
                Your structured path
                <br />
                to a{" "}
                <span className="relative inline-block text-[#1152F3]">
                  better placement
                  <svg
                    viewBox="0 0 220 14"
                    className="absolute -bottom-1.5 left-0 w-full text-amber-300"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 10C58 3 145 2 217 8"
                      stroke="currentColor"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
                Learn, practice and track your progress with curated resources and roadmaps.
              </p>
            </div>

            <div className="mt-2 inline-flex items-center rounded-full border border-slate-800 bg-[#FACC15] px-4 py-1.5 text-sm font-bold text-slate-900 shadow-[2px_3px_0_#0F172A] lg:mt-6">
              {mode === "otp" && step === 2 ? `Code sent to ${targetEmail}` : "Welcome back!"}
            </div>

            <div className="mt-3 w-full max-w-[340px] sm:max-w-[420px] lg:max-w-[480px]">
              <Image
                src={activeIllustration}
                alt="Alpha Intern student learning with DSA, DBMS, Networks, and System Design"
                width={480}
                height={330}
                priority
                unoptimized
                className="mx-auto h-auto w-full object-contain"
              />
            </div>
          </div>
        </div>
      </main>

      {noticeText && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white">
            <Check className="h-3 w-3 stroke-[3]" />
          </span>
          <span>{noticeText}</span>
        </div>
      )}
    </div>
  );
}
