import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import {
  BUILDINGS,
  FACTIONS,
  getFactionById,
  getRegionById,
  GOOD_BASE_PRICE,
  type BuildingId,
  type GovernmentType,
  type Good,
} from "@/lib/gameData";
import {
  allRegionIds,
  buildInitialMarket,
  deathCheck,
  pick,
  randInt,
  randomGender,
  randomName,
  uid,
} from "@/lib/gameLogic";

export type Gender = "male" | "female";

export type NPCRole =
  | "townsperson"
  | "merchant"
  | "governor"
  | "friend"
  | "wife"
  | "husband"
  | "mistress"
  | "child"
  | "imprisoned"
  | "council"
  | "chief"
  | "ruler";

export type NPC = {
  id: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  age: number;
  hp: number;
  alive: boolean;
  factionId: string;
  regionId?: string;
  roles: NPCRole[];
  prestige: number;
  parentIds?: string[];
  spouseId?: string;
  invitedToPalace?: boolean;
  // Opinion of player (0–100)
  opinion: number;
};

export type PlayerTitle = "şef" | "kral" | "imparator";

export type Player = {
  id: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  age: number;
  hp: number;
  alive: boolean;
  prestige: number;
  gold: number;
  factionId: string;
  homeRegionId: string;
  inventory: { good: Good; qty: number }[];
  title: PlayerTitle;
};

export type RegionState = {
  id: string;
  ownerFactionId: string;
  governorId?: string;
  chiefId?: string;
  market: { good: Good; price: number; stock: number }[];
  buildings: Record<BuildingId, number>;
  garrison: number;
};

export type Council = {
  vezir?: string;
  maresal?: string;
  hazinedar?: string;
};

export type LogEntry = {
  id: string;
  year: number;
  text: string;
};

export type TurnEvent = {
  id: string;
  icon: string;
  title: string;
  desc: string;
};

export type Proposal = {
  id: string;
  type: "war" | "peace" | "regime";
  targetFactionId?: string;
  votesFor: number;
  votesAgainst: number;
  resolved: boolean;
  passed?: boolean;
};

export type GameState = {
  sessionId: string;
  year: number;
  player: Player;
  npcs: Record<string, NPC>;
  regions: Record<string, RegionState>;
  council: Council;
  soldiers: number;
  dungeon: string[];
  logs: LogEntry[];
  // Faction governments (player can change own through regime)
  governments: Record<string, GovernmentType>;
  // AI faction rulers (target of player's diplomacy via Vezir)
  factionRulers: Record<string, string>;
  // Player's diplomatic opinion with each faction (0-100)
  factionOpinion: Record<string, number>;
  // Active wars: list of factionIds the player is at war with
  wars: string[];
  // Pending events to show to player after Tur Atla
  pendingEvents: TurnEvent[];
  // Active proposal in player's confederation (only one at a time)
  activeProposal?: Proposal;
};

type ActionResult = { ok: boolean; message: string };

type GameContextType = {
  state: GameState | null;
  loading: boolean;
  hasSave: boolean;
  startNewGame: (firstName: string, lastName: string, gender: Gender, factionId: string) => Promise<void>;
  loadGame: () => Promise<boolean>;
  saveGame: () => Promise<void>;
  deleteSave: () => Promise<void>;
  nextTurn: () => void;
  acknowledgeEvents: () => void;
  buyGood: (regionId: string, good: Good, qty: number) => ActionResult;
  buildBuilding: (regionId: string, buildingId: BuildingId) => ActionResult;
  appointGovernor: (regionId: string, npcId: string) => ActionResult;
  appointCouncil: (slot: keyof Council, npcId: string) => ActionResult;
  invitePalace: (npcId: string) => ActionResult;
  befriend: (npcId: string) => ActionResult;
  romance: (npcId: string) => ActionResult;
  marry: (npcId: string) => ActionResult;
  takeMistress: (npcId: string) => ActionResult;
  fight: (npcId: string) => ActionResult;
  imprison: (npcId: string) => ActionResult;
  release: (npcId: string) => ActionResult;
  trainSoldiers: (count: number) => ActionResult;
  speakGovernor: (npcId: string) => ActionResult;
  chooseHeir: (childId: string) => ActionResult;
  // Diplomacy via Vezir
  sendDiplomatic: (factionId: string, action: "gift" | "greet" | "threat" | "peace") => ActionResult;
  // War via Mareşal
  declareWar: (factionId: string) => ActionResult;
  dispatchArmy: (regionId: string, soldiers: number) => ActionResult;
  // Confederation
  proposeChiefVote: (type: "war" | "peace" | "regime", targetFactionId?: string) => ActionResult;
  // Regime
  attemptRegimeChange: () => ActionResult;
  needsHeir: boolean;
};

const SAVE_KEY = "askar.save.v1";
const SESSION_KEY = "askar.session.v1";

const GameContext = createContext<GameContextType | null>(null);

function makeNpc(opts: {
  factionId: string;
  regionId?: string;
  roles?: NPCRole[];
  age?: [number, number];
  prestige?: [number, number];
  surname?: string;
}): NPC {
  const g = randomGender();
  const name = randomName(g);
  const ageRange = opts.age ?? [16, 60];
  const prestigeRange = opts.prestige ?? [5, 30];
  return {
    id: uid(),
    firstName: name.firstName,
    lastName: opts.surname ?? name.lastName,
    gender: g,
    age: randInt(ageRange[0], ageRange[1]),
    hp: randInt(60, 100),
    alive: true,
    factionId: opts.factionId,
    regionId: opts.regionId,
    roles: opts.roles ?? ["townsperson"],
    prestige: randInt(prestigeRange[0], prestigeRange[1]),
    opinion: randInt(35, 70),
  };
}

