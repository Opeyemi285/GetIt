"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";

const KEY = "getit_runner_desktop_ok";

export default function DesktopGate({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<"checking" | "gate" | "app">("checking");
  const [url, setUrl] = useState("");

  useEffect(() => {
    let skip = false;
    try {
      skip = sessionStorage.getItem(KEY) === "1";
    } catch {}
    // a real desktop: wide screen with a mouse. Phones, even in "desktop site" mode, don't match
    const desktop = window.matchMedia(
      "(min-width: 1024px) and (hover: hover) and (pointer: fine)"
    ).matches;
    setUrl(window.location.href);
    setMode(desktop && !skip ? "gate" : "app");
  }, []);

  function continueHere() {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    setMode("app");
  }

  if (mode === "checking") return null;
  if (mode === "app") return <>{children}</>;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#2b543c] px-6 text-center text-white">
      <h1 className="max-w-md text-3xl font-extrabold leading-tight">
        GetIt Runner works best on your phone
      </h1>
      <p className="mt-3 max-w-sm text-sm text-white/75">
        Scan this code with your phone camera to continue. On your phone you get job alerts and
        your screen stays awake while you are online.
      </p>
      <div className="mt-8 rounded-2xl bg-white p-4">
        <QRCodeSVG
          value={url}
          size={184}
          level="M"
          role="img"
          aria-label="QR code that opens GetIt Runner on your phone"
        />
      </div>
      <button
        onClick={continueHere}
        className="mt-8 text-sm text-white/70 underline underline-offset-4 hover:text-white"
      >
        Continue on this device
      </button>
    </main>
  );
}