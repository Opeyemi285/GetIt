"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import { ErrorText, Field, PrimaryButton } from "@/components/auth/ui";
import { ApiError } from "@/lib/api";
import {
  fetchMe,
  fetchZones,
  routeForStatus,
  saveRunnerProfile,
  type RunnerMe,
  type Zone,
} from "@/lib/runner";
import { clearToken } from "@/lib/session";
import { useRequireAuth } from "@/lib/useRequireAuth";

// Accept local and international formats while displaying the country code separately.
function cleanPhone(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("234")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return d;
}

const DOCS = [
  { n: 1, title: "ID check", sub: "NIN, driver's licence or passport" },
  { n: 2, title: "Selfie", sub: "A quick live photo to match your ID" },
  { n: 3, title: "Guarantor", sub: "Someone who can vouch for you" },
];

export default function VerifyPage() {
  const router = useRouter();
  const ready = useRequireAuth();
  const [me, setMe] = useState<RunnerMe | null>(null);
  const [zones, setZones] = useState<Zone[]>([]);
  const [phone, setPhone] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (!ready) return;
    Promise.all([fetchMe(), fetchZones()])
      .then(([m, z]) => {
        const s = m.profile.status;
        if (s !== "incomplete" && s !== "needs_changes") {
          router.replace(routeForStatus(s)); // already submitted or approved
          return;
        }
        setMe(m);
        setZones(z);
        setPhone(cleanPhone(m.profile.phone ?? ""));
        setZoneId(m.profile.zone_id ?? "");
        setLoading(false);
      })
      .catch((e) => {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          clearToken();
          router.replace("/login");
        } else {
          setError("Could not load your details. Check your connection and refresh.");
          setLoading(false);
        }
      });
  }, [ready, router]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!/^[789]\d{9}$/.test(phone)) return setError("Enter a valid Nigerian mobile number.");
    if (!zoneId) return setError("Choose the area you cover.");

    setSaving(true);
    try {
      await saveRunnerProfile(`+234${phone}`, zoneId);
      setInfo("Details saved. Next we will ask for your ID, selfie and guarantor.");
    } catch (err) {
      setError((err as Error).message || "Could not save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  if (!ready || loading) {
    return (
      <main className="flex min-h-dvh items-center justify-center text-[#0f1a12]/60">
        {error || "Loading..."}
      </main>
    );
  }

  return (
    <AuthShell
      title="Get"
      highlight="Verified"
      subtitle="Customers trust verified runners. Finish these to start earning."
      onBack={() => router.back()}
    >
      <form onSubmit={save} className="step-in space-y-6" noValidate>
        {me?.profile.status === "needs_changes" && me.profile.review_note && (
          <div role="alert" className="rounded-xl bg-[#fde4c1] px-4 py-3 text-sm text-[#0f1a12]">
            <p className="font-bold">Changes needed</p>
            <p className="mt-1">{me.profile.review_note}</p>
          </div>
        )}

        <Field
          label="Phone Number"
          type="tel"
          prefix="+234"
          value={phone}
          onChange={(v) => setPhone(cleanPhone(v))}
          placeholder="801 234 5678"
          autoComplete="tel-national"
        />
        <p className="-mt-3 text-sm text-[#6b7a70]">
          We will call or message this number to confirm it is yours before you can start.
        </p>

        <label className="block">
          <span className="mb-2 block text-base text-[#0f1a12]">Area you cover</span>
          <select
            value={zoneId}
            onChange={(e) => setZoneId(e.target.value)}
            className="h-[52px] w-full rounded-xl border-2 border-[#e3e3e3] bg-transparent px-4 text-base text-[#0f1a12] outline-none transition focus:border-[#4bd381]"
          >
            <option value="" disabled>
              {zones.length ? "Select your area" : "No areas available yet"}
            </option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </label>

        <ul className="space-y-3">
          {DOCS.map((d) => (
            <li key={d.n} className="flex items-center gap-3 rounded-2xl bg-[#fff6e9] p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#4bd381] font-bold">
                {d.n}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-[#0f1a12]">{d.title}</p>
                <p className="text-sm text-[#0f1a12]/60">{d.sub}</p>
              </div>
              <span className="shrink-0 rounded-full bg-black/5 px-3 py-1 text-xs font-semibold text-[#0f1a12]/60">
                Coming next
              </span>
            </li>
          ))}
        </ul>

        <ErrorText>{error}</ErrorText>
        {info && <p className="text-sm text-[#2e9e5b]">{info}</p>}

        <PrimaryButton type="submit" loading={saving}>
          Save details
        </PrimaryButton>
      </form>
    </AuthShell>
  );
}
