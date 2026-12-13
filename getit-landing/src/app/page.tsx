import Image from "next/image";
import type { ReactNode } from "react";
import {
  FileText,
  PersonRunning,
  ShieldCheck,
  ShoppingBag,
  Tag as TagIcon,
  Video,
} from "lucide-react";

const APP = "https://app.getit.com.ng";
const RUNNER = "https://runner.getit.com.ng";

const btn =
  "inline-flex items-center justify-center rounded-lg px-5 py-3 text-sm font-bold transition hover:brightness-105";
const btnGreen = `${btn} bg-[#4bd381] text-[#0f1a12]`;
const btnDark = `${btn} bg-[#161616] text-white`;
const btnWhite = `${btn} bg-white text-[#0f1a12] ring-1 ring-black/10`;

// cards sit close to the screen edge on mobile (8px), like the Figma
const wrap = "mx-auto w-full max-w-[1440px] px-2 md:px-16";
// header and footer text get a little more room
const wrapPad = "mx-auto w-full max-w-[1440px] px-4 md:px-16";

const places = [
  { img: "/images/local-market.png", title: "Local markets", sub: "Fresh food, fabrics, provisions and more" },
  { img: "/images/supermarket.png", title: "Supermarkets", sub: "Everything on your list, shopped for you" },
  { img: "/images/store-interior.png", title: "Groceries and provisions", sub: "Pantry staples, drinks, toiletries and more" },
];

const steps = [
  { icon: FileText, bg: "bg-[#fbe3c0]", n: "01", title: "Tell us what you need", body: "Type your list or pick a store, mall or market. Set a budget if you like." },
  { icon: PersonRunning, bg: "bg-[#d9f6e5]", n: "02", title: "A verified runner goes", body: "The nearest runner takes your errand and does the shopping for you." },
  { icon: ShoppingBag, bg: "bg-[#fbe3c0]", n: "03", title: "Delivered, or shop live", body: "Get it at your door, or upgrade to Live and shop over a video call." },
];

const kinds = ["Local markets", "Malls", "Supermarkets", "Pharmacies", "Gadgets", "Fashion", "Household items", "Groceries"];

