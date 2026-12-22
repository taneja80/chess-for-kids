import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Chess for Kids — Medieval Chess Academy",
    short_name: "Chess Kids",
    description:
      "Learn chess the fun way! Battle Stockfish AI, solve quests, train endgames and openings, and duel friends online.",
    start_url: "/",
    display: "standalone",
    background_color: "#1a1714",
    theme_color: "#1a1714",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
