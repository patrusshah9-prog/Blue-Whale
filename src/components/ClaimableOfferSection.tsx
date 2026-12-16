import { createClient } from "@/lib/supabase/server";
import type { ClaimableOffer } from "@/types/database";
import ClaimableOfferButton from "@/components/ClaimableOfferButton";

export default async function ClaimableOfferSection() {
  const supabase = await createClient();
const {
  data: { user },
} = await supabase.auth.getUser();
  const { data: offersData, error } = await supabase
    .from("claimable_offers")
    .select(`
  *,
  offer_claims!left (
    status,
    user_id
  )
`)
    .eq("enabled", true)
    .order("display_order", { ascending: true });

  if (error) {
    return null;
  }

  const offers = ((offersData as any[]) ?? []).filter((offer) => {
  const claims = offer.offer_claims ?? [];

  return !claims.some(
    (claim: { status: string; user_id: string }) =>
      claim.user_id === user?.id && claim.status === "completed"
  );
}) as ClaimableOffer[];

  if (offers.length === 0) {
    return null;
  }

  return (
    <section id="claimable-offers" className="relative z-10">
      <h2 className="mb-4 text-lg font-bold tracking-wide text-accent-400">
        Special Offer
      </h2>

      <div className="space-y-4">
        {offers.map((offer) => (
          <div
            key={offer.id}
            className="card relative z-10 overflow-hidden border border-accent-400/50 bg-accent-500/15 p-6 text-center shadow-[0_0_30px_rgba(234,179,8,0.18)] backdrop-blur-sm sm:p-8"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent" />

            <div className="relative z-10">
              <ClaimableOfferButton
                offerId={offer.id}
                buttonText={offer.button_text}
                title={offer.title}
                description={offer.description}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}