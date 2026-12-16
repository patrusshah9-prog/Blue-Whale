import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Blue Whale Casino",
    short_name: "Blue Whale",
    description:
      "Blue Whale Casino — dive into the deep and play your favourite games in one place.",
    start_url: "/",
    display: "standalone",
    background_color: "#020812",
    theme_color: "#020812",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