function Eyebrow({ children, tone = "peach" }: { children: ReactNode; tone?: "peach" | "green" }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-[10px] font-extrabold tracking-wider text-[#0f1a12] ${
        tone === "green" ? "bg-[#4bd381]" : "bg-[#fbe3c0]"
      }`}
    >
      {children}
    </span>
  );
}

function Logo() {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4bd381] text-base font-extrabold text-[#0f1a12]">
      G
    </span>
  );
}

function SectionHead({
  tag,
  title,
  sub,
  green,
  dark,
}: {
  tag: string;
  title: string;
  sub: string;
  green?: boolean;
  dark?: boolean;
}) {
  return (
    <div className="px-3 text-center md:px-0">
      <Eyebrow tone={green ? "green" : "peach"}>{tag}</Eyebrow>
      <h2 className="mt-4 text-3xl font-extrabold md:text-4xl">{title}</h2>
      <p className={`mt-2 text-sm ${dark ? "text-white/60" : "text-[#0f1a12]/60"}`}>{sub}</p>
    </div>
  );
}

function Photo({
  src,
  alt,
  className = "",
  imgClass = "object-center",
  loading,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClass?: string;
  loading?: "eager" | "lazy";
}) {
  return (
    <div className={`relative overflow-hidden bg-black/5 ${className}`}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(min-width: 768px) 60vw, 100vw"
        loading={loading}
        className={`object-cover ${imgClass}`}
      />
    </div>
  );
}

function Bullets({ items, dot, text }: { items: string[]; dot: string; text: string }) {
  return (
    <ul className={`mt-5 space-y-3 text-sm ${text}`}>
      {items.map((t) => (
        <li key={t} className="flex items-center gap-3">
          <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
          {t}
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <div id="top" className="bg-white text-[#0f1a12]">
      {/* Nav */}
      <header className={`${wrapPad} flex items-center justify-between py-4`}>
        <a href="#top" className="flex items-center gap-2 text-lg font-extrabold">
          <Image src="/logo.png" alt="" width={32} height={32} priority className="h-8 w-8" />
          GetIt
        </a>
        <nav aria-label="Main" className="hidden gap-8 text-sm md:flex">
          <a href="#how">How it works</a>
          <a href="#runners">For runners</a>
          <a href="#trust">Why trust us</a>
        </nav>
        <div className="flex items-center gap-4 text-sm font-bold">
          <a href={`${APP}/login`}>Log in</a>
          <a href={`${APP}/register`} className="hidden rounded-lg bg-[#4bd381] px-4 py-2 md:inline-block">
            Get started
          </a>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className={wrap}>
          <div className="relative grid items-center gap-10 overflow-hidden rounded-3xl bg-[#fbe3c0] p-6 md:grid-cols-2 md:p-14">
            <span aria-hidden className="absolute -right-12 -top-12 h-60 w-60 rounded-full bg-[#fdecd0]" />
            <span aria-hidden className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-[#f8d8a8]" />

            <div className="relative">
              <h1 className="text-4xl font-extrabold leading-[1.1] md:text-6xl">
                Too busy to shop?{" "}
                <span className="text-[#1f8a4c]">Get a runner</span> to do it for you.
              </h1>
              <p className="mt-6 max-w-md text-[#0f1a12]/70">
                From the local market to the mall, tell GetIt what you need. A verified runner shops for you and
                brings it to your door. Or shop live with them on a video call.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <a href={`${APP}/register`} className={`${btnGreen} w-full sm:w-auto`}>Sign up as a customer</a>
                <a href={RUNNER} className={`${btnDark} w-full sm:w-auto`}>Become a runner</a>
              </div>
            </div>

            <div className="relative flex justify-center">
              <Image
                src="/images/hero-visual.svg"
                alt="GetIt app preview showing an errand in progress"
                width={1000}
                height={1000}
                priority
                sizes="(min-width: 768px) 500px, 420px"
                className="h-auto w-full max-w-[420px] md:max-w-[500px]"
              />
            </div>
          </div>
        </section>

        {/* Not just food */}
        <section className={`${wrap} mt-10 md:mt-16`}>
          <div className="grid items-center gap-6 rounded-3xl bg-[#fff6e9] p-4 md:grid-cols-[0.85fr_1.15fr] md:gap-8 md:p-12">
            <Photo
              src="/images/parcel-handover.png"
              alt="A runner handing a parcel to a customer"
              loading="eager"
              imgClass="object-top"
              className="h-72 w-full rounded-2xl md:h-[480px]"
            />
            <div className="px-2 pb-2 md:p-0">
              <Eyebrow>NOT JUST FOOD</Eyebrow>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight md:text-4xl">
                Food apps bring you food. GetIt runs your whole errand list.
              </h2>
              <p className="mt-4 text-[#0f1a12]/70">
                Need yams from the market, a gadget from the mall, drugs from the pharmacy or a gift from a corner
                shop? Tell your runner once and it is done.
              </p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {kinds.map((k) => (
                  <li key={k} className="rounded-full bg-white px-3 py-1 text-[11px] font-bold ring-1 ring-black/5">
                    {k}
                  </li>
                ))}
              </ul>
              <a href={`${APP}/register`} className={`${btnGreen} mt-6 w-full md:w-auto`}>
                Sign up as a customer
              </a>
            </div>
          </div>
        </section>

        {/* Shop anywhere */}
        <section className={`${wrap} mt-16 md:mt-24`}>
          <SectionHead
            tag="SHOP ANYWHERE"
            title="From the local market to the mall"
            sub="Your runner goes where the shopping is, and you stay where you are."
          />
          <ul className="mt-10 grid gap-5 text-left md:grid-cols-3">
            {places.map((p) => (
              <li key={p.title} className="overflow-hidden rounded-2xl ring-1 ring-black/10">
                <Photo src={p.img} alt={p.title} className="h-48 md:h-44" />
                <div className="p-4">
                  <h3 className="font-bold">{p.title}</h3>
                  <p className="mt-1 text-xs text-[#0f1a12]/50">{p.sub}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works */}
        <section id="how" className={`${wrap} mt-16 md:mt-24`}>
          <SectionHead tag="HOW IT WORKS" title="From your list to your door" sub="Three simple steps. No running around." />
          <ol className="mt-10 grid gap-5 text-left md:grid-cols-3">
            {steps.map(({ icon: Icon, bg, n, title, body }) => (
              <li key={n} className="rounded-2xl p-6 ring-1 ring-black/10">
                <div className="flex items-start justify-between">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${bg}`}>
                    <Icon size={20} />
                  </span>
                  <span className="text-3xl font-extrabold text-black/10">{n}</span>
                </div>
                <h3 className="mt-6 font-bold">{title}</h3>
                <p className="mt-2 text-sm text-[#0f1a12]/60">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Why trust */}
        <section id="trust" className="mt-16 bg-[#161616] py-14 text-white md:mt-24 md:py-20">
          <div className={wrap}>
            <SectionHead
              tag="WHY GETIT"
              title="Built for how Nigeria shops"
              sub="Real markets, real prices, and you stay in control."
              green
              dark
            />
            <div className="mt-10 grid gap-5 text-left text-[#0f1a12] md:grid-cols-3">
              <div className="rounded-2xl bg-[#d9f5e3] p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white"><Video size={20} /></span>
                <h3 className="mt-5 text-lg font-bold">Shop live on video</h3>
                <p className="mt-2 text-sm text-[#0f1a12]/65">
                  Upgrade to Live and watch your runner pick every item, like you are walking the aisles yourself.
                </p>
                <div className="mt-4 flex gap-2 text-[10px] font-bold">
                  <span className="rounded-full bg-[#161616] px-2 py-1 text-white">Live</span>
                  <span className="rounded-full bg-white px-2 py-1">PLUS</span>
                </div>
              </div>
              <div className="rounded-2xl bg-[#fbe3c0] p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white"><TagIcon size={20} /></span>
                <h3 className="mt-5 text-lg font-bold">You approve every price</h3>
                <p className="mt-2 text-sm text-[#0f1a12]/65">
                  If the price changes at the shop, you get a notification and can continue or cancel that item.
                </p>
                <p className="mt-4 rounded-lg bg-white px-3 py-2 text-xs">
                  <span className="text-black/40 line-through">₦3,200</span> → <b>₦3,500</b>
                </p>
              </div>
              <div className="rounded-2xl bg-white p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#d9f5e3]"><ShieldCheck size={20} /></span>
                <h3 className="mt-5 text-lg font-bold">Runners you can trust</h3>
                <p className="mt-2 text-sm text-[#0f1a12]/65">
                  Nobody gets an errand until their ID, selfie and guarantor are checked.
                </p>
                <div className="mt-4 flex gap-2 text-[10px] font-bold">
                  {["ID", "Selfie", "Guarantor"].map((t) => (
                    <span key={t} className="rounded-full bg-[#d9f5e3] px-2 py-1">{t}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Customers and runners */}
        <section id="runners" className={`${wrap} mt-10 grid gap-5 md:mt-16 md:grid-cols-2`}>
          <div className="rounded-3xl bg-[#d9f5e3] p-4 md:p-8">
            <Photo src="/images/fresh-produce.png" alt="Fresh produce at a market" className="h-44 rounded-xl" />
            <div className="px-2 pb-2 md:p-0">
              <p className="mt-6 text-[10px] font-extrabold tracking-wider text-[#1f8a4c]">FOR CUSTOMERS</p>
              <h2 className="mt-2 text-2xl font-extrabold">Get anything without leaving where you are</h2>
              <Bullets
                dot="bg-[#4bd381]"
                text="text-[#0f1a12]"
                items={[
                  "Send a runner to any store or market",
                  "Approve any price change from your phone",
                  "Upgrade to Live and shop by video call",
                ]}
              />
              <a href={`${APP}/register`} className={`${btnGreen} mt-6 w-full md:w-auto`}>
                Sign up as a customer
              </a>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-3xl bg-[#161616] p-4 text-white md:p-8">
            <span aria-hidden className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#6b5210]" />
            <Photo src="/images/courier-handover.png" alt="A runner carrying a parcel" className="h-44 rounded-xl" />
            <div className="relative px-2 pb-2 md:p-0">
              <p className="mt-6 text-[10px] font-extrabold tracking-wider text-[#f5a524]">FOR RUNNERS</p>
              <h2 className="mt-2 text-2xl font-extrabold">Earn by running errands near you</h2>
              <Bullets
                dot="bg-[#f5a524]"
                text="text-white/85"
                items={[
                  "Accept errands that are close to you",
                  "Edit prices on the spot when you bargain",
                  "Get paid for every errand and withdraw anytime",
                ]}
              />
              <a href={RUNNER} className={`${btnGreen} mt-6 w-full md:w-auto`}>Become a runner</a>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className={`${wrap} mt-10 md:mt-16`}>
          <div className="rounded-3xl bg-[#4bd381] px-6 py-12 text-center md:py-14">
            <h2 className="text-3xl font-extrabold md:text-4xl">Get it done, wherever you are.</h2>
            <p className="mt-2 text-sm text-[#0f1a12]/70">Join customers and runners across Nigeria.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <a href={`${APP}/register`} className={`${btnDark} w-full sm:w-auto`}>Sign up as a customer</a>
              <a href={RUNNER} className={`${btnWhite} w-full sm:w-auto`}>Become a runner</a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer (extra bottom padding on mobile so the sticky bar doesn't cover it) */}
      <footer className="mt-10 bg-[#161616] py-8 pb-28 text-white md:mt-16 md:pb-8">
        <div className={`${wrapPad} space-y-6`}>
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="flex items-center gap-2 text-lg font-extrabold">
                <Image src="/logo.png" alt="" width={32} height={32} className="h-8 w-8" />
                GetIt
              </p>
              <p className="mt-2 text-xs text-white/50">Errands, done. Anywhere in Nigeria.</p>
            </div>
            <nav aria-label="Footer" className="flex flex-wrap gap-6 text-xs text-white/70">
              <a href={`${APP}/register`}>Customers</a>
              <a href={RUNNER}>Runners</a>
              <a href={`${APP}/login`}>Log in</a>
              <a href="/privacy" className="hidden md:inline">Privacy</a>
              <a href="/terms" className="hidden md:inline">Terms</a>
            </nav>
          </div>
          {/* mobile: copyright row, with Privacy and Terms moved here */}
          <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs text-white/50 md:hidden">
            <p>© 2026 GetIt</p>
            <div className="flex gap-4">
              <a href="/privacy">Privacy</a>
              <a href="/terms">Terms</a>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile sticky CTA bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-3 border-t border-black/5 bg-white/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
        <a href={`${APP}`} className={`${btnGreen} flex-1`}>I&apos;m a customer</a>
        <a href={RUNNER} className={`${btnDark} flex-1`}>I&apos;m a runner</a>
      </div>
    </div>
  );
}