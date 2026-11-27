import type { Metadata } from "next";
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "SOVO × Strucureo",
  description:
    "Joint project delivery, support tickets, concierge bank & UPI billing, and AMC care for SOVO and Strucureo.",
  icons: {
    icon: "/logos/strucureo-logo.png",
    shortcut: "/logos/strucureo-logo.png",
    apple: "/logos/strucureo-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-white text-[#1d1d1f] antialiased selection:bg-[#0071e3]/15 selection:text-[#0066cc]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