function buildInitialState(
  firstName: string,
  lastName: string,
  gender: Gender,
  factionId: string,
): GameState {
  const faction = getFactionById(factionId);
  if (!faction) throw new Error("invalid faction");

  const sessionId = uid();
  const playerId = uid();
  const isConfed = faction.government === "confederation";

  const player: Player = {
    id: playerId,
    firstName,
    lastName,
    gender,
    age: 18,
    hp: 100,
    alive: true,
    prestige: 50,
    gold: 1500,
    factionId,
    homeRegionId: faction.capitalId,
    inventory: [],
    title: isConfed ? "şef" : "kral",
  };

  const npcs: Record<string, NPC> = {};
  const regions: Record<string, RegionState> = {};
  const factionRulers: Record<string, string> = {};

  for (const f of FACTIONS) {
    const fIsConfed = f.government === "confederation";
    for (const r of f.regions) {
      regions[r.id] = {
        id: r.id,
        ownerFactionId: f.id,
        market: buildInitialMarket(r.good),
        buildings: { kisla: 0, pazar: 0, ahir: 0, tarla: 0 },
        garrison: r.capital ? randInt(60, 100) : randInt(20, 50),
      };

      // 3 townspeople
      for (let i = 0; i < 3; i++) {
        const n = makeNpc({ factionId: f.id, regionId: r.id });
        npcs[n.id] = n;
      }

      // 1 merchant
      {
        const n = makeNpc({ factionId: f.id, regionId: r.id, roles: ["merchant"], age: [25, 55], prestige: [20, 50] });
        npcs[n.id] = n;
      }

      // For confederation factions, generate a chief NPC for each non-player region
      if (fIsConfed) {
        if (f.id === player.factionId && r.id === player.homeRegionId) {
          // Player IS the chief of their home region
          regions[r.id].chiefId = playerId;
        } else {
          const chief = makeNpc({
            factionId: f.id,
            regionId: r.id,
            roles: ["chief", "townsperson"],
            age: [30, 60],
            prestige: [40, 80],
          });
          npcs[chief.id] = chief;
          regions[r.id].chiefId = chief.id;
        }
      }
    }

    // Generate a ruler for each faction (kingdom king, or for confederation, a respected elder figurehead)
    if (f.id !== player.factionId) {
      const ruler = makeNpc({
        factionId: f.id,
        regionId: f.capitalId,
        roles: ["ruler"],
        age: [35, 60],
        prestige: [70, 95],
      });
      npcs[ruler.id] = ruler;
      factionRulers[f.id] = ruler.id;
    } else {
      factionRulers[f.id] = playerId;
    }
  }

  // Initial faction opinion of player
  const factionOpinion: Record<string, number> = {};
  const governments: Record<string, GovernmentType> = {};
  for (const f of FACTIONS) {
    factionOpinion[f.id] = f.id === factionId ? 100 : randInt(40, 65);
    governments[f.id] = f.government;
  }

  return {
    sessionId,
    year: 1024,
    player,
    npcs,
    regions,
    council: {},
    soldiers: 100,
    dungeon: [],
    logs: [
      {
        id: uid(),
        year: 1024,
        text: `${isConfed ? "Şef" : "Hükümdar"} oldun. ${faction.name} halkı seni izliyor.`,
      },
    ],
    governments,
    factionRulers,
    factionOpinion,
    wars: [],
    pendingEvents: [],
  };
}

function pushLog(state: GameState, text: string): GameState {
  const log: LogEntry = { id: uid(), year: state.year, text };
  return { ...state, logs: [log, ...state.logs].slice(0, 100) };
}

