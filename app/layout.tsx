import type { Metadata } from "next";
import { Big_Shoulders, Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

// Variable font with the optical-size axis: "Big Shoulders Display" in Figma is opsz 72 (globals.css).
const display = Big_Shoulders({
  subsets: ["latin", "latin-ext"],
  axes: ["opsz"],
  variable: "--font-display",
});
const sans = Geist({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], weight: ["500"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "NEON NIGHTS · Urban Entertainment",
  description: "Techno all-nighter in Berlin. Tickets for guests aged 18 or over, age checked with your EU Digital Identity Wallet.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        {children}

        {/* Plausible Analytics */}
        <Script async src="https://plausible.io/js/pa-s3wSF-z3S0_N3YnadGD8k.js" strategy="afterInteractive" />
        <Script
          id="plausible-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.plausible = window.plausible || function() { (plausible.q = plausible.q || []).push(arguments) };
              plausible.init = plausible.init || function(i) { plausible.o = i || {} };
              plausible.init();
            `,
          }}
        />
      </body>
    </html>
  );
}
