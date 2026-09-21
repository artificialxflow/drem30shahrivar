import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#2563eb",
          hover: "#1d4ed8",
        },
        secondary: {
          DEFAULT: "#6366f1",
          hover: "#4f46e5",
        },
        success: {
          DEFAULT: "#10b981",
          hover: "#059669",
        },
        warning: {
          DEFAULT: "#f59e0b",
          hover: "#d97706",
        },
        error: {
          DEFAULT: "#ef4444",
          hover: "#dc2626",
        },
        danger: {
          DEFAULT: "#e11d48",
          hover: "#be185d",
        },
      },
      fontFamily: {
        sans: ['Vazirmatn', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
  corePlugins: {
    preflight: true,
  },
};

export default config;

