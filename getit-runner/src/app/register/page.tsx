"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import DesktopGate from "@/components/DesktopGate";
import OtpInput from "@/components/auth/OtpInput";
import { ErrorText, Field, PrimaryButton } from "@/components/auth/ui";
import { registerStart, registerVerify, registerComplete } from "@/lib/auth";

type Step = "name" | "email" | "code" | "password";
const ORDER: Step[] = ["name", "email", "code", "password"];

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 2)}***@${domain}`;
}

function Register() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("name");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [agree, setAgree] = useState(false);
  const [code, setCode] = useState<string[]>(Array(6).fill(""));
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  function goBack() {
    setError("");
    setInfo("");
    const i = ORDER.indexOf(step);
    if (i === 0) router.push("/login");
    else setStep(ORDER[i - 1]);
  }

  async function handleResend() {
    setError("");
    setInfo("");
    try {
      await registerStart({ firstName, lastName, email });
      setCode(Array(6).fill(""));
      setInfo("A new code has been sent.");
    } catch (err) {
      setError((err as Error).message || "Could not resend the code. Try again.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");

    try {
      if (step === "name") {
        if (!firstName.trim()) return setError("Please enter your first name.");
        if (!lastName.trim()) return setError("Please enter your last name.");
        setStep("email");
      } else if (step === "email") {
        const clean = email.trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(clean)) return setError("Enter a valid email address.");
        if (!agree) return setError("Please agree to the Terms to continue.");
        setLoading(true);
        setEmail(clean);
        await registerStart({ firstName, lastName, email: clean });
        setStep("code");
      } else if (step === "code") {
        if (code.join("").length < 6) return setError("Enter the 6-digit code.");
        setLoading(true);
        await registerVerify(email, code.join(""));
        setStep("password");
      } else {
        if (password.length < 8) return setError("Password must be at least 8 characters.");
        if (password !== confirm) return setError("Passwords do not match.");
        setLoading(true);
        await registerComplete({ firstName, lastName, email, password });
        router.replace("/verify");
      }
    } catch (err) {
      const msg = (err as Error).message;
      setError(
        /already registered/i.test(msg)
          ? "This email already has a GetIt account. Use a different email, or log in."
          : msg || "Something went wrong. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const titles = {
    name: { title: "Let's Get", highlight: "Started!", subtitle: undefined },
    email: {
      title: "What's your",
      highlight: "Email?",
      subtitle: "We'll send a confirmation code to verify it's you.",
    },
    code: {
      title: "Check your",
      highlight: "Email",
      subtitle: (
        <>
          We sent a 6-digit code to{" "}
          <span className="text-[#0f1a12]">{maskEmail(email || "you@mail.com")}</span>. Enter it
          below to continue.
        </>
      ),
    },
    password: {
      title: "Create a",
      highlight: "Password",
      subtitle: "Choose a strong password to keep your account secure.",
    },
  }[step];

  const buttonLabel = {
    name: "Continue",
    email: "Continue",
    code: "Confirm",
    password: "Create Account",
  }[step];

  return (
    <AuthShell {...titles} onBack={goBack}>
      <form key={step} onSubmit={handleSubmit} className="step-in space-y-6" noValidate>
        {step === "name" && (
          <>
            <Field label="First Name" value={firstName} onChange={setFirstName} placeholder="Enter your First Name" autoComplete="given-name" />
            <Field label="Last Name" value={lastName} onChange={setLastName} placeholder="Enter your Last Name" autoComplete="family-name" />
          </>
        )}

        {step === "email" && (
          <>
            <Field label="Email Address" type="email" value={email} onChange={setEmail} placeholder="Enter your email address" autoComplete="email" />
            <label className="flex items-start gap-3 text-sm text-[#0f1a12]/70">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#4bd381]"
              />
              <span>
                I agree to the{" "}
                <a href="https://getit.com.ng/terms" target="_blank" rel="noreferrer" className="font-semibold underline">
                  Terms
                </a>{" "}
                and runner guidelines
              </span>
            </label>
          </>
        )}

        {step === "code" && <OtpInput value={code} onChange={setCode} />}

        {step === "password" && (
          <>
            <Field label="Password" type="password" value={password} onChange={setPassword} placeholder="Enter your password" autoComplete="new-password" />
            <Field label="Confirm Password" type="password" value={confirm} onChange={setConfirm} placeholder="Re-enter your password" autoComplete="new-password" />
          </>
        )}

        <ErrorText>{error}</ErrorText>
        {info && <p className="text-sm text-[#2e9e5b]">{info}</p>}

        <PrimaryButton type="submit" loading={loading}>
          {buttonLabel}
        </PrimaryButton>

        {step === "code" && (
          <p className="text-center text-[#6b7a70]">
            Didn&apos;t receive a code?{" "}
            <button type="button" onClick={handleResend} className="font-medium text-[#4bd381] hover:underline">
              Resend
            </button>
          </p>
        )}

        {step === "name" && (
          <p className="pt-4 text-center text-[#0f1a12]">
            Already a runner?{" "}
            <Link href="/login" className="font-medium text-[#4bd381] hover:underline">
              Log in
            </Link>
          </p>
        )}
      </form>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <DesktopGate
      title="GetIt Runner works best on your phone"
      body="Scan this code to continue. On your phone you get job alerts, and your screen stays awake while you are online."
      storageKey="getit_runner_desktop_ok"
    >
      <Register />
    </DesktopGate>
  );
}