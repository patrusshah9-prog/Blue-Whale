import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NotificationProvider from "@/components/notifications/NotificationProvider";
import NotificationToastStack from "@/components/notifications/NotificationToastStack";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import PushSubscriptionManager from "@/components/PushSubscriptionManager";
import { getCurrentProfile } from "@/lib/supabase/authz";
import InAppBrowserPrompt from "@/components/InAppBrowserPrompt";
import NavigationLoadingBar from "@/components/NavigationLoadingBar";

export const dynamic = "force-dynamic";

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.bluewhalecasino.com"
).replace(/\/$/, "");

const siteDescription =
  "Blue Whale Casino — dive into the deep and play your favourite games in one place.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Blue Whale Casino",
    template: "%s",
  },
  description: siteDescription,
  applicationName: "Blue Whale Casino",
  openGraph: {
    title: "Blue Whale Casino",
    description: siteDescription,
    siteName: "Blue Whale Casino",
    type: "website",
    url: siteUrl,
    images: [
      {
        url: "/whale-hero.webp",
        width: 2048,
        height: 864,
        alt: "Blue Whale Casino — a blue whale gliding through the deep ocean",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Blue Whale Casino",
    description: siteDescription,
    images: ["/whale-hero.webp"],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialProfile = await getCurrentProfile();

  const headerStore = await headers();
  const userAgent = headerStore.get("user-agent") || "";

  const initialIsAppleBrowser =
    /iPhone|iPad|iPod/i.test(userAgent);

  return (
    <html lang="en" className="dark">
      <body>
        <NavigationLoadingBar />
        <InAppBrowserPrompt />
        <ServiceWorkerRegister />

        <PushSubscriptionManager
          initialProfile={initialProfile}
          initialIsAppleBrowser={initialIsAppleBrowser}
        />

        <NotificationProvider>
          <Header initialProfile={initialProfile} />

          <main className="mx-auto min-h-screen max-w-6xl px-4 pb-16 pt-4 sm:px-6">
            {children}
          </main>

          <Footer />
          <NotificationToastStack />
        </NotificationProvider>
      </body>
    </html>
  );
}