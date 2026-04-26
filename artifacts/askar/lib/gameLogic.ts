import { FACTIONS, FEMALE_NAMES, MALE_NAMES, SURNAMES, GOOD_BASE_PRICE, type Good } from "./gameData";

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)] as T;
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomName(gender: "male" | "female"): { firstName: string; lastName: string } {
  return {
    firstName: gender === "male" ? pick(MALE_NAMES) : pick(FEMALE_NAMES),
    lastName: pick(SURNAMES),
  };
}

export function randomGender(): "male" | "female" {
  return Math.random() < 0.5 ? "male" : "female";
}

export function marketPriceFor(good: Good, regionGood: Good): number {
  const base = GOOD_BASE_PRICE[good];
  // Cheaper in the region that's famous for it
  if (good === regionGood) return Math.round(base * 0.7);
  return Math.round(base * (0.95 + Math.random() * 0.3));
}

export function buildInitialMarket(regionGood: Good): { good: Good; price: number; stock: number }[] {
  const goods = Object.keys(GOOD_BASE_PRICE) as Good[];
  return goods.map((g) => ({
    good: g,
    price: marketPriceFor(g, regionGood),
    stock: g === regionGood ? randInt(15, 30) : randInt(3, 10),
  }));
}

export function deathCheck(age: number, hp: number): boolean {
  if (hp <= 0) return true;
  if (age < 50) return Math.random() < 0.005;
  if (age < 65) return Math.random() < 0.04;
  if (age < 75) return Math.random() < 0.12;
  if (age < 85) return Math.random() < 0.25;
  return Math.random() < 0.45;
}

export function allRegionIds(): string[] {
  const ids: string[] = [];
  for (const f of FACTIONS) {
    for (const r of f.regions) ids.push(r.id);
  }
  return ids;
}
