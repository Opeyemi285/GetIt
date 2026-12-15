"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";

type Props = {
  children: ReactNode;
  title?: string;
  body?: string;
  remember?: "session" | "forever";
  storageKey?: string;
};

export default function DesktopGate({
  children,
  title = "GetIt works best on your phone",
  body = "Scan this code with your phone camera to continue.",
  remember = "session",
  storageKey = "getit_desktop_ok",
}: Props) {
  const [mode, setMode] = useState<"checking" | "gate" | "app">("checking");
  const [url, setUrl] = useState("");

  const store = () => (remember === "forever" ? localStorage : sessionStorage);

  useEffect(() => {
    let skip = false;
    try {
      skip = store().getItem(storageKey) === "1";
    } catch {}
    const desktop = window.matchMedia(
      "(min-width: 1024px) and (hover: hover) and (pointer: fine)"
    ).matches;
    const u = new URL(window.location.href);
    u.searchParams.set("src", "qr");
    setUrl(u.toString());
    setMode(desktop && !skip ? "gate" : "app");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function continueHere() {
    try {
      store().setItem(storageKey, "1");
    } catch {}
    setMode("app");
  }

  if (mode === "checking") return null;
  if (mode === "app") return <>{children}</>;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#2b543c] px-6 text-center text-white">
      <h1 className="max-w-md text-3xl font-extrabold leading-tight">{title}</h1>
      <p className="mt-3 max-w-sm text-sm text-white/75">{body}</p>
      <div className="mt-8 rounded-2xl bg-white p-4">
        <QRCodeSVG value={url} size={184} level="M" role="img" aria-label="QR code that opens GetIt on your phone" />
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