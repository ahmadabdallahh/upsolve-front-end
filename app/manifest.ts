import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Upsolve",
    short_name: "Upsolve",
    description:
      "Codeforces coaching loop: analyze contests, fix missed opportunities, and train weekly.",
    start_url: "/",
    display: "standalone",
    background_color: "#101010",
    theme_color: "#ff4b1f",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
