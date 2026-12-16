"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { LoadingSpinner, EmptyState, ErrorState } from "@/components/Feedback";
import type { RequestRule } from "@/types/database";

export default function RequestRulesPage() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [rule, setRule] = useState<RequestRule | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from("request_rules")
        .select("image_url")
        .eq("enabled", true)
        .not("image_url", "is", null)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        setError(error.message);
      } else {
        setRule(data as RequestRule | null);
      }

      setLoading(false);
    }

    load();
  }, []);

  if (loading) {
    return <LoadingSpinner label="Loading request rules…" />;
  }

  if (error) {
    return <ErrorState message={error} />;
  }

  if (!rule?.image_url) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <EmptyState title="Request rules are not available yet." />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <div className="absolute left-0 right-0 top-0 z-10 flex items-center justify-between bg-black/60 px-4 py-3 backdrop-blur">
        <h1 className="font-semibold text-white">Request Rules</h1>

        <button
          type="button"
          onClick={() => window.history.back()}
          className="rounded-lg px-3 py-2 text-xl text-white hover:bg-white/10"
          aria-label="Go back"
        >
          ✕
        </button>
      </div>

      <div className="flex h-full w-full items-center justify-center overflow-auto p-2 pt-16">
        <img
          src={rule.image_url}
          alt="Request Rules"
          className="max-h-full max-w-full object-contain"
        />
      </div>
    </div>
  );
}