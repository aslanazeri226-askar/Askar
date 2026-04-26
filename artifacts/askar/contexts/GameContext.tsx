import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { FACTIONS, getRegionById, getFactionById, GOOD_BASE_PRICE, type Good } from "@/lib/gameData";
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
  | "mistress"
  | "child"
  | "imprisoned"
  | "council";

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
  // Whether this NPC has been "invited to palace" (so eligible for council)
  invitedToPalace?: boolean;
};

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
};

export type RegionState = {
  id: string;
  ownerFactionId: string;
  governorId?: string;
  market: { good: Good; price: number; stock: number }[];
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
  buyGood: (regionId: string, good: Good, qty: number) => ActionResult;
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
  needsHeir: boolean;
};

const SAVE_KEY = "askar.save.v1";
const SESSION_KEY = "askar.session.v1";

const GameContext = createContext<GameContextType | null>(null);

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
  };

  const npcs: Record<string, NPC> = {};
  const regions: Record<string, RegionState> = {};

  for (const f of FACTIONS) {
    for (const r of f.regions) {
      regions[r.id] = {
        id: r.id,
        ownerFactionId: f.id,
        market: buildInitialMarket(r.good),
      };

      // 3 townspeople
      for (let i = 0; i < 3; i++) {
        const g = randomGender();
        const name = randomName(g);
        const id = uid();
        npcs[id] = {
          id,
          firstName: name.firstName,
          lastName: name.lastName,
          gender: g,
          age: randInt(16, 60),
          hp: randInt(60, 100),
          alive: true,
          factionId: f.id,
          regionId: r.id,
          roles: ["townsperson"],
          prestige: randInt(5, 30),
        };
      }

      // 1 merchant
      {
        const g = randomGender();
        const name = randomName(g);
        const id = uid();
        npcs[id] = {
          id,
          firstName: name.firstName,
          lastName: name.lastName,
          gender: g,
          age: randInt(25, 55),
          hp: randInt(70, 100),
          alive: true,
          factionId: f.id,
          regionId: r.id,
          roles: ["merchant"],
          prestige: randInt(20, 50),
        };
      }
    }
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
        text: `Tahta çıktın. ${faction.name} hükümdarı oldun. Halkın seni izliyor.`,
      },
    ],
  };
}

function pushLog(state: GameState, text: string): GameState {
  const log: LogEntry = { id: uid(), year: state.year, text };
  return { ...state, logs: [log, ...state.logs].slice(0, 80) };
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

  // Auto-persist on every state change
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

      // Age player
      const newAge = s.player.age + 1;
      let newHp = s.player.hp;
      // Random life events
      const events: string[] = [];
      const roll = Math.random();
      if (roll < 0.18) {
        const dmg = randInt(3, 12);
        newHp = Math.max(0, newHp - dmg);
        events.push(`Hastalandın. -${dmg} can.`);
      } else if (roll < 0.32) {
        const heal = randInt(2, 8);
        newHp = Math.min(100, newHp + heal);
        events.push(`Şifacılar seni iyileştirdi. +${heal} can.`);
      } else if (roll < 0.42) {
        const gain = randInt(20, 100);
        s = { ...s, player: { ...s.player, gold: s.player.gold + gain } };
        events.push(`Hazineye vergi geldi. +${gain} altın.`);
      } else if (roll < 0.5) {
        const loss = randInt(15, 60);
        s = { ...s, player: { ...s.player, gold: Math.max(0, s.player.gold - loss) } };
        events.push(`Saray masrafları arttı. -${loss} altın.`);
      }

      s = { ...s, player: { ...s.player, age: newAge, hp: newHp } };

      // Wife pregnancy check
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
        };
        events.push(`Bir ${g === "male" ? "oğlun" : "kızın"} doğdu: ${name.firstName}.`);
      }

      // Mistress pregnancy (rarer, illegitimate child)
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
        };
        events.push(`Bir gayri meşru çocuğun dünyaya geldi: ${name.firstName}.`);
      }

      // Age all NPCs + death check
      const newNpcs: Record<string, NPC> = {};
      for (const n of Object.values(s.npcs)) {
        if (!n.alive) {
          newNpcs[n.id] = n;
          continue;
        }
        const updated: NPC = { ...n, age: n.age + 1 };
        if (deathCheck(updated.age, updated.hp)) {
          updated.alive = false;
          updated.hp = 0;
          events.push(`${n.firstName} ${n.lastName} hayata gözlerini yumdu.`);
        }
        newNpcs[n.id] = updated;
      }
      s = { ...s, npcs: newNpcs };

      // Log events
      for (const ev of events) s = pushLog(s, ev);

      // Player death check
      if (deathCheck(s.player.age, s.player.hp) || s.player.hp <= 0) {
        s = { ...s, player: { ...s.player, alive: false, hp: 0 } };
        s = pushLog(s, `${s.player.firstName} ${s.player.lastName} ${s.player.age} yaşında öldü.`);
        setNeedsHeir(true);
      }

      // Yearly prestige drift
      const drift = randInt(-2, 3);
      s = { ...s, player: { ...s.player, prestige: Math.max(0, Math.min(100, s.player.prestige + drift)) } };

      // Restock markets a bit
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
        };
      }
      s = { ...s, regions: newRegions };

      return s;
    });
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
        // Remove old governor role from any other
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
          npcs: { ...s.npcs, [npcId]: { ...npc, roles: newRoles, invitedToPalace: true } },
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
        const success = Math.random() < 0.6 + s.player.prestige / 200;
        if (!success) {
          return pushLog(s, `${npc.firstName} seninle dost olmayı reddetti.`);
        }
        const newRoles = Array.from(new Set([...npc.roles, "friend"])) as NPCRole[];
        const next: GameState = {
          ...s,
          npcs: { ...s.npcs, [npcId]: { ...npc, roles: newRoles } },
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
        const success = Math.random() < 0.5 + s.player.prestige / 200;
        if (!success) {
          return pushLog(s, `${npc.firstName} seni reddetti.`);
        }
        return pushLog(s, `${npc.firstName} ile aranızda bir kıvılcım var.`);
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
        const existingWife = Object.values(s.npcs).find(
          (n) => n.roles.includes("wife") && n.alive,
        );
        if (existingWife) throw new Error("Zaten evlisin");

        const newRoles = Array.from(
          new Set([...npc.roles.filter((r) => r !== "mistress"), "wife"]),
        ) as NPCRole[];
        const next: GameState = {
          ...s,
          npcs: { ...s.npcs, [npcId]: { ...npc, roles: newRoles, lastName: s.player.lastName } },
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
        if (npc.roles.includes("wife")) throw new Error("Eşin zaten");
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
          npcs: { ...s.npcs, [npcId]: { ...npc, hp: newNpcHp, alive: newNpcHp > 0 } },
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
          npcs: { ...s.npcs, [npcId]: { ...npc, roles: newRoles } },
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
          npcs: { ...s.npcs, [npcId]: { ...npc, roles: newRoles } },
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
      buyGood,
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
      buyGood,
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

// Export helpers
export { getRegionById, getFactionById, GOOD_BASE_PRICE };
