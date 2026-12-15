"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { fetchMe, routeForStatus } from "@/lib/runner";
import { clearToken, getToken } from "@/lib/session";

export default function Root() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/register");
      return;
    }
    setFailed(false);
    fetchMe()
      .then((me) => router.replace(routeForStatus(me.profile.status)))
      .catch((e) => {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          clearToken();
          router.replace("/register");
        } else {
          setFailed(true);
        }
      });
  }, [router, attempt]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#2b543c] text-white">
      <p className="text-2xl font-extrabold">GetIt Runner</p>
      {failed && (
        <>
          <p className="text-sm text-white/75">Could not connect. Check your internet.</p>
          <button
            onClick={() => setAttempt((a) => a + 1)}
            className="rounded-full bg-[#4bd381] px-6 py-3 font-bold text-[#0f1a12]"
          >
            Try again
          </button>
        </>
      )}
    </main>
  );
}