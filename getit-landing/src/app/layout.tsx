import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://getit.com.ng"),
  title: "GetIt: errands, done. Anywhere in Nigeria",
  description:
    "Tell GetIt what you need. A verified runner shops for you and brings it to your door, or shop live with them on a video call.",
  openGraph: {
    title: "GetIt: errands, done. Anywhere in Nigeria",
    description: "Get a runner to shop for you, from the local market to the mall.",
    url: "https://getit.com.ng",
    siteName: "GetIt",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className={`${nunito.className} antialiased`}>{children}</body>
    </html>
  );
}