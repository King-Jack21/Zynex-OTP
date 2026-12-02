import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        biru_muda: "#7DD3FC",
        biru_tua: "#1E3A8A",
        hitam: "#000000",
        kuning: "#FDE047",
        putih: "#FFFFFF",
        krem_foto: "#F5F0E1",
        aksen_hijau: "#86EFAC",
        aksen_merah: "#FCA5A5",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Space Grotesk", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Archivo Black", "Arial Black", "sans-serif"],
      },
      boxShadow: {
        neo: "6px 6px 0 0 #000000",
        "neo-sm": "4px 4px 0 0 #000000",
        "neo-lg": "8px 8px 0 0 #000000",
        "neo-kuning": "6px 6px 0 0 #FDE047",
      },
      borderWidth: {
        neo: "4px",
      },
    },
  },
  plugins: [],
};

export default config;
