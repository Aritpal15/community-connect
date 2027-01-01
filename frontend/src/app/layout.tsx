import type { Metadata } from "next";
import { IBM_Plex_Mono, Newsreader, Source_Sans_3 } from "next/font/google";
import { EditorialMotionProvider } from "@/components/EditorialMotionProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { TopNavbar } from "@/components/TopNavbar";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { SITE_NAME, SITE_URL } from "@/lib/constants";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-newsreader",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-source-sans",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Local Volunteer Drives Across India`,
    template: `%s · ${SITE_NAME}`,
  },
  description:
    "Discover and join local volunteer projects across Bengaluru, Mumbai, New Delhi, Kolkata, Chennai, and Hyderabad.",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Local Volunteer Drives Across India`,
    description:
      "Verified community drives in Bengaluru, Mumbai, New Delhi, Kolkata, Chennai, and Hyderabad.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Community Connect — Local Volunteer Drives Across India",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Local Volunteer Drives Across India`,
    description:
      "Verified community drives in Bengaluru, Mumbai, New Delhi, Kolkata, Chennai, and Hyderabad.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${sourceSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-cream font-sans text-prussian">
        <EditorialMotionProvider>
          <AuthProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[2px] focus:bg-prussian focus:px-4 focus:py-2 focus:text-sm focus:text-cream"
            >
              Skip to content
            </a>
            <TopNavbar />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <SiteFooter />
          </AuthProvider>
        </EditorialMotionProvider>
      </body>
    </html>
  );
}
