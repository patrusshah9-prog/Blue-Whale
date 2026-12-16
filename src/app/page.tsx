import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ProductCard from "@/components/ProductCard";
import OffersSection from "@/components/OffersSection";
import ClaimableOfferSection from "@/components/ClaimableOfferSection";
import HomeMessagesButton from "@/components/HomeMessagesButton";
import { EmptyState } from "@/components/Feedback";
import type { Product } from "@/types/database";
import ReferralSection from "@/components/ReferralSection";
import HowToPlayInstructions from "@/components/HowToPlayInstructions";
import HomeLoginDetailsButton from "@/components/HomeLoginDetailsButton";

import {
  FaFacebookF,
  FaInstagram,
  FaTwitter,
  FaTiktok,
  FaTelegramPlane,
  FaDiscord,
  FaYoutube,
  FaWhatsapp,
} from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";

type SocialLink = {
  id: string;
  platform_name: string;
  url: string;
  icon: string;
  display_order: number;
};

export default async function HomePage() {
  // The landing page must always render, even if Supabase is temporarily
  // unreachable or the env vars are missing on the host — the hero and
  // static sections don't depend on the database.
  let products: unknown = null;
  let socialLinks: SocialLink[] | null = null;

  try {
    const supabase = await createClient();

    const [productsResult, socialResult] = await Promise.all([
      supabase
        .from("products")
        .select("id, name, image_url, offer")
        .eq("enabled", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("social_links")
        .select("id, platform_name, url, icon, display_order")
        .eq("enabled", true)
        .order("display_order", { ascending: true }),
    ]);

    products = productsResult.data;
    socialLinks = (socialResult.data as SocialLink[]) ?? null;
  } catch (error) {
    console.error("[home] could not load data from Supabase:", error);
  }

  const list = (products as Product[]) ?? [];

  function getSocialIcon(icon: string) {
    switch (icon.toLowerCase()) {
      case "facebook":
        return <FaFacebookF />;

      case "instagram":
        return <FaInstagram />;

      case "twitter":
        return <FaTwitter />;

      case "x":
        return <FaXTwitter />;

      case "tiktok":
        return <FaTiktok />;

      case "telegram":
        return <FaTelegramPlane />;

      case "discord":
        return <FaDiscord />;

      case "youtube":
        return <FaYoutube />;

      case "whatsapp":
        return <FaWhatsapp />;

      default:
        return null;
    }
  }

  return (
    <div className="space-y-7">
      <section className="hero relative h-[440px] animate-fade-in overflow-hidden rounded-2xl border border-ocean-500/30 bg-base-900 text-center shadow-[0_30px_70px_-30px_rgba(2,8,18,0.95)] sm:h-[480px]">
        {/* Whale backdrop — slow cinematic drift over a deep-ocean gradient */}
        <img
          src="/whale-hero.webp"
          alt="A blue whale gliding through the deep ocean"
          className="absolute inset-0 h-full w-full animate-whale-drift object-cover object-[66%_center] will-change-transform"
          aria-hidden="true"
        />

        {/* Legibility + depth layers */}
        <div className="hero-scrim pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ocean-400/25 via-ocean-500/5 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-base-950/90 to-transparent" />

        {/* Rising bubbles */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <span
            className="absolute bottom-[-40px] left-[7%] h-3 w-3 animate-bubble-rise rounded-full border border-ocean-300/50 bg-ocean-300/10"
            style={{ animationDelay: "0s", animationDuration: "17s" }}
          />
          <span
            className="absolute bottom-[-40px] left-[18%] h-1.5 w-1.5 animate-bubble-rise rounded-full border border-ocean-300/50 bg-ocean-300/10"
            style={{ animationDelay: "3s", animationDuration: "13s" }}
          />
          <span
            className="absolute bottom-[-40px] left-[31%] h-2 w-2 animate-bubble-rise rounded-full border border-ocean-300/40 bg-ocean-300/10"
            style={{ animationDelay: "6s", animationDuration: "19s" }}
          />
          <span
            className="absolute bottom-[-40px] left-[58%] h-2.5 w-2.5 animate-bubble-rise rounded-full border border-ocean-300/40 bg-ocean-300/10"
            style={{ animationDelay: "1.5s", animationDuration: "15s" }}
          />
          <span
            className="absolute bottom-[-40px] left-[76%] h-1.5 w-1.5 animate-bubble-rise rounded-full border border-ocean-300/50 bg-ocean-300/10"
            style={{ animationDelay: "4.5s", animationDuration: "12s" }}
          />
          <span
            className="absolute bottom-[-40px] left-[90%] h-3 w-3 animate-bubble-rise rounded-full border border-ocean-300/40 bg-ocean-300/10"
            style={{ animationDelay: "8s", animationDuration: "20s" }}
          />
        </div>

        <div className="relative z-10 flex h-full flex-col items-center justify-center px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-ocean-300 sm:text-sm">
            Welcome to
          </p>

          <h1 className="brand-title mt-3 text-3xl leading-tight text-white sm:text-6xl">
            <span className="text-glow-ocean text-ocean-300">Blue Whale</span>{" "}
            <span className="text-glow-gold text-accent-400">Casino</span>
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm font-bold italic tracking-[0.22em] text-accent-300 drop-shadow-[0_0_14px_rgba(234,184,63,0.35)] sm:text-base">
            DIVE.PLAY.WIN BIG
          </p>

          <Link
            href="/submit"
            className="btn-primary mt-7 inline-flex px-8 text-base shadow-[0_10px_35px_-8px_rgba(234,184,63,0.6)]"
          >
            Deposit & Play
          </Link>

          <div className="mt-3 min-h-[42px]">
            <HomeMessagesButton />
          </div>
        </div>
      </section>

      <HowToPlayInstructions />

<HomeLoginDetailsButton />

<div className="flex flex-wrap justify-center gap-3">
  <Link
    href="/request"
    className="btn-primary inline-flex items-center gap-2 px-5"
  >
    🤑 Request Cashout
  </Link>

  <Link
    href="/request-rules"
    className="btn-primary inline-flex items-center gap-2 px-5"
  >
    💲 Cashout Rules
  </Link>
</div>

<ClaimableOfferSection />
<OffersSection />
<ReferralSection />

<div className="flex justify-end">
  <Link
    href="/game-links"
    className="btn-primary inline-flex items-center gap-2 px-5"
  >
    🎮 Game Links
  </Link>
</div>

<section>
        <h2 className="mb-4 text-lg font-semibold text-gray-200">
          Our Platforms
        </h2>

        {list.length === 0 ? (
          <EmptyState
            title="No platforms available"
            description="Please check back soon — new offers are added regularly."
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {list.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {socialLinks && socialLinks.length > 0 && (
        <section className="rounded-2xl border border-base-600/50 bg-base-900/60 px-5 py-8 text-center">
          <h2 className="text-lg font-semibold text-gray-200">
            Connect With Us
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Follow us and stay connected.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {socialLinks.map((social) => {
              const icon = getSocialIcon(social.icon);

              if (!icon) return null;

              return (
                <a
                  key={social.id}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.platform_name}
                  title={social.platform_name}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-base-600 bg-base-800 text-lg text-gray-300 transition-all duration-200 hover:-translate-y-1 hover:border-accent-400 hover:text-accent-400"
                >
                  {icon}
                </a>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}