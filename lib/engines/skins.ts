// Contrato de skins de canvas: cada motor define `PALETTES: Record<SkinId, Palette>`
// y expone `setSkin(id)` para cambiar la paleta en caliente sin tocar el estado.

export type SkinId = "clasico" | "neon" | "retro";

export const SKIN_IDS: readonly SkinId[] = ["clasico", "neon", "retro"];
export const DEFAULT_SKIN: SkinId = "clasico";

export const SKIN_LABELS: Record<SkinId, string> = {
  clasico: "CLÁSICO",
  neon: "NEÓN",
  retro: "RETRO",
};

export function isSkinId(v: unknown): v is SkinId {
  return typeof v === "string" && (SKIN_IDS as readonly string[]).includes(v);
}

// ── Contraste WCAG ────────────────────────────────────────────────────────────

/** "#rgb" | "#rrggbb" → [r, g, b] (0–255). */
export function hexToRgbTuple(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** "#rrggbb" → "r,g,b" para componer rgba(...) derivadas de la paleta. */
export function hexToRgb(hex: string): string {
  return hexToRgbTuple(hex).join(",");
}

/** Luminancia relativa WCAG 2.x (0 = negro, 1 = blanco). */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Ratio de contraste WCAG entre dos colores (1–21). */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
