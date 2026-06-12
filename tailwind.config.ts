import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Design system — Zinc dark palette
        canvas: "#09090B",
        surface: "#18181B",
        border: "#27272A",
        "border-subtle": "#3F3F46",
        "text-primary": "#FAFAFA",
        "text-secondary": "#A1A1AA",
        "text-disabled": "#52525B",
        accent: "#6366F1",
        "accent-hover": "#4F46E5",
        // Priority tiers
        critical: {
          bg: "#451A1A",
          border: "#EF4444",
        },
        high: {
          bg: "#432115",
          border: "#F97316",
        },
        medium: {
          bg: "#162E3D",
          border: "#38BDF8",
        },
        low: {
          bg: "#202023",
          border: "#94A3B8",
        },
        fixed: {
          bg: "#1E293B",
          border: "#38BDF8",
        },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"],
      },
      borderRadius: {
        DEFAULT: "8px",
        lg: "8px",
        md: "6px",
        sm: "4px",
      },
      boxShadow: {
        modal: "0 4px 12px rgba(0, 0, 0, 0.5)",
        card: "0 1px 3px rgba(0, 0, 0, 0.3)",
      },
      animation: {
        "slide-in": "slideIn 0.2s ease-out",
        "fade-in": "fadeIn 0.15s ease-out",
        "pulse-subtle": "pulseSubtle 2s ease-in-out infinite",
        "spin-slow": "spin 2s linear infinite",
      },
      keyframes: {
        slideIn: {
          "0%": { transform: "translateX(100%)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(-4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseSubtle: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.6" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
