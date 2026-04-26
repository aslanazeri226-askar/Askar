import { FACTIONS } from "./gameData";

export const MAP_WIDTH = 360;
export const MAP_HEIGHT = 540;

export type RegionLayout = {
  id: string;
  factionId: string;
  cx: number;
  cy: number;
  r: number;
  capital: boolean;
};

// Deterministic positions per region — gives a fantasy-map feel without complex generation.
const POSITIONS: Record<string, { cx: number; cy: number; r: number; capital?: boolean }> = {
  // Varon (top-left cluster)
  basa: { cx: 95, cy: 130, r: 30, capital: true },
  gar: { cx: 55, cy: 195, r: 22 },
  saru: { cx: 145, cy: 80, r: 22 },
  durka: { cx: 60, cy: 265, r: 22 },

  // Gladia (top-right cluster)
  uma: { cx: 275, cy: 110, r: 30, capital: true },
  sua: { cx: 305, cy: 195, r: 22 },
  galim: { cx: 230, cy: 65, r: 22 },

  // Patka (bottom-left cluster)
  suhu: { cx: 115, cy: 415, r: 30, capital: true },
  opa: { cx: 55, cy: 360, r: 22 },

  // Şadia (bottom-right cluster)
  granda: { cx: 280, cy: 415, r: 30, capital: true },
  hora: { cx: 220, cy: 350, r: 22 },
  buldok: { cx: 320, cy: 340, r: 22 },
  gas: { cx: 305, cy: 480, r: 22 },
};

export function getRegionLayouts(): RegionLayout[] {
  const out: RegionLayout[] = [];
  for (const f of FACTIONS) {
    for (const r of f.regions) {
      const p = POSITIONS[r.id];
      if (!p) continue;
      out.push({
        id: r.id,
        factionId: f.id,
        cx: p.cx,
        cy: p.cy,
        r: p.r,
        capital: !!p.capital,
      });
    }
  }
  return out;
}

// Compute connection lines between same-faction regions (capital → others)
export function getFactionLines(): { factionId: string; x1: number; y1: number; x2: number; y2: number }[] {
  const lines: { factionId: string; x1: number; y1: number; x2: number; y2: number }[] = [];
  const layouts = getRegionLayouts();
  for (const f of FACTIONS) {
    const fLayouts = layouts.filter((l) => l.factionId === f.id);
    const cap = fLayouts.find((l) => l.capital);
    if (!cap) continue;
    for (const l of fLayouts) {
      if (l.id === cap.id) continue;
      lines.push({ factionId: f.id, x1: cap.cx, y1: cap.cy, x2: l.cx, y2: l.cy });
    }
  }
  return lines;
}
