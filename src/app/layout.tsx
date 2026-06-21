import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"] });

// Render every page dynamically so the proxy's per-request CSP nonce reaches the HTML.
// Static prerender bakes nonce-less <script> tags that the enforced policy would block.
export const dynamic = "force-dynamic";

const description = "Multi-tenant loyalty and rewards platform for members, staff, and campaigns.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL ?? "http://localhost:4000"),
  applicationName: "LoyaltyKit",
  title: { default: "LoyaltyKit", template: "%s · LoyaltyKit" },
  description,
  openGraph: {
    type: "website",
    siteName: "LoyaltyKit",
    title: "LoyaltyKit",
    description,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "LoyaltyKit",
    description,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
