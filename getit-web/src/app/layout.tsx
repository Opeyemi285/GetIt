import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import InstallPromptToast from "@/components/InstallPromptToast";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GetIt",
  description:
    "Order from any store, or send a rider to get it for you. Fast, secure delivery.",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png?v=2",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "GetIt",
  },
};

export const viewport: Viewport = {
  themeColor: "#4BD381",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <InstallPromptToast />
      </body>
    </html>
  );
}