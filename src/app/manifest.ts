import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "Écume — vos sessions pour l’océan", short_name: "Écume",
    description: "Vos conditions de surf, vos sessions et vos rappels pour prendre soin de l’océan.",
    start_url: "/", scope: "/", display: "standalone", background_color: "#080b12", theme_color: "#080b12", lang: "fr",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
