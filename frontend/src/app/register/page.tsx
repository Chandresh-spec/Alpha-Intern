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
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LocateFixed,
  Mail,
  MapPin,
  Menu,
  Phone,
  RefreshCw,
  X,
} from "lucide-react";
import { authService } from "@/services/auth";
import { AUTH_ME_KEY } from "@/hooks/useAuth";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type Step = 1 | 2 | 3 | 4 | 5 | 6;

const TOTAL_STEPS = 6;
const REG_CACHE_KEY = "alpha_intern_register_cache_v2";
const REG_CACHE_TTL_MS = 15 * 60 * 1000;

const STEP_LABELS: Record<Step, string> = {
  1: "Verify Email",
  2: "Enter OTP",
  3: "Phone & Name",
  4: "College",
  5: "Education",
  6: "Location & Password",
};

const EDUCATION_LEVELS = [
  "B.Tech / B.E.",
  "B.Sc / BCA",
  "M.Tech / M.E.",
  "MCA / M.Sc",
  "Diploma",
  "Working Professional",
  "High School / Other",
] as const;

const TARGET_ROLES = [
  "SDE-1 / Software Engineer",
  "Backend Engineer",
  "Frontend / Full Stack Developer",
  "Software Engineer Intern",
  "Data Scientist / ML Engineer",
  "DevOps / Cloud Engineer",
] as const;

const emailSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

function normalizePhoneInput(raw?: string): string {
  if (!raw) return "";
  const cleaned = raw.replace(/[\s\-()]/g, "").trim();
  if (!cleaned) return "";
  if (/^[6-9]\d{9}$/.test(cleaned)) return `+91${cleaned}`;
  return cleaned;
}