function pushEvent(events: TurnEvent[], icon: string, title: string, desc: string) {
  events.push({ id: uid(), icon, title, desc });
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasSave, setHasSave] = useState(false);
  const [needsHeir, setNeedsHeir] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(SAVE_KEY);
        setHasSave(!!raw);
      } catch {
        setHasSave(false);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persist = useCallback(async (s: GameState) => {
    await AsyncStorage.setItem(SAVE_KEY, JSON.stringify(s));
    await AsyncStorage.setItem(SESSION_KEY, s.sessionId);
  }, []);

  const startNewGame = useCallback(
    async (firstName: string, lastName: string, gender: Gender, factionId: string) => {
      const fresh = buildInitialState(firstName.trim(), lastName.trim(), gender, factionId);
      setState(fresh);
      setHasSave(true);
      setNeedsHeir(false);
      await persist(fresh);
    },
    [persist],
  );

  const loadGame = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as GameState;
      // Backfill any new fields for old saves
      if (!parsed.governments) {
        parsed.governments = {};
        for (const f of FACTIONS) parsed.governments[f.id] = f.government;
      }
      if (!parsed.factionRulers) parsed.factionRulers = {};
      if (!parsed.factionOpinion) parsed.factionOpinion = {};
      if (!parsed.wars) parsed.wars = [];
      if (!parsed.pendingEvents) parsed.pendingEvents = [];
      setState(parsed);
      setNeedsHeir(!parsed.player.alive);
      return true;
    } catch {
      return false;
    }
  }, []);

  const saveGame = useCallback(async () => {
    if (!state) return;
    await persist(state);
  }, [state, persist]);

  const deleteSave = useCallback(async () => {
    await AsyncStorage.removeItem(SAVE_KEY);
    await AsyncStorage.removeItem(SESSION_KEY);
    setState(null);
    setHasSave(false);
    setNeedsHeir(false);
  }, []);

  // Auto-persist
  useEffect(() => {
    if (state) {
      AsyncStorage.setItem(SAVE_KEY, JSON.stringify(state)).catch(() => {});
    }
  }, [state]);

  const update = useCallback((fn: (s: GameState) => GameState): ActionResult => {
    let result: ActionResult = { ok: true, message: "" };
    setState((prev) => {
      if (!prev) return prev;
      try {
        return fn(prev);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Hata oluştu";
        result = { ok: false, message: msg };
        return prev;
      }
    });
    return result;
  }, []);

  const nextTurn = useCallback(() => {
    setState((prev) => {
      if (!prev) return prev;
      let s: GameState = { ...prev, year: prev.year + 1 };
      const events: TurnEvent[] = [];

      // Age player
      const newAge = s.player.age + 1;
      let newHp = s.player.hp;
      const roll = Math.random();
      if (roll < 0.18) {
        const dmg = randInt(3, 12);
        newHp = Math.max(0, newHp - dmg);
        pushEvent(events, "🤒", "Hastalık", `Hastalandın. -${dmg} can.`);
      } else if (roll < 0.32) {
        const heal = randInt(2, 8);
        newHp = Math.min(100, newHp + heal);
      }

      s = { ...s, player: { ...s.player, age: newAge, hp: newHp } };

      // Building income & soldiers
      let goldDelta = 0;
      let soldierDelta = 0;
      for (const r of Object.values(s.regions)) {
        if (r.ownerFactionId !== s.player.factionId) continue;
        goldDelta += r.buildings.pazar * 30;
        goldDelta += r.buildings.ahir * 15;
        goldDelta += r.buildings.tarla * 20;
        soldierDelta += r.buildings.kisla * 5;
      }
      if (goldDelta !== 0 || soldierDelta !== 0) {
        s = {
          ...s,
          player: { ...s.player, gold: s.player.gold + goldDelta },
          soldiers: s.soldiers + soldierDelta,
        };
        if (goldDelta > 0)
          pushEvent(events, "💰", "Hazine", `Yapıların ${goldDelta} altın getirdi.`);
        if (soldierDelta > 0)
          pushEvent(events, "⚔️", "Ordu", `Kışlalardan ${soldierDelta} yeni asker geldi.`);
      }

      // Wife pregnancy
      const wife = Object.values(s.npcs).find(
        (n) => n.roles.includes("wife") && n.alive && n.age >= 18 && n.age <= 45,
      );
      if (wife && Math.random() < 0.22) {
        const g = randomGender();
        const name = randomName(g);
        const id = uid();
        s.npcs[id] = {
          id,
          firstName: name.firstName,
          lastName: s.player.lastName,
          gender: g,
          age: 0,
          hp: 100,
          alive: true,
          factionId: s.player.factionId,
          regionId: s.player.homeRegionId,
          roles: ["child"],
          prestige: 10,
          parentIds: [s.player.id, wife.id],
          opinion: 100,
        };
        pushEvent(events, "👶", "Çocuğun oldu!", `${name.firstName} adında bir ${g === "male" ? "oğlun" : "kızın"} dünyaya geldi.`);
      }

      // Mistress pregnancy
      const mistress = Object.values(s.npcs).find(
        (n) => n.roles.includes("mistress") && n.alive && n.age >= 18 && n.age <= 45,
      );
      if (mistress && Math.random() < 0.08) {
        const g = randomGender();
        const name = randomName(g);
        const id = uid();
        s.npcs[id] = {
          id,
          firstName: name.firstName,
          lastName: s.player.lastName,
          gender: g,
          age: 0,
          hp: 100,
          alive: true,
          factionId: s.player.factionId,
          regionId: s.player.homeRegionId,
          roles: ["child"],
          prestige: 5,
          parentIds: [s.player.id, mistress.id],
          opinion: 80,
        };
        pushEvent(events, "🌹", "Gayri meşru çocuk", `${name.firstName} dünyaya geldi.`);
      }

      // Smart bot AI: marry/date each other & age + death
      const newNpcs: Record<string, NPC> = {};
      const livingByFaction: Record<string, NPC[]> = {};
      for (const n of Object.values(s.npcs)) {
        if (!n.alive) {
          newNpcs[n.id] = n;
          continue;
        }
        const updated: NPC = { ...n, age: n.age + 1 };
        if (deathCheck(updated.age, updated.hp)) {
          updated.alive = false;
          updated.hp = 0;
          if (updated.roles.includes("ruler") && updated.factionId !== s.player.factionId) {
            pushEvent(events, "⚰️", "Yabancı hükümdar öldü", `${updated.firstName} ${updated.lastName} hayata gözlerini yumdu.`);
          }
        }
        newNpcs[n.id] = updated;
        if (updated.alive && !updated.roles.includes("child")) {
          (livingByFaction[updated.factionId] ??= []).push(updated);
        }
      }
      s = { ...s, npcs: newNpcs };

      // Bot marriages within faction
      for (const fId of Object.keys(livingByFaction)) {
        const pool = livingByFaction[fId] ?? [];
        const single = pool.filter(
          (n) => !n.spouseId && n.age >= 18 && n.age <= 55 && !n.roles.includes("wife") && !n.roles.includes("husband"),
        );
        const males = single.filter((n) => n.gender === "male");
        const females = single.filter((n) => n.gender === "female");
        const pairs = Math.min(males.length, females.length);
        for (let i = 0; i < pairs; i++) {
          if (Math.random() < 0.05) {
            const m = males[i];
            const f = females[i];
            if (!m || !f) continue;
            const updMale: NPC = { ...newNpcs[m.id]!, spouseId: f.id, roles: Array.from(new Set([...m.roles, "husband"])) as NPCRole[] };
            const updFemale: NPC = { ...newNpcs[f.id]!, spouseId: m.id, roles: Array.from(new Set([...f.roles, "wife"])) as NPCRole[], lastName: m.lastName };
            newNpcs[m.id] = updMale;
            newNpcs[f.id] = updFemale;
            pushEvent(events, "💍", "Halk içinde düğün", `${m.firstName} ile ${f.firstName} evlendi.`);
          }
        }
      }

      // Bot couple children (rare)
      for (const n of Object.values(newNpcs)) {
        if (n.roles.includes("wife") && n.alive && n.age >= 18 && n.age <= 40 && n.spouseId && Math.random() < 0.06) {
          const g = randomGender();
          const name = randomName(g);
          const id = uid();
          newNpcs[id] = {
            id,
            firstName: name.firstName,
            lastName: n.lastName,
            gender: g,
            age: 0,
            hp: 100,
            alive: true,
            factionId: n.factionId,
            regionId: n.regionId,
            roles: ["townsperson"],
            prestige: 5,
            parentIds: [n.id, n.spouseId],
            opinion: randInt(40, 60),
          };
        }
      }

      s = { ...s, npcs: newNpcs };

      // Restock + drift markets
      const newRegions: Record<string, RegionState> = {};
      for (const rid of allRegionIds()) {
        const r = s.regions[rid];
        if (!r) continue;
        newRegions[rid] = {
          ...r,
          market: r.market.map((m) => ({
            ...m,
            stock: Math.min(40, m.stock + randInt(1, 5)),
            price: Math.max(5, m.price + randInt(-3, 3)),
          })),
          // garrison slowly grows in player-owned regions
          garrison:
            r.ownerFactionId === s.player.factionId
              ? r.garrison + randInt(0, 3)
              : r.garrison + randInt(0, 2),
        };
      }
      s = { ...s, regions: newRegions };

      // AI factions sometimes declare war on player if opinion is low and player is rich
      for (const f of FACTIONS) {
        if (f.id === s.player.factionId) continue;
        if (s.wars.includes(f.id)) continue;
        const op = s.factionOpinion[f.id] ?? 50;
        if (op < 25 && Math.random() < 0.08) {
          s = { ...s, wars: [...s.wars, f.id] };
          pushEvent(events, "⚔️", "Sana savaş ilan edildi!", `${f.name} sana savaş açtı.`);
        } else if (op > 75 && Math.random() < 0.04) {
          // Friendly proposal
          pushEvent(events, "🕊️", "Bir hükümdar teklif sunuyor", `${f.name} hükümdarı sana dostluk teklifi gönderdi.`);
        }
      }

      // Random region opinion drift toward player
      const opNpcs: Record<string, NPC> = { ...s.npcs };
      for (const n of Object.values(opNpcs)) {
        if (!n.alive) continue;
        const drift = randInt(-1, 1);
        opNpcs[n.id] = { ...n, opinion: Math.max(0, Math.min(100, n.opinion + drift)) };
      }
      s = { ...s, npcs: opNpcs };

      // Yearly prestige drift
      const drift = randInt(-2, 3);
      s = { ...s, player: { ...s.player, prestige: Math.max(0, Math.min(100, s.player.prestige + drift)) } };

      // Imperial check
      const ownedCount = Object.values(s.regions).filter(
        (r) => r.ownerFactionId === s.player.factionId,
      ).length;
      if (ownedCount >= 10 && s.player.title !== "imparator") {
        s = { ...s, player: { ...s.player, title: "imparator" } };
        pushEvent(events, "👑", "İmparator oldun!", `10 eyalet ele geçirdin. Halk seni İmparator ilan etti.`);
      }

      // Player death
      if (deathCheck(s.player.age, s.player.hp) || s.player.hp <= 0) {
        s = { ...s, player: { ...s.player, alive: false, hp: 0 } };
        pushEvent(events, "⚰️", "Hükümdar öldü", `${s.player.firstName} ${s.player.lastName} ${s.player.age} yaşında öldü.`);
        s = pushLog(s, `${s.player.firstName} ${s.player.lastName} ${s.player.age} yaşında öldü.`);
        setNeedsHeir(true);
      }

      // Push events into pending and into log
      s = { ...s, pendingEvents: events };
      for (const ev of events) s = pushLog(s, ev.title);

      return s;
    });
  }, []);

  const acknowledgeEvents = useCallback(() => {
    setState((prev) => (prev ? { ...prev, pendingEvents: [] } : prev));
  }, []);

  const buyGood = useCallback(
    (regionId: string, good: Good, qty: number): ActionResult => {
      return update((s) => {
        const region = s.regions[regionId];
        if (!region) throw new Error("Bölge bulunamadı");
        const item = region.market.find((m) => m.good === good);
        if (!item) throw new Error("Mal bulunamadı");
        if (item.stock < qty) throw new Error("Yeterli stok yok");
        const cost = item.price * qty;
        if (s.player.gold < cost) throw new Error("Yeterli altının yok");

        const newMarket = region.market.map((m) =>
          m.good === good ? { ...m, stock: m.stock - qty } : m,
        );
        const inv = [...s.player.inventory];
        const existing = inv.find((i) => i.good === good);
        if (existing) {
          existing.qty += qty;
        } else {
          inv.push({ good, qty });
        }

        const next: GameState = {
          ...s,
          player: { ...s.player, gold: s.player.gold - cost, inventory: inv },
          regions: { ...s.regions, [regionId]: { ...region, market: newMarket } },
        };
        return pushLog(next, `${qty} ${good} satın aldın. -${cost} altın.`);
      });
    },
    [update],
  );

  const buildBuilding = useCallback(
    (regionId: string, buildingId: BuildingId): ActionResult => {
      return update((s) => {
        const region = s.regions[regionId];
        if (!region) throw new Error("Bölge bulunamadı");
        if (region.ownerFactionId !== s.player.factionId)
          throw new Error("Bu bölge sana ait değil");
        const def = BUILDINGS.find((b) => b.id === buildingId);
        if (!def) throw new Error("Yapı tanımlı değil");
        const current = region.buildings[buildingId] ?? 0;
        if (current >= def.maxPerRegion) throw new Error("Bu bölgede üst sınır doldu");
        if (s.player.gold < def.cost) throw new Error("Yeterli altın yok");

        const next: GameState = {
          ...s,
          player: { ...s.player, gold: s.player.gold - def.cost },
          regions: {
            ...s.regions,
            [regionId]: {
              ...region,
              buildings: { ...region.buildings, [buildingId]: current + 1 },
            },
          },
        };
        return pushLog(next, `${def.name} inşa edildi. -${def.cost} altın.`);
      });
    },
    [update],
  );

  const appointGovernor = useCallback(
    (regionId: string, npcId: string): ActionResult => {
      return update((s) => {
        const region = s.regions[regionId];
        if (!region) throw new Error("Bölge bulunamadı");
        if (region.ownerFactionId !== s.player.factionId)
          throw new Error("Bu bölge sana ait değil");
        const npc = s.npcs[npcId];
        if (!npc || !npc.alive) throw new Error("Aday geçersiz");
        if (!npc.roles.includes("friend")) throw new Error("Önce arkadaş yapmalısın");

        const newNpc: NPC = {
          ...npc,
          roles: Array.from(new Set([...npc.roles.filter((r) => r !== "governor"), "governor"])) as NPCRole[],
        };
        const newNpcs = { ...s.npcs };
        if (region.governorId && region.governorId !== npcId) {
          const old = newNpcs[region.governorId];
          if (old) {
            newNpcs[region.governorId] = {
              ...old,
              roles: old.roles.filter((r) => r !== "governor"),
            };
          }
        }
        newNpcs[npcId] = newNpc;
        const next: GameState = {
          ...s,
          npcs: newNpcs,
          regions: { ...s.regions, [regionId]: { ...region, governorId: npcId } },
        };
        return pushLog(next, `${npc.firstName} ${npc.lastName} ${regionId} bölgesine vali atandı.`);
      });
    },
    [update],
  );

  const appointCouncil = useCallback(
    (slot: keyof Council, npcId: string): ActionResult => {
      return update((s) => {
        const npc = s.npcs[npcId];
        if (!npc || !npc.alive) throw new Error("Aday geçersiz");
        if (!npc.roles.includes("friend")) throw new Error("Sadece arkadaşlardan atayabilirsin");
        const next: GameState = {
          ...s,
          council: { ...s.council, [slot]: npcId },
        };
        const titles: Record<keyof Council, string> = {
          vezir: "Vezir",
          maresal: "Mareşal",
          hazinedar: "Hazinedar",
        };
        return pushLog(next, `${npc.firstName} ${npc.lastName} yeni ${titles[slot]} oldu.`);
      });
    },
    [update],
  );

  const invitePalace = useCallback(
    (npcId: string): ActionResult => {
      return update((s) => {
        const npc = s.npcs[npcId];
        if (!npc || !npc.alive) throw new Error("Geçersiz");
        if (s.player.prestige < 25) throw new Error("Yeterince prestijin yok");
        const newRoles = Array.from(new Set([...npc.roles, "friend"])) as NPCRole[];
        const next: GameState = {
          ...s,
          npcs: { ...s.npcs, [npcId]: { ...npc, roles: newRoles, invitedToPalace: true, opinion: Math.min(100, npc.opinion + 10) } },
        };
        return pushLog(next, `${npc.firstName} saraya davet edildi ve arkadaşın oldu.`);
      });
    },
    [update],
  );

  const befriend = useCallback(
    (npcId: string): ActionResult => {
      return update((s) => {
        const npc = s.npcs[npcId];
        if (!npc || !npc.alive) throw new Error("Geçersiz");
        const chance = 0.3 + npc.opinion / 200 + s.player.prestige / 200;
        if (Math.random() > chance) {
          return pushLog(s, `${npc.firstName} seninle dost olmayı reddetti.`);
        }
        const newRoles = Array.from(new Set([...npc.roles, "friend"])) as NPCRole[];
        const next: GameState = {
          ...s,
          npcs: {
            ...s.npcs,
            [npcId]: { ...npc, roles: newRoles, opinion: Math.min(100, npc.opinion + 8) },
          },
          player: { ...s.player, prestige: Math.min(100, s.player.prestige + 2) },
        };
        return pushLog(next, `${npc.firstName} ile arkadaş oldun.`);
      });
    },
    [update],
  );

  const romance = useCallback(
    (npcId: string): ActionResult => {
      return update((s) => {
        const npc = s.npcs[npcId];
        if (!npc || !npc.alive) throw new Error("Geçersiz");
        if (npc.gender === s.player.gender) throw new Error("Bu mümkün değil");
        const chance = 0.25 + npc.opinion / 200 + s.player.prestige / 250;
        if (Math.random() > chance) {
          return pushLog(s, `${npc.firstName} seni reddetti.`);
        }
        const next: GameState = {
          ...s,
          npcs: { ...s.npcs, [npcId]: { ...npc, opinion: Math.min(100, npc.opinion + 12) } },
        };
        return pushLog(next, `${npc.firstName} ile aranızda bir kıvılcım var.`);
      });
    },
    [update],
  );

  const marry = useCallback(
    (npcId: string): ActionResult => {
      return update((s) => {
        const npc = s.npcs[npcId];
        if (!npc || !npc.alive) throw new Error("Geçersiz");
        if (npc.gender === s.player.gender) throw new Error("Bu mümkün değil");
        if (npc.opinion < 50) throw new Error("Henüz seninle evlenmek istemez");
        const existingWife = Object.values(s.npcs).find(
          (n) => (n.roles.includes("wife") || n.roles.includes("husband")) && n.spouseId === s.player.id,
        );
        if (existingWife) throw new Error("Zaten evlisin");

        const role: NPCRole = s.player.gender === "male" ? "wife" : "husband";
        const newRoles = Array.from(
          new Set([...npc.roles.filter((r) => r !== "mistress"), role]),
        ) as NPCRole[];
        const next: GameState = {
          ...s,
          npcs: {
            ...s.npcs,
            [npcId]: {
              ...npc,
              roles: newRoles,
              lastName: s.player.lastName,
              spouseId: s.player.id,
              opinion: Math.min(100, npc.opinion + 15),
            },
          },
          player: { ...s.player, prestige: Math.min(100, s.player.prestige + 8) },
        };
        return pushLog(next, `${npc.firstName} ile evlendin. Halk şenleniyor.`);
      });
    },
    [update],
  );

  const takeMistress = useCallback(
    (npcId: string): ActionResult => {
      return update((s) => {
        const npc = s.npcs[npcId];
        if (!npc || !npc.alive) throw new Error("Geçersiz");
        if (npc.gender === s.player.gender) throw new Error("Bu mümkün değil");
        if (npc.roles.includes("wife") || npc.roles.includes("husband"))
          throw new Error("Eşin zaten");
        if (npc.opinion < 40) throw new Error("İlgilenmiyor");
        const newRoles = Array.from(new Set([...npc.roles, "mistress"])) as NPCRole[];
        const next: GameState = {
          ...s,
          npcs: { ...s.npcs, [npcId]: { ...npc, roles: newRoles } },
          player: { ...s.player, prestige: Math.max(0, s.player.prestige - 3) },
        };
        return pushLog(next, `${npc.firstName} metresinin oldu. Dedikodular dolaşıyor.`);
      });
    },
    [update],
  );

  const fight = useCallback(
    (npcId: string): ActionResult => {
      return update((s) => {
        const npc = s.npcs[npcId];
        if (!npc || !npc.alive) throw new Error("Geçersiz");
        const playerRoll = s.player.hp / 2 + randInt(0, 30);
        const npcRoll = npc.hp / 2 + randInt(0, 30);
        const playerDmg = Math.max(0, Math.round(npcRoll - 10));
        const npcDmg = Math.max(0, Math.round(playerRoll - 10));
        const newPlayerHp = Math.max(0, s.player.hp - Math.min(playerDmg, randInt(5, 25)));
        const newNpcHp = Math.max(0, npc.hp - Math.min(npcDmg, randInt(5, 35)));
        const won = newNpcHp <= 0 || newNpcHp < newPlayerHp;
        const next: GameState = {
          ...s,
          player: { ...s.player, hp: newPlayerHp },
          npcs: {
            ...s.npcs,
            [npcId]: {
              ...npc,
              hp: newNpcHp,
              alive: newNpcHp > 0,
              opinion: Math.max(0, npc.opinion - 20),
            },
          },
        };
        const text = won
          ? `${npc.firstName} ile döğüştün ve kazandın.`
          : `${npc.firstName} seni yendi.`;
        return pushLog(next, text);
      });
    },
    [update],
  );

  const imprison = useCallback(
    (npcId: string): ActionResult => {
      return update((s) => {
        const npc = s.npcs[npcId];
        if (!npc || !npc.alive) throw new Error("Geçersiz");
        if (!npc.regionId) throw new Error("Bölgesiz NPC zindana atılamaz");
        const region = s.regions[npc.regionId];
        if (!region || region.ownerFactionId !== s.player.factionId)
          throw new Error("Bu kişi senin bölgende değil");
        if (s.dungeon.includes(npcId)) throw new Error("Zaten zindanda");
        const newRoles = Array.from(new Set([...npc.roles, "imprisoned"])) as NPCRole[];
        const next: GameState = {
          ...s,
          npcs: { ...s.npcs, [npcId]: { ...npc, roles: newRoles, opinion: 0 } },
          dungeon: [...s.dungeon, npcId],
        };
        return pushLog(next, `${npc.firstName} zindana atıldı.`);
      });
    },
    [update],
  );

  const release = useCallback(
    (npcId: string): ActionResult => {
      return update((s) => {
        const npc = s.npcs[npcId];
        if (!npc) throw new Error("Geçersiz");
        const newRoles = npc.roles.filter((r) => r !== "imprisoned");
        const next: GameState = {
          ...s,
          npcs: { ...s.npcs, [npcId]: { ...npc, roles: newRoles, opinion: Math.min(100, npc.opinion + 15) } },
          dungeon: s.dungeon.filter((id) => id !== npcId),
        };
        return pushLog(next, `${npc.firstName} zindandan salıverildi.`);
      });
    },
    [update],
  );

  const trainSoldiers = useCallback(
    (count: number): ActionResult => {
      return update((s) => {
        const cost = count * 5;
        if (s.player.gold < cost) throw new Error("Yetersiz altın");
        const next: GameState = {
          ...s,
          soldiers: s.soldiers + count,
          player: { ...s.player, gold: s.player.gold - cost },
        };
        return pushLog(next, `${count} asker eğitildi. -${cost} altın.`);
      });
    },
    [update],
  );

  const speakGovernor = useCallback(
    (npcId: string): ActionResult => {
      return update((s) => {
        const npc = s.npcs[npcId];
        if (!npc) throw new Error("Geçersiz");
        if (s.player.prestige < 40)
          throw new Error("Bir vali ile konuşmak için yeterli prestijin yok (40+)");
        const gain = randInt(2, 6);
        const next: GameState = {
          ...s,
          player: { ...s.player, prestige: Math.min(100, s.player.prestige + gain) },
          npcs: { ...s.npcs, [npcId]: { ...npc, opinion: Math.min(100, npc.opinion + 5) } },
        };
        return pushLog(
          next,
          `Vali ${npc.firstName} ile diplomatik bir görüşme yaptın. +${gain} prestij.`,
        );
      });
    },
    [update],
  );

  const chooseHeir = useCallback(
    (childId: string): ActionResult => {
      return update((s) => {
        const child = s.npcs[childId];
        if (!child) throw new Error("Geçersiz");
        if (!child.parentIds?.includes(s.player.id)) throw new Error("Çocuğun değil");
        if (!child.alive) throw new Error("Hayatta değil");

        const newPlayer: Player = {
          id: child.id,
          firstName: child.firstName,
          lastName: child.lastName,
          gender: child.gender,
          age: child.age,
          hp: Math.max(60, child.hp),
          alive: true,
          prestige: Math.max(30, Math.round(s.player.prestige * 0.6)),
          gold: Math.round(s.player.gold * 0.7),
          factionId: s.player.factionId,
          homeRegionId: s.player.homeRegionId,
          inventory: s.player.inventory,
          title: s.player.title === "imparator" ? "kral" : s.player.title,
        };

        const newNpcs = { ...s.npcs };
        delete newNpcs[child.id];

        const next: GameState = {
          ...s,
          player: newPlayer,
          npcs: newNpcs,
        };
        const result = pushLog(
          next,
          `${child.firstName} ${child.lastName} tahta çıktı. Yeni hükümdar yaşa!`,
        );
        setNeedsHeir(false);
        return result;
      });
    },
    [update],
  );

  // ========== DIPLOMACY ==========
  const sendDiplomatic = useCallback(
    (factionId: string, action: "gift" | "greet" | "threat" | "peace"): ActionResult => {
      return update((s) => {
        if (!s.council.vezir) throw new Error("Önce bir Vezir atamalısın");
        if (factionId === s.player.factionId) throw new Error("Kendi krallığına diplomasi olmaz");
        const op = s.factionOpinion[factionId] ?? 50;
        let delta = 0;
        let goldCost = 0;
        let logMsg = "";
        if (action === "gift") {
          goldCost = 100;
          if (s.player.gold < goldCost) throw new Error("Yeterli altın yok");
          delta = 12;
          logMsg = "Hediye gönderildi.";
        } else if (action === "greet") {
          delta = 4;
          logMsg = "Selam gönderildi.";
        } else if (action === "threat") {
          delta = -15;
          logMsg = "Tehdit yollandı.";
        } else if (action === "peace") {
          if (!s.wars.includes(factionId)) throw new Error("Bu krallıkla savaşta değilsin");
          if (op + 30 < 50) throw new Error("Henüz barışı kabul etmezler");
          const newWars = s.wars.filter((w) => w !== factionId);
          const next: GameState = {
            ...s,
            wars: newWars,
            factionOpinion: { ...s.factionOpinion, [factionId]: Math.min(100, op + 20) },
            player: { ...s.player, gold: s.player.gold - 200 },
          };
          if (s.player.gold < 200) throw new Error("Barış için 200 altın gerek");
          return pushLog(next, `${getFactionById(factionId)?.name} ile barış sağlandı.`);
        }
        const next: GameState = {
          ...s,
          factionOpinion: { ...s.factionOpinion, [factionId]: Math.max(0, Math.min(100, op + delta)) },
          player: { ...s.player, gold: s.player.gold - goldCost },
        };
        return pushLog(next, `${getFactionById(factionId)?.name}: ${logMsg}`);
      });
    },
    [update],
  );

  // ========== WAR ==========
  const declareWar = useCallback(
    (factionId: string): ActionResult => {
      return update((s) => {
        if (!s.council.maresal) throw new Error("Önce bir Mareşal atamalısın");
        if (factionId === s.player.factionId) throw new Error("Kendine savaş açamazsın");
        if (s.wars.includes(factionId)) throw new Error("Zaten bu krallıkla savaştasın");

        // For confederations, require chief vote first
        const myGov = s.governments[s.player.factionId];
        if (myGov === "confederation") {
          throw new Error("Konfederasyon: Önce Şefler Konseyi'ne savaş teklifi sun");
        }

        const op = s.factionOpinion[factionId] ?? 50;
        const next: GameState = {
          ...s,
          wars: [...s.wars, factionId],
          factionOpinion: { ...s.factionOpinion, [factionId]: Math.max(0, op - 30) },
        };
        return pushLog(next, `${getFactionById(factionId)?.name} krallığına savaş ilan edildi.`);
      });
    },
    [update],
  );

  const dispatchArmy = useCallback(
    (regionId: string, soldiers: number): ActionResult => {
      return update((s) => {
        if (!s.council.maresal) throw new Error("Önce bir Mareşal atamalısın");
        const region = s.regions[regionId];
        if (!region) throw new Error("Bölge bulunamadı");
        if (region.ownerFactionId === s.player.factionId)
          throw new Error("Kendi bölgene saldıramazsın");
        if (!s.wars.includes(region.ownerFactionId))
          throw new Error("Bu krallıkla savaş halinde değilsin");
        if (s.soldiers < soldiers) throw new Error("Yeterli askerin yok");
        if (soldiers < 20) throw new Error("En az 20 asker yolla");

        const attackRoll = soldiers + randInt(0, 30);
        const defenseRoll = region.garrison + randInt(0, 30);
        const won = attackRoll > defenseRoll;
        const losses = won ? Math.round(soldiers * 0.25) : Math.round(soldiers * 0.6);

        let next: GameState = {
          ...s,
          soldiers: s.soldiers - losses,
        };

        if (won) {
          next = {
            ...next,
            regions: {
              ...s.regions,
              [regionId]: {
                ...region,
                ownerFactionId: s.player.factionId,
                garrison: soldiers - losses,
                governorId: undefined,
              },
            },
            player: { ...next.player, prestige: Math.min(100, s.player.prestige + 10) },
          };
          next = pushLog(next, `${region.id} fethedildi! -${losses} asker, +10 prestij.`);
        } else {
          next = pushLog(next, `${region.id} saldırısı başarısız. -${losses} asker.`);
        }

        // Imperial check after conquest
        const owned = Object.values(next.regions).filter(
          (r) => r.ownerFactionId === next.player.factionId,
        ).length;
        if (owned >= 10 && next.player.title !== "imparator") {
          next = { ...next, player: { ...next.player, title: "imparator" } };
          next = pushLog(next, `İmparator unvanını kazandın!`);
        }

        return next;
      });
    },
    [update],
  );

  // ========== CONFEDERATION VOTING ==========
  const proposeChiefVote = useCallback(
    (type: "war" | "peace" | "regime", targetFactionId?: string): ActionResult => {
      return update((s) => {
        const myGov = s.governments[s.player.factionId];
        if (myGov !== "confederation") throw new Error("Bu sadece konfederasyonlarda işler");
        if (s.activeProposal && !s.activeProposal.resolved)
          throw new Error("Zaten bir teklif görüşülüyor");

        // Tally chief votes (other regions of same faction)
        const myFactionRegions = Object.values(s.regions).filter(
          (r) => r.ownerFactionId === s.player.factionId,
        );
        let votesFor = 0;
        let votesAgainst = 0;
        for (const r of myFactionRegions) {
          if (r.id === s.player.homeRegionId) {
            votesFor += 1; // player votes yes
            continue;
          }
          const chiefId = r.chiefId;
          const chief = chiefId ? s.npcs[chiefId] : undefined;
          if (!chief || !chief.alive) {
            votesFor += 1;
            continue;
          }
          if (chief.opinion >= 50) votesFor += 1;
          else votesAgainst += 1;
        }
        const passed = votesFor > votesAgainst;
        const proposal: Proposal = {
          id: uid(),
          type,
          targetFactionId,
          votesFor,
          votesAgainst,
          resolved: true,
          passed,
        };

        let next: GameState = { ...s, activeProposal: proposal };
        const typeLabel =
          type === "war" ? "Savaş ilanı" : type === "peace" ? "Barış" : "Rejim değişikliği";
        next = pushLog(
          next,
          `Şefler Konseyi: ${typeLabel} ${passed ? "kabul edildi" : "reddedildi"} (${votesFor}-${votesAgainst}).`,
        );

        if (passed) {
          if (type === "war" && targetFactionId) {
            next = {
              ...next,
              wars: Array.from(new Set([...next.wars, targetFactionId])),
              factionOpinion: {
                ...next.factionOpinion,
                [targetFactionId]: Math.max(0, (next.factionOpinion[targetFactionId] ?? 50) - 30),
              },
            };
          } else if (type === "peace" && targetFactionId) {
            next = { ...next, wars: next.wars.filter((w) => w !== targetFactionId) };
          } else if (type === "regime") {
            // Regime change: confederation → kingdom
            if (next.player.prestige < 75)
              throw new Error("Rejim değişikliği için 75+ prestij gerek");
            if (next.soldiers < 200) throw new Error("Yeterli ordu yok (200+)");
            next = {
              ...next,
              governments: { ...next.governments, [next.player.factionId]: "kingdom" },
              player: { ...next.player, title: "kral" },
            };
            next = pushLog(next, `Konfederasyon yıkıldı. Cumhuriyet Krallığı kuruldu.`);
          }
        }
        return next;
      });
    },
    [update],
  );

  const attemptRegimeChange = useCallback((): ActionResult => {
    return update((s) => {
      const myGov = s.governments[s.player.factionId];
      if (myGov !== "confederation") throw new Error("Zaten konfederasyon değilsin");
      if (s.player.prestige < 75) throw new Error("Rejim değişikliği için 75+ prestij gerek");
      if (s.soldiers < 200) throw new Error("Yeterli ordu yok (en az 200)");
      // Direct attempt without vote (fails if chiefs disagree majority)
      let votesFor = 1;
      let votesAgainst = 0;
      const regions = Object.values(s.regions).filter(
        (r) => r.ownerFactionId === s.player.factionId,
      );
      for (const r of regions) {
        if (r.id === s.player.homeRegionId) continue;
        const chief = r.chiefId ? s.npcs[r.chiefId] : undefined;
        if (!chief || !chief.alive) {
          votesFor += 1;
          continue;
        }
        if (chief.opinion >= 60) votesFor += 1;
        else votesAgainst += 1;
      }
      if (votesFor > votesAgainst) {
        const next: GameState = {
          ...s,
          governments: { ...s.governments, [s.player.factionId]: "kingdom" },
          player: { ...s.player, title: "kral" },
        };
        return pushLog(next, `Rejim değişti! Cumhuriyet Krallığı kuruldu (${votesFor}-${votesAgainst}).`);
      }
      return pushLog(s, `Rejim değişikliği reddedildi (${votesFor}-${votesAgainst}). Şefler kabul etmedi.`);
    });
  }, [update]);

  const value = useMemo<GameContextType>(
    () => ({
      state,
      loading,
      hasSave,
      startNewGame,
      loadGame,
      saveGame,
      deleteSave,
      nextTurn,
      acknowledgeEvents,
      buyGood,
      buildBuilding,
      appointGovernor,
      appointCouncil,
      invitePalace,
      befriend,
      romance,
      marry,
      takeMistress,
      fight,
      imprison,
      release,
      trainSoldiers,
      speakGovernor,
      chooseHeir,
      sendDiplomatic,
      declareWar,
      dispatchArmy,
      proposeChiefVote,
      attemptRegimeChange,
      needsHeir,
    }),
    [
      state,
      loading,
      hasSave,
      startNewGame,
      loadGame,
      saveGame,
      deleteSave,
      nextTurn,
      acknowledgeEvents,
      buyGood,
      buildBuilding,
      appointGovernor,
      appointCouncil,
      invitePalace,
      befriend,
      romance,
      marry,
      takeMistress,
      fight,
      imprison,
      release,
      trainSoldiers,
      speakGovernor,
      chooseHeir,
      sendDiplomatic,
      declareWar,
      dispatchArmy,
      proposeChiefVote,
      attemptRegimeChange,
      needsHeir,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextType {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within GameProvider");
  return ctx;
}

export { getRegionById, getFactionById, GOOD_BASE_PRICE };
