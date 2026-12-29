"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AuthLayout from "../components/AuthLayout";
import { logIn, startDemo } from "../lib/store";
import { afterAuth, withNext } from "../lib/next";

export default function LoginPage() {
  const router = useRouter();
  const [signupHref, setSignupHref] = useState("/signup");
  useEffect(() => setSignupHref(withNext("/signup")), []);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const msg = logIn(email);
    if (msg) return setError(msg);
    router.push(afterAuth());
  };

  const demo = () => {
    startDemo();
    router.push(afterAuth());
  };

  return (
    <AuthLayout title="Log in" subtitle="Welcome back.">
      <form className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span>Email address</span>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={!!error}
          />
          {error && <small className="field-error">{error}</small>}
        </label>
        <button className="btn btn-primary btn-block btn-lg" type="submit">Log in</button>
      </form>
      <div className="divider"><span>or</span></div>
      <button className="btn btn-outline btn-block" type="button" onClick={demo}>
        Look around with a sample account
      </button>
      <p className="auth-switch">
        New to Alpha Intern? <Link href={signupHref}>Create an account</Link>
      </p>
      <p className="auth-note">For now you log in with just your email. Passwords or OTP will come later.</p>
    </AuthLayout>
  );
}