const profileCompleteSchema = z
  .object({
    first_name: z.string().trim().min(1, "First name is required").max(75),
    last_name: z.string().trim().min(1, "Last name is required").max(75),
    phone_number: z
      .string()
      .trim()
      .optional()
      .refine((v) => {
        if (!v) return true;
        const normalized = normalizePhoneInput(v);
        return /^\+[1-9]\d{7,14}$/.test(normalized);
      }, "Enter a valid 10-digit mobile number or +country code (e.g. +919876543210)"),
    college: z.string().trim().min(2, "College / University is required").max(150),
    current_education: z.string().trim().min(2, "Select your current education").max(120),
    degree_branch: z.string().trim().max(120).optional(),
    graduation_year: z.coerce
      .number({ invalid_type_error: "Enter a valid graduation year" })
      .int()
      .min(2005, "Year must be 2005 or later")
      .max(2035, "Year must be 2035 or earlier"),
    target_role: z.string().trim().max(120).optional(),
    address: z.string().trim().min(3, "Address is required").max(255),
    city: z.string().trim().min(2, "City is required").max(80),
    state: z.string().trim().min(2, "State is required").max(80),
    pincode: z.string().trim().max(20).optional(),
    password: z.string().min(8, "Password must be at least 8 characters").max(128),
    confirm_password: z.string().min(8, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

type EmailValues = z.infer<typeof emailSchema>;
type ProfileCompleteValues = z.infer<typeof profileCompleteSchema>;

interface RegistrationDraftCache {
  step: Step;
  verifiedEmail: string;
  verificationToken: string;
  cooldownUntil: number;
  savedAt: number;
  draft: Partial<Omit<ProfileCompleteValues, "password" | "confirm_password">>;
}

function readRegistrationCache(): RegistrationDraftCache | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(REG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RegistrationDraftCache;
    if (!parsed.savedAt || Date.now() - parsed.savedAt > REG_CACHE_TTL_MS) {
      window.sessionStorage.removeItem(REG_CACHE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeRegistrationCache(payload: RegistrationDraftCache): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(REG_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function clearRegistrationCache(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(REG_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function extractApiError(err: unknown, fallback: string): string {
  if (!(err instanceof ApiError)) return fallback;
  if (err.retryAfter) {
    return `Too many requests. Please wait ${err.retryAfter}s before trying again.`;
  }
  const details = err.details as Record<string, unknown> | undefined;
  if (details && typeof details === "object") {
    for (const [field, val] of Object.entries(details)) {
      if (Array.isArray(val) && val.length > 0 && typeof val[0] === "string") {
        return field === "detail" ? val[0] : `${field.replace(/_/g, " ")}: ${val[0]}`;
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

export default function RegisterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<Step>(1);
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpSubmitting, setOtpSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [alreadyRegisteredHint, setAlreadyRegisteredHint] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [resending, setResending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);

  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const cooldownUntilRef = useRef<number>(0);

  const emailForm = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  const profileForm = useForm<ProfileCompleteValues>({
    resolver: zodResolver(profileCompleteSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      phone_number: "",
      college: "",
      current_education: "B.Tech / B.E.",
      degree_branch: "",
      graduation_year: 2027,
      target_role: "SDE-1 / Software Engineer",
      address: "",
      city: "",
      state: "",
      pincode: "",
      password: "",
      confirm_password: "",
    },
  });

  useEffect(() => {
    authService.getCsrf().catch(() => {});

    const cached = readRegistrationCache();
    if (cached && cached.verifiedEmail) {
      setVerifiedEmail(cached.verifiedEmail);
      emailForm.setValue("email", cached.verifiedEmail);
      if (cached.verificationToken) {
        setVerificationToken(cached.verificationToken);
      }
      if (cached.step >= 3 && cached.verificationToken) {
        setStep(cached.step);
      } else if (cached.step === 2) {
        setStep(2);
      }
      if (cached.cooldownUntil > Date.now()) {
        cooldownUntilRef.current = cached.cooldownUntil;
        setCooldownSeconds(Math.ceil((cached.cooldownUntil - Date.now()) / 1000));
      }
      if (cached.draft) {
        profileForm.reset({
          ...profileForm.getValues(),
          ...cached.draft,
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist non-sensitive onboarding draft in sessionStorage (never stores passwords)
  useEffect(() => {
    const sub = profileForm.watch((values) => {
      if (!verifiedEmail) return;
      writeRegistrationCache({
        step,
        verifiedEmail,
        verificationToken,
        cooldownUntil: cooldownUntilRef.current,
        savedAt: Date.now(),
        draft: {
          first_name: values.first_name || "",
          last_name: values.last_name || "",
          phone_number: values.phone_number || "",
          college: values.college || "",
          current_education: values.current_education || "B.Tech / B.E.",
          degree_branch: values.degree_branch || "",
          graduation_year: values.graduation_year || 2027,
          target_role: values.target_role || "SDE-1 / Software Engineer",
          address: values.address || "",
          city: values.city || "",
          state: values.state || "",
          pincode: values.pincode || "",
        },
      });
    });
    return () => sub.unsubscribe();
  }, [profileForm, step, verifiedEmail, verificationToken]);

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

  const syncCacheState = (nextStep: Step, email: string, token: string, nextCooldownSec: number) => {
    const until =
      nextCooldownSec > 0 ? Date.now() + nextCooldownSec * 1000 : cooldownUntilRef.current;
    cooldownUntilRef.current = until;
    const vals = profileForm.getValues();
    writeRegistrationCache({
      step: nextStep,
      verifiedEmail: email,
      verificationToken: token,
      cooldownUntil: until,
      savedAt: Date.now(),
      draft: {
        first_name: vals.first_name,
        last_name: vals.last_name,
        phone_number: vals.phone_number,
        college: vals.college,
        current_education: vals.current_education,
        degree_branch: vals.degree_branch,
        graduation_year: vals.graduation_year,
        target_role: vals.target_role,
        address: vals.address,
        city: vals.city,
        state: vals.state,
        pincode: vals.pincode,
      },
    });
  };

  const goToStep = (nextStep: Step) => {
    setServerError(null);
    setStep(nextStep);
    syncCacheState(nextStep, verifiedEmail, verificationToken, cooldownSeconds);
  };

  const otpCode = otpDigits.join("");

  const handleSendEmailOtp = async (values: EmailValues) => {
    setServerError(null);
    setAlreadyRegisteredHint(false);
    const normalized = values.email.trim().toLowerCase();
    try {
      const res = await authService.sendRegisterOtp({ email: normalized });
      const cd = res.resend_cooldown || 60;
      setVerifiedEmail(normalized);
      setVerificationToken("");
      setCooldownSeconds(cd);
      setOtpDigits(["", "", "", "", "", ""]);
      setStep(2);
      syncCacheState(2, normalized, "", cd);
      setNoticeText("Code sent");
      setTimeout(() => otpInputRefs.current[0]?.focus(), 80);
    } catch (err) {
      const msg = extractApiError(err, "Could not send verification code.");
      setServerError(msg);
      if (msg.toLowerCase().includes("unable to register")) {
        setAlreadyRegisteredHint(true);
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
    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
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
      const res = await authService.verifyRegisterOtp({
        email: verifiedEmail,
        otp: otpCode,
      });
      setVerificationToken(res.verification_token);
      setStep(3);
      syncCacheState(3, verifiedEmail, res.verification_token, cooldownSeconds);
      setNoticeText("Email verified");
    } catch (err) {
      setServerError(extractApiError(err, "Invalid or expired verification code."));
    } finally {
      setOtpSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!verifiedEmail || cooldownSeconds > 0) return;
    setServerError(null);
    setResending(true);
    try {
      const res = await authService.sendRegisterOtp({ email: verifiedEmail });
      const cd = res.resend_cooldown || 60;
      setCooldownSeconds(cd);
      syncCacheState(2, verifiedEmail, "", cd);
      setNoticeText("Code sent");
    } catch (err) {
      if (err instanceof ApiError && err.retryAfter) {
        setCooldownSeconds(err.retryAfter);
      }
      setServerError(extractApiError(err, "Could not resend code."));
    } finally {
      setResending(false);
    }
  };

  const handleResetToEmailStep = () => {
    setServerError(null);
    setAlreadyRegisteredHint(false);
    setVerificationToken("");
    setOtpDigits(["", "", "", "", "", ""]);
    setLocationStatus(null);
    setStep(1);
    clearRegistrationCache();
  };

  const handleNextFromPhone = async () => {
    const valid = await profileForm.trigger(["phone_number", "first_name", "last_name"]);
    if (!valid) return;
    goToStep(4);
  };

  const handleNextFromCollege = async () => {
    const valid = await profileForm.trigger(["college"]);
    if (!valid) return;
    goToStep(5);
  };

  const handleNextFromEducation = async () => {
    const valid = await profileForm.trigger([
      "current_education",
      "degree_branch",
      "graduation_year",
      "target_role",
    ]);
    if (!valid) return;
    goToStep(6);
  };

  const handleUseCurrentLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationStatus("Location access is not supported by your browser. Please enter manually.");
      return;
    }
    setServerError(null);
    setLocating(true);
    setLocationStatus("Requesting location access...");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}&addressdetails=1`,
            { headers: { Accept: "application/json" } },
          );
          if (!res.ok) {
            throw new Error("Reverse geocoding failed");
          }
          const data = await res.json();
          const addr = (data?.address || {}) as Record<string, string>;
          const streetParts = [
            addr.house_number,
            addr.road,
            addr.neighbourhood || addr.suburb,
            addr.city_district,
          ].filter(Boolean);
          const streetLine =
            streetParts.join(", ") ||
            (typeof data?.display_name === "string"
              ? data.display_name.split(",").slice(0, 3).join(", ").trim()
              : "");
          const city =
            addr.city || addr.town || addr.village || addr.municipality || addr.county || "";
          const state = addr.state || "";
          const pincode = addr.postcode || "";

          if (streetLine) profileForm.setValue("address", streetLine, { shouldValidate: true });
          if (city) profileForm.setValue("city", city, { shouldValidate: true });
          if (state) profileForm.setValue("state", state, { shouldValidate: true });
          if (pincode) profileForm.setValue("pincode", pincode, { shouldValidate: true });

          setLocationStatus("Address auto-filled from your location. You can edit any field.");
          setNoticeText("Location detected");
        } catch {
          setLocationStatus("Could not fetch address details automatically. Please enter manually.");
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationStatus("Location permission denied. Please enter your address manually.");
        } else {
          setLocationStatus("Unable to detect location right now. Please enter manually.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const handleCompleteRegistration = async (values: ProfileCompleteValues) => {
    setServerError(null);
    const detectedTz =
      typeof Intl !== "undefined"
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : "Asia/Kolkata";
    const normalizedPhone = normalizePhoneInput(values.phone_number);
    try {
      const res = await authService.completeRegistration({
        email: verifiedEmail,
        verification_token: verificationToken,
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        phone_number: normalizedPhone || undefined,
        college: values.college.trim(),
        current_education: values.current_education.trim(),
        degree_branch: values.degree_branch?.trim() || "",
        graduation_year: values.graduation_year,
        target_role: values.target_role?.trim() || "",
        address: values.address.trim(),
        city: values.city.trim(),
        state: values.state.trim(),
        pincode: values.pincode?.trim() || "",
        timezone: detectedTz || "Asia/Kolkata",
        password: values.password,
      });
      clearRegistrationCache();
      queryClient.setQueryData(AUTH_ME_KEY, res.user);
      router.push("/dashboard");
    } catch (err) {
      const msg = extractApiError(err, "Could not complete registration.");
      setServerError(msg);
      if (msg.toLowerCase().includes("verification session expired")) {
        setVerificationToken("");
        setStep(2);
      }
    }
  };

  const fieldClass =
    "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#1152F3] focus:outline-none focus:ring-2 focus:ring-[#1152F3]/15";

  const activeIllustration =
    step <= 2
      ? step === 1
        ? "/images/register-step1.png"
        : "/images/register-step2.png"
      : "/images/register-step3.png";

  const navItems = [
    { href: "/subjects/dsa", label: "DSA Sheet" },
    { href: "/subjects", label: "Core CS" },
    { href: "/roadmaps", label: "Roadmaps" },
    { href: "/practice", label: "Practice" },
    { href: "/bookmarks", label: "Bookmarks" },
    { href: "/dashboard", label: "Dashboard" },
  ];

  const speechText =
    step === 1
      ? "Hello! Ready to prep?"
      : step === 2
        ? `Code sent to ${verifiedEmail}`
        : step === 3
          ? "Great! Let's stay connected"
          : step === 4
            ? "Where are you studying?"
            : step === 5
              ? "Personalizing your roadmap!"
              : "Almost there!";

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#FDFDFC] text-slate-900">
      {/* Subtle Pastel Corner Accents */}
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
              href="/login"
              className="rounded-lg border border-[#1152F3]/50 bg-white px-4 py-1.5 text-[13.5px] font-semibold text-[#1152F3] transition hover:bg-blue-50"
            >
              Log in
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

      {/* Main Responsive Split Container */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Compact One-Step-At-A-Time Card */}
          <div
            className={cn(
              "relative mx-auto w-full lg:col-span-5",
              step === 6 ? "max-w-lg" : "max-w-md",
            )}
          >
            {/* Yellow Ray Accent */}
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
              {/* Step Indicator */}
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[11.5px] font-semibold text-[#1152F3]">
                  <span>
                    Step {step} of {TOTAL_STEPS}
                  </span>
                  <span className="text-blue-300">•</span>
                  <span>{STEP_LABELS[step]}</span>
                </div>

                <div className="flex items-center gap-1" aria-hidden="true">
                  {([1, 2, 3, 4, 5, 6] as Step[]).map((idx) => (
                    <span
                      key={idx}
                      className={cn(
                        "h-1.5 rounded-full transition-all",
                        step === idx
                          ? "w-5 bg-[#1152F3]"
                          : step > idx
                            ? "w-1.5 bg-emerald-500"
                            : "w-1.5 bg-slate-200",
                      )}
                    />
                  ))}
                </div>
              </div>

              {serverError && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  <div>{serverError}</div>
                  {alreadyRegisteredHint && (
                    <Link
                      href="/login"
                      className="mt-1.5 inline-block font-semibold text-[#1152F3] underline"
                    >
                      Already registered? Sign in →
                    </Link>
                  )}
                </div>
              )}

              {/* STEP 1: EMAIL */}
              {step === 1 && (
                <>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Sign up for Alpha Intern
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-500">
                    Start your placement preparation journey.
                  </p>

                  <form onSubmit={emailForm.handleSubmit(handleSendEmailOtp)} className="mt-6 space-y-4">
                    <div>
                      <label
                        htmlFor="reg-email"
                        className="mb-1.5 block text-[13px] font-semibold text-slate-800"
                      >
                        Enter your email
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="reg-email"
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
                      {emailForm.formState.isSubmitting ? "Sending code..." : "Continue"}
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="pt-1 text-center text-[13px] text-slate-500">
                      Already have an account?{" "}
                      <Link href="/login" className="font-semibold text-[#1152F3] hover:underline">
                        Log in
                      </Link>
                    </p>
                  </form>
                </>
              )}

              {/* STEP 2: 6-DIGIT SPLIT OTP */}
              {step === 2 && (
                <>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Enter verification code
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-500">
                    We sent a 6-digit OTP to{" "}
                    <span className="font-semibold text-slate-800">{verifiedEmail}</span>.
                  </p>

                  <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5">
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <label className="text-[13px] font-semibold text-slate-800">
                          6-Digit OTP
                        </label>
                        <button
                          type="button"
                          onClick={handleResetToEmailStep}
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
                      {otpSubmitting ? "Verifying..." : "Verify & Continue"}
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
                </>
              )}

              {/* STEP 3: PHONE NUMBER FIRST + NAME */}
              {step === 3 && (
                <>
                  <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    {verifiedEmail}
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    What&apos;s your phone number?
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-500">
                    Add your mobile number and name to set up your Alpha Intern profile.
                  </p>

                  <div className="mt-6 space-y-4">
                    <div>
                      <label
                        htmlFor="phone_number"
                        className="mb-1.5 block text-[13px] font-semibold text-slate-800"
                      >
                        Phone Number (optional)
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="phone_number"
                          type="tel"
                          autoFocus
                          placeholder="9876543210 or +919876543210"
                          className={cn(fieldClass, "pl-10")}
                          {...profileForm.register("phone_number")}
                        />
                      </div>
                      {profileForm.formState.errors.phone_number && (
                        <p className="mt-1 text-xs text-red-600">
                          {profileForm.formState.errors.phone_number.message}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="first_name"
                          className="mb-1 block text-[13px] font-semibold text-slate-800"
                        >
                          First Name *
                        </label>
                        <input
                          id="first_name"
                          placeholder="Aarav"
                          className={fieldClass}
                          {...profileForm.register("first_name")}
                        />
                        {profileForm.formState.errors.first_name && (
                          <p className="mt-1 text-xs text-red-600">
                            {profileForm.formState.errors.first_name.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="last_name"
                          className="mb-1 block text-[13px] font-semibold text-slate-800"
                        >
                          Last Name *
                        </label>
                        <input
                          id="last_name"
                          placeholder="Sharma"
                          className={fieldClass}
                          {...profileForm.register("last_name")}
                        />
                        {profileForm.formState.errors.last_name && (
                          <p className="mt-1 text-xs text-red-600">
                            {profileForm.formState.errors.last_name.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={handleResetToEmailStep}
                        className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextFromPhone}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1152F3] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B41D1]"
                      >
                        Continue
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* STEP 4: COLLEGE / UNIVERSITY */}
              {step === 4 && (
                <>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Which college do you attend?
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-500">
                    Enter your college or university name.
                  </p>

                  <div className="mt-6 space-y-5">
                    <div>
                      <label
                        htmlFor="college"
                        className="mb-1.5 block text-[13px] font-semibold text-slate-800"
                      >
                        College / University *
                      </label>
                      <div className="relative">
                        <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="college"
                          autoFocus
                          placeholder="Canara Engineering College / NIT Surathkal"
                          className={cn(fieldClass, "pl-10")}
                          {...profileForm.register("college")}
                        />
                      </div>
                      {profileForm.formState.errors.college && (
                        <p className="mt-1.5 text-xs text-red-600">
                          {profileForm.formState.errors.college.message}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => goToStep(3)}
                        className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextFromCollege}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1152F3] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B41D1]"
                      >
                        Continue
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* STEP 5: EDUCATION & PLACEMENT ROLE (Image 2) */}
              {step === 5 && (
                <>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Your education &amp; goal
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-500">
                    We&apos;ll tailor your roadmap and practice tracks to match.
                  </p>

                  <div className="mt-6 space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="current_education"
                          className="mb-1 block text-[13px] font-semibold text-slate-800"
                        >
                          Current Education *
                        </label>
                        <select
                          id="current_education"
                          className={fieldClass}
                          {...profileForm.register("current_education")}
                        >
                          {EDUCATION_LEVELS.map((lvl) => (
                            <option key={lvl} value={lvl}>
                              {lvl}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="degree_branch"
                          className="mb-1 block text-[13px] font-semibold text-slate-800"
                        >
                          Branch / Specialization
                        </label>
                        <input
                          id="degree_branch"
                          placeholder="Computer Science & Engineering"
                          className={fieldClass}
                          {...profileForm.register("degree_branch")}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="graduation_year"
                          className="mb-1 block text-[13px] font-semibold text-slate-800"
                        >
                          Graduation Year *
                        </label>
                        <input
                          id="graduation_year"
                          type="number"
                          min={2005}
                          max={2035}
                          placeholder="2027"
                          className={fieldClass}
                          {...profileForm.register("graduation_year")}
                        />
                        {profileForm.formState.errors.graduation_year && (
                          <p className="mt-1 text-xs text-red-600">
                            {profileForm.formState.errors.graduation_year.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="target_role"
                          className="mb-1 block text-[13px] font-semibold text-slate-800"
                        >
                          Target Placement Role
                        </label>
                        <select
                          id="target_role"
                          className={fieldClass}
                          {...profileForm.register("target_role")}
                        >
                          {TARGET_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => goToStep(4)}
                        className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextFromEducation}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1152F3] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B41D1]"
                      >
                        Continue
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* STEP 6: LOCATION AUTO-FILL, ADDRESS & PASSWORD (Image 3) */}
              {step === 6 && (
                <>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Location &amp; password
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-500">
                    Allow location access to auto-fill your address, then create your password.
                  </p>

                  <form
                    onSubmit={profileForm.handleSubmit(handleCompleteRegistration)}
                    className="mt-5 space-y-4"
                  >
                    {/* Browser Geolocation Auto-Fill Button */}
                    <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                      <button
                        type="button"
                        onClick={handleUseCurrentLocation}
                        disabled={locating}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#1152F3]/30 bg-white px-4 text-sm font-semibold text-[#1152F3] shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {locating ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <LocateFixed className="h-4 w-4" />
                        )}
                        {locating ? "Detecting location..." : "Use my current location"}
                      </button>
                      {locationStatus && (
                        <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1152F3]" />
                          <span>{locationStatus}</span>
                        </p>
                      )}
                    </div>

                    {/* Address Fields */}
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-3">
                        <label
                          htmlFor="address"
                          className="mb-1 block text-xs font-semibold text-slate-700"
                        >
                          Address *
                        </label>
                        <input
                          id="address"
                          placeholder="Street / Hostel / Area"
                          className={fieldClass}
                          {...profileForm.register("address")}
                        />
                        {profileForm.formState.errors.address && (
                          <p className="mt-1 text-xs text-red-600">
                            {profileForm.formState.errors.address.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="city"
                          className="mb-1 block text-xs font-semibold text-slate-700"
                        >
                          City *
                        </label>
                        <input
                          id="city"
                          placeholder="Mangaluru"
                          className={fieldClass}
                          {...profileForm.register("city")}
                        />
                        {profileForm.formState.errors.city && (
                          <p className="mt-1 text-xs text-red-600">
                            {profileForm.formState.errors.city.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="state"
                          className="mb-1 block text-xs font-semibold text-slate-700"
                        >
                          State *
                        </label>
                        <input
                          id="state"
                          placeholder="Karnataka"
                          className={fieldClass}
                          {...profileForm.register("state")}
                        />
                        {profileForm.formState.errors.state && (
                          <p className="mt-1 text-xs text-red-600">
                            {profileForm.formState.errors.state.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="pincode"
                          className="mb-1 block text-xs font-semibold text-slate-700"
                        >
                          Pincode
                        </label>
                        <input
                          id="pincode"
                          placeholder="575001"
                          className={fieldClass}
                          {...profileForm.register("pincode")}
                        />
                      </div>
                    </div>

                    {/* Password Fields */}
                    <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="password"
                          className="mb-1 block text-xs font-semibold text-slate-700"
                        >
                          Password *
                        </label>
                        <div className="relative">
                          <input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="Minimum 8 characters"
                            className={cn(fieldClass, "pr-10")}
                            {...profileForm.register("password")}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((p) => !p)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        {profileForm.formState.errors.password && (
                          <p className="mt-1 text-xs text-red-600">
                            {profileForm.formState.errors.password.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="confirm_password"
                          className="mb-1 block text-xs font-semibold text-slate-700"
                        >
                          Confirm Password *
                        </label>
                        <div className="relative">
                          <input
                            id="confirm_password"
                            type={showConfirmPassword ? "text" : "password"}
                            placeholder="Re-enter password"
                            className={cn(fieldClass, "pr-10")}
                            {...profileForm.register("confirm_password")}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((p) => !p)}
                            aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        {profileForm.formState.errors.confirm_password && (
                          <p className="mt-1 text-xs text-red-600">
                            {profileForm.formState.errors.confirm_password.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => goToStep(5)}
                        className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="submit"
                        disabled={profileForm.formState.isSubmitting}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1152F3] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B41D1] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {profileForm.formState.isSubmitting
                          ? "Creating account..."
                          : "Complete Registration"}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </form>
                </>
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
              {speechText}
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

      {/* Clean White Toast */}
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
