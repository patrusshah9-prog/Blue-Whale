import { createClient } from "@/lib/supabase/server";

async function loadGameLinks() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("game_links")
    .select("id, name, description, image_url, game_url")
    .eq("enabled", true)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });

  return { games: data ?? [], error };
}

export default async function GameLinksPage() {
  let games: Awaited<ReturnType<typeof loadGameLinks>>["games"] = [];
  let error: unknown = null;

  try {
    const result = await loadGameLinks();
    games = result.games;
    error = result.error;
  } catch (err) {
    console.error("[game-links] could not load game links:", err);
    error = err;
  }

  if (error) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-white">Game Links</h1>

        <p className="mt-3 text-red-400">
          Could not load game links.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Game Links
        </h1>

        <p className="mt-2 text-sm text-gray-400">
          Choose a game to download
        </p>
      </div>

      {games.length === 0 ? (
        <p className="mt-8 text-center text-gray-400">
          No games are available right now.
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {games.map((game) => (
            <a
              key={game.id}
              href={game.game_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group overflow-hidden rounded-2xl border border-base-700 bg-base-900/80 shadow-lg transition duration-200 hover:-translate-y-1 hover:border-ocean-400 hover:shadow-ocean-400/10"
            >
              {game.image_url ? (
                <div className="flex h-32 items-center justify-center overflow-hidden bg-base-950 sm:h-40">
                  <img
                    src={game.image_url}
                    alt={game.name}
                    className="h-full w-full object-contain p-2 transition duration-200 group-hover:scale-[1.03]"
                  />
                </div>
              ) : (
                <div className="flex h-32 items-center justify-center bg-base-950 sm:h-40">
                  <span className="text-3xl">🎮</span>
                </div>
              )}

              <div className="p-3 sm:p-4">
                <h2 className="truncate text-sm font-bold text-white sm:text-base">
                  {game.name}
                </h2>

                {game.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-gray-400 sm:text-sm">
                    {game.description}
                  </p>
                )}

                <div className="mt-3 text-xs font-semibold text-ocean-400">
                  Download Now →
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </main>
  );
}