import type { World } from "@/content/types";

export const ACCENTS: Record<World["accent"], { from: string; to: string; text: string }> = {
  blue: { from: "#3b5bff", to: "#7c5cff", text: "#8fa2ff" },
  violet: { from: "#7c3aed", to: "#c026d3", text: "#c4a5ff" },
  cyan: { from: "#0891b2", to: "#3b82f6", text: "#67e8f9" },
  emerald: { from: "#059669", to: "#0891b2", text: "#6ee7b7" },
  amber: { from: "#d97706", to: "#db2777", text: "#fcd34d" },
  rose: { from: "#e11d48", to: "#7c3aed", text: "#fda4af" },
};
