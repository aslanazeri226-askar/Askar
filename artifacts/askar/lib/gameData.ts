export type Good =
  | "Demir"
  | "Silah"
  | "Tarım"
  | "Tuz"
  | "Şifalı bitki"
  | "At"
  | "Baharat"
  | "Tekstil"
  | "Şarap";

export type GovernmentType = "kingdom" | "confederation";

export type RegionData = {
  id: string;
  name: string;
  capital?: boolean;
  good: Good;
  icon: string;
};

export type FactionData = {
  id: string;
  name: string;
  capitalId: string;
  color: string;
  banner: string;
  government: GovernmentType;
  rulerTitle: string;
  regions: RegionData[];
};

export const FACTIONS: FactionData[] = [
  {
    id: "varon",
    name: "Varon Krallığı",
    capitalId: "basa",
    color: "#c84a4a",
    banner: "🛡️",
    government: "kingdom",
    rulerTitle: "Kral",
    regions: [
      { id: "basa", name: "Ba'sa", capital: true, good: "Demir", icon: "⚒️" },
      { id: "gar", name: "Gar", good: "Silah", icon: "⚔️" },
      { id: "saru", name: "Saru", good: "Tarım", icon: "🌾" },
      { id: "durka", name: "Durka", good: "Tarım", icon: "🌾" },
    ],
  },
  {
    id: "gladia",
    name: "Gladia Birliği",
    capitalId: "uma",
    color: "#3a8fb6",
    banner: "⚜️",
    government: "confederation",
    rulerTitle: "Şef",
    regions: [
      { id: "uma", name: "Uma", capital: true, good: "Tuz", icon: "🧂" },
      { id: "sua", name: "Şua", good: "Şifalı bitki", icon: "🌿" },
      { id: "galim", name: "Galim", good: "Tarım", icon: "🌾" },
    ],
  },
  {
    id: "patka",
    name: "Patka Kabilesi",
    capitalId: "suhu",
    color: "#c08a3e",
    banner: "🐺",
    government: "confederation",
    rulerTitle: "Şef",
    regions: [
      { id: "suhu", name: "Suhu", capital: true, good: "At", icon: "🐎" },
      { id: "opa", name: "Opa", good: "At", icon: "🐎" },
    ],
  },
  {
    id: "sadia",
    name: "Şadia",
    capitalId: "granda",
    color: "#9b59b6",
    banner: "🌙",
    government: "kingdom",
    rulerTitle: "Kral",
    regions: [
      { id: "granda", name: "Granda", capital: true, good: "Baharat", icon: "🌶️" },
      { id: "hora", name: "Hora", good: "Tekstil", icon: "🧵" },
      { id: "buldok", name: "Buldok", good: "Tarım", icon: "🌾" },
      { id: "gas", name: "Gas", good: "Şarap", icon: "🍷" },
    ],
  },
];

export const GOOD_BASE_PRICE: Record<Good, number> = {
  Demir: 35,
  Silah: 60,
  Tarım: 12,
  Tuz: 25,
  "Şifalı bitki": 40,
  At: 120,
  Baharat: 80,
  Tekstil: 55,
  Şarap: 45,
};

export type BuildingId = "kisla" | "pazar" | "ahir" | "tarla";

export type BuildingDef = {
  id: BuildingId;
  name: string;
  icon: string;
  cost: number;
  desc: string;
  perTurn: string;
  maxPerRegion: number;
};

export const BUILDINGS: BuildingDef[] = [
  {
    id: "kisla",
    name: "Kışla",
    icon: "🏰",
    cost: 200,
    desc: "Asker yetiştirir, savunmayı güçlendirir.",
    perTurn: "+5 asker / yıl",
    maxPerRegion: 5,
  },
  {
    id: "pazar",
    name: "Pazar",
    icon: "🏪",
    cost: 150,
    desc: "Vergi geliri sağlar.",
    perTurn: "+30 altın / yıl",
    maxPerRegion: 5,
  },
  {
    id: "ahir",
    name: "Ahır",
    icon: "🐎",
    cost: 250,
    desc: "Süvari için at yetiştirir.",
    perTurn: "+15 altın / yıl",
    maxPerRegion: 4,
  },
  {
    id: "tarla",
    name: "Tarla",
    icon: "🌾",
    cost: 100,
    desc: "Tahıl üretir, gelir getirir.",
    perTurn: "+20 altın / yıl",
    maxPerRegion: 6,
  },
];

export const MALE_NAMES = [
  "Aslan",
  "Bahadır",
  "Korkut",
  "Tuğrul",
  "Alparslan",
  "Kürşat",
  "Ertuğrul",
  "Boran",
  "Cengiz",
  "Demir",
  "Emre",
  "Görkem",
  "Hakan",
  "Ilgaz",
  "Kaan",
  "Murat",
  "Osman",
  "Polat",
  "Rüzgar",
  "Sadık",
  "Timur",
  "Yağız",
  "Bayram",
  "Çağrı",
  "Yıldırım",
  "Sungur",
  "Bumin",
  "Kayhan",
];

export const FEMALE_NAMES = [
  "Aybike",
  "Bengisu",
  "Ceren",
  "Damla",
  "Esin",
  "Feyza",
  "Gül",
  "Hilal",
  "Işıl",
  "Kübra",
  "Leyla",
  "Melike",
  "Nazlı",
  "Özge",
  "Pınar",
  "Rüya",
  "Sevgi",
  "Tülay",
  "Yasemin",
  "Zeynep",
  "Asena",
  "Defne",
  "Ece",
  "Gökçe",
  "İlbike",
  "Selçen",
  "Tomris",
  "Umay",
];

export const SURNAMES = [
  "Han",
  "Bey",
  "Kağan",
  "Tigin",
  "Şah",
  "Paşa",
  "Ağa",
  "Subaşı",
  "Çelebi",
  "Bahadır",
  "Alp",
  "Yıldız",
  "Demir",
  "Kılıç",
];

export function getRegionById(id: string): { region: RegionData; faction: FactionData } | null {
  for (const f of FACTIONS) {
    const r = f.regions.find((x) => x.id === id);
    if (r) return { region: r, faction: f };
  }
  return null;
}

export function getFactionById(id: string): FactionData | undefined {
  return FACTIONS.find((f) => f.id === id);
}
