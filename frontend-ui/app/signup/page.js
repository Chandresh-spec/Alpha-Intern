"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AuthLayout from "../components/AuthLayout";
import { signUp, validateSignup } from "../lib/store";
import { afterAuth, withNext } from "../lib/next";

export default function SignupPage() {
  const router = useRouter();
  const [loginHref, setLoginHref] = useState("/login");
  useEffect(() => setLoginHref(withNext("/login")), []);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const set = (k) => (e) => {
    const next = { ...form, [k]: e.target.value };
    setForm(next);
    if (touched[k]) setErrors(validateSignup(next));
  };
  const blur = (k) => () => {
    setTouched({ ...touched, [k]: true });
    setErrors(validateSignup(form));
  };

  const submit = (e) => {
    e.preventDefault();
    const errs = validateSignup(form);
    setErrors(errs);
    setTouched({ name: true, email: true, phone: true });
    if (Object.keys(errs).length) return;
    signUp(form);
    router.push(afterAuth());
  };

  const err = (k) => touched[k] && errors[k];

  return (
    <AuthLayout title="Create your account" subtitle="It's free and takes a minute.">
      <form className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span>Full name</span>
          <input value={form.name} onChange={set("name")} onBlur={blur("name")} autoComplete="name" placeholder="Aarav Sharma" aria-invalid={!!err("name")} />
          {err("name") && <small className="field-error">{errors.name}</small>}
        </label>
        <label className="field">
          <span>Email address</span>
          <input type="email" value={form.email} onChange={set("email")} onBlur={blur("email")} autoComplete="email" placeholder="you@example.com" aria-invalid={!!err("email")} />
          {err("email") && <small className="field-error">{errors.email}</small>}
        </label>
        <label className="field">
          <span>Phone number</span>
          <div className="input-prefix">
            <span>+91</span>
            <input type="tel" inputMode="numeric" value={form.phone} onChange={set("phone")} onBlur={blur("phone")} autoComplete="tel-national" placeholder="98765 43210" aria-invalid={!!err("phone")} />
          </div>
          {err("phone") && <small className="field-error">{errors.phone}</small>}
        </label>
        <button className="btn btn-primary btn-block btn-lg" type="submit">Create account</button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link href={loginHref}>Log in</Link>
      </p>
    </AuthLayout>
  );
}
