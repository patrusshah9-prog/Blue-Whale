import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";

export default async function ClaimPage({
  params,
}: {
  params: { offerId: string };
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: offer } = await supabase
    .from("claimable_offers")
    .select("*")
    .eq("id", params.offerId)
    .eq("enabled", true)
    .maybeSingle();

  if (!offer) {
    notFound();
  }

  const { data: existingClaim } = await supabase
    .from("offer_claims")
    .select("id, status")
    .eq("claimable_offer_id", offer.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingClaim) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <div className="card p-6 text-center">
          <h1 className="text-2xl font-bold text-white">
            Offer Already Claimed
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            You have already submitted a claim for this offer.
          </p>

          <p className="mt-4 text-sm font-semibold text-ocean-400">
            Status: {existingClaim.status}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="card p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-ocean-400">
          Special Offer
        </p>

        <h1 className="mt-2 text-2xl font-bold text-white">
          {offer.title}
        </h1>

        {offer.description && (
          <p className="mt-2 text-sm text-gray-400">
            {offer.description}
          </p>
        )}

        <form
          action={async () => {
            "use server";

            const supabase = await createClient();

            const {
              data: { user },
            } = await supabase.auth.getUser();

            if (!user) {
              redirect("/login");
            }

            const { error } = await supabase
              .from("offer_claims")
              .insert({
                claimable_offer_id: offer.id,
                user_id: user.id,
                status: "pending",
              });

            if (error) {
              if (error.code === "23505") {
                redirect(`/claim/${offer.id}`);
              }

              throw new Error(error.message);
            }

            redirect("/notifications");
          }}
        >
          <button
            type="submit"
            className="mt-6 w-full rounded-xl bg-base-950 px-5 py-3 text-sm font-bold text-white transition hover:opacity-90"
          >
            Confirm Claim
          </button>
        </form>
      </div>
    </div>
  );
}