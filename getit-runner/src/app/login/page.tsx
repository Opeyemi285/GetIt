"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import DesktopGate from "@/components/DesktopGate";
import { ErrorText, Field, PrimaryButton } from "@/components/auth/ui";
import { loginRunner } from "@/lib/auth";
import { fetchMe, routeForStatus } from "@/lib/runner";
import { takeNext } from "@/lib/session";

function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const clean = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(clean)) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password.");

    setLoading(true);
    try {
      await loginRunner(clean, password);
      const me = await fetchMe();
      const next = takeNext();
      // only approved runners may jump to a saved page; everyone else goes to their status screen
      router.replace(me.profile.status === "approved" && next ? next : routeForStatus(me.profile.status));
    } catch (err) {
      setError((err as Error).message || "Login failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Welcome back," highlight="Login" onBack={() => router.push("/register")}>
      <form onSubmit={handleSubmit} className="step-in space-y-6" noValidate>
        <Field label="Email Address" type="email" value={email} onChange={setEmail} placeholder="Enter Email Address" autoComplete="email" />
        <Field label="Password" type="password" value={password} onChange={setPassword} placeholder="Enter your password" autoComplete="current-password" />

        <ErrorText>{error}</ErrorText>

        <PrimaryButton type="submit" loading={loading}>
          Login
        </PrimaryButton>

        <p className="pt-4 text-center text-[#0f1a12]">
          New here?{" "}
          <Link href="/register" className="font-medium text-[#4bd381] hover:underline">
            Become a runner
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <DesktopGate
      title="GetIt Runner works best on your phone"
      body="Scan this code to continue. On your phone you get job alerts, and your screen stays awake while you are online."
      storageKey="getit_runner_desktop_ok"
    >
      <Login />
    </DesktopGate>
  );
}