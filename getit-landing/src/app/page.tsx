export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-[#2b543c] px-6 text-center text-white">
      <h1 className="text-4xl font-extrabold">GetIt</h1>
      <p className="max-w-sm text-white/80">
        Get anything delivered, and shop the market without leaving home.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <a
          href="https://app.getit.com.ng"
          className="rounded-full bg-[#4bd381] px-6 py-3 font-bold text-[#0f1a12]"
        >
          Open the app
        </a>
        <a
          href="https://runner.getit.com.ng"
          className="rounded-full border-2 border-white/70 px-6 py-3 font-bold"
        >
          Become a runner
        </a>
      </div>
    </main>
  );
}