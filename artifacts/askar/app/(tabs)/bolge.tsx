import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { NPCRow, NPCSheet } from "@/components/NPCSheet";
import {
  Body,
  Button,
  Card,
  Divider,
  Label,
  Row,
  StatPill,
  SubTitle,
  Title,
} from "@/components/Themed";
import { useColors } from "@/hooks/useColors";
import { useGame, type NPC } from "@/contexts/GameContext";
import { BUILDINGS, FACTIONS, getRegionById, type BuildingId } from "@/lib/gameData";
import { error as errSfx, success, tap } from "@/lib/sfx";

type SubSheet = null | "council";

export default function BolgeTab() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const game = useGame();
  const state = game.state;

  const [openRegion, setOpenRegion] = useState<string | null>(null);
  const [selectedNpc, setSelectedNpc] = useState<NPC | null>(null);
  const [pickingGovernor, setPickingGovernor] = useState<string | null>(null);
  const [subSheet, setSubSheet] = useState<SubSheet>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;

  if (!state) return null;

  const myFaction = FACTIONS.find((f) => f.id === state.player.factionId);
  if (!myFaction) return null;

  // Filter to only player faction's regions (active country)
  const myRegions = myFaction.regions.filter((r) => {
    const rs = state.regions[r.id];
    return rs && rs.ownerFactionId === state.player.factionId;
  });

  const myGov = state.governments[state.player.factionId];
  const isConfed = myGov === "confederation";

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: topPad, paddingHorizontal: 16, paddingBottom: 24 }}
      >
        <Label>Bölge</Label>
        <Title style={{ marginTop: 2 }}>{myFaction.name}</Title>
        <SubTitle style={{ marginTop: 4 }}>
          Sadece kendi krallığının eyaletlerini görüyorsun. Bina inşa et, vali ata, halkı yönet.
        </SubTitle>

        <View style={{ height: 14 }} />

        {/* Şefler Konseyi square */}
        <Pressable
          onPress={() => {
            tap();
            setSubSheet("council");
          }}
          style={({ pressed }) => ({
            backgroundColor: c.card,
            borderWidth: 1.5,
            borderColor: c.gold,
            borderRadius: 14,
            padding: 16,
            opacity: pressed ? 0.85 : 1,
            marginBottom: 14,
          })}
        >
          <Row style={{ justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ flex: 1 }}>
              <Row style={{ alignItems: "center", gap: 8 }}>
                <Text style={{ fontSize: 22 }}>🪶</Text>
                <Title style={{ fontSize: 16 }}>Şefler Konseyi</Title>
              </Row>
              <SubTitle style={{ marginTop: 4 }}>
                {isConfed
                  ? "Savaş, barış ve rejim oylamaları"
                  : "Krallık → Konseyi gözden geçir"}
              </SubTitle>
            </View>
            <Feather name="chevron-right" size={20} color={c.gold} />
          </Row>
        </Pressable>

        {/* My regions */}
        <Label>Eyaletlerim ({myRegions.length})</Label>
        <View style={{ height: 8 }} />

        {myRegions.length === 0 ? (
          <Card>
            <Body>Hiç eyaletin yok. Mareşal aracılığıyla fetih yap.</Body>
          </Card>
        ) : (
          <View style={{ gap: 8 }}>
            {myRegions.map((r) => {
              const rs = state.regions[r.id];
              const governor = rs?.governorId ? state.npcs[rs.governorId] : undefined;
              const totalBuildings = rs
                ? rs.buildings.kisla +
                  rs.buildings.pazar +
                  rs.buildings.ahir +
                  rs.buildings.tarla
                : 0;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => {
                    tap();
                    setOpenRegion(r.id);
                  }}
                  style={({ pressed }) => ({
                    backgroundColor: c.card,
                    borderWidth: 1,
                    borderColor: c.border,
                    borderRadius: 12,
                    padding: 12,
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <Row style={{ justifyContent: "space-between", alignItems: "center" }}>
                    <Row style={{ alignItems: "center", flex: 1 }}>
                      <View
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 10,
                          backgroundColor: c.parchmentDark,
                          alignItems: "center",
                          justifyContent: "center",
                          marginRight: 12,
                          borderWidth: 1,
                          borderColor: myFaction.color,
                        }}
                      >
                        <Text style={{ fontSize: 22 }}>{r.icon}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            color: c.foreground,
                            fontFamily: "Inter_700Bold",
                            fontSize: 14,
                          }}
                        >
                          {r.name}
                          {r.capital ? "  · Başkent" : ""}
                        </Text>
                        <Text
                          style={{
                            color: c.mutedForeground,
                            fontFamily: "Inter_500Medium",
                            fontSize: 12,
                            marginTop: 2,
                          }}
                        >
                          {governor
                            ? `Vali: ${governor.firstName}`
                            : "Vali atanmamış"}{" "}
                          · 🏗 {totalBuildings} · 🛡 {rs?.garrison ?? 0}
                        </Text>
                      </View>
                    </Row>
                    <Feather name="chevron-right" size={20} color={c.mutedForeground} />
                  </Row>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <RegionDetailSheet
        regionId={openRegion}
        onClose={() => setOpenRegion(null)}
        onPickNpc={(n) => {
          setSelectedNpc(n);
          setOpenRegion(null);
        }}
        onAppointGovernorPick={(rid) => {
          setOpenRegion(null);
          setPickingGovernor(rid);
        }}
      />

      <Sheet
        visible={!!pickingGovernor}
        title="Vali Ata"
        onClose={() => setPickingGovernor(null)}
      >
        <SubTitle>Sadece arkadaşların vali olabilir.</SubTitle>
        <View style={{ height: 10 }} />
        {Object.values(state.npcs)
          .filter((n) => n.alive && n.roles.includes("friend"))
          .map((f) => (
            <NPCRow
              key={f.id}
              npc={f}
              trailing={
                <Button
                  title="Ata"
                  size="sm"
                  variant="primary"
                  onPress={() => {
                    if (!pickingGovernor) return;
                    const r = game.appointGovernor(pickingGovernor, f.id);
                    if (r.ok) {
                      success();
                      setPickingGovernor(null);
                    } else {
                      errSfx();
                    }
                  }}
                />
              }
              onPress={() => {
                setSelectedNpc(f);
                setPickingGovernor(null);
              }}
            />
          ))}
        {Object.values(state.npcs).filter((n) => n.alive && n.roles.includes("friend")).length ===
          0 && <EmptyState text="Önce arkadaş edin ve saraya davet et." />}
      </Sheet>

      <CouncilSheet visible={subSheet === "council"} onClose={() => setSubSheet(null)} />

      <NPCSheet npc={selectedNpc} onClose={() => setSelectedNpc(null)} />
    </View>
  );
}

// ========== Şefler Konseyi Sheet ==========
function CouncilSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const c = useColors();
  const game = useGame();
  const state = game.state;
  const [warTarget, setWarTarget] = useState<string | null>(null);

  if (!state) return null;
  const myGov = state.governments[state.player.factionId];
  const isConfed = myGov === "confederation";
  const otherFactions = FACTIONS.filter((f) => f.id !== state.player.factionId);

  const myRegions = Object.values(state.regions).filter(
    (r) => r.ownerFactionId === state.player.factionId,
  );
  const chiefs = myRegions
    .map((r) => (r.chiefId ? state.npcs[r.chiefId] : undefined))
    .filter((n): n is NonNullable<typeof n> => !!n);

  return (
    <Sheet visible={visible} title="Şefler Konseyi" onClose={onClose}>
      <Card style={{ marginBottom: 12 }}>
        <Row style={{ alignItems: "center", justifyContent: "space-between" }}>
          <View>
            <Label>Yönetim Türü</Label>
            <Title style={{ marginTop: 2, fontSize: 16 }}>
              {isConfed ? "Konfederasyon" : "Krallık"}
            </Title>
          </View>
          <Text style={{ fontSize: 28 }}>{isConfed ? "🪶" : "👑"}</Text>
        </Row>
        <Divider />
        <Body>
          {isConfed
            ? "Konfederasyonda her eyaletin Şef'i vardır. Savaş, barış ve rejim değişikliği oylama gerektirir."
            : "Krallığın resmen kuruldu. Mutlak otoritesin."}
        </Body>
      </Card>

      <Label>Şefler ({chiefs.length})</Label>
      <View style={{ height: 8 }} />
      {chiefs.length === 0 ? (
        <EmptyState text="Hiç şef yok." />
      ) : (
        chiefs.map((ch) => (
          <Card key={ch.id} style={{ marginBottom: 6 }}>
            <Row style={{ justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Body style={{ fontFamily: "Inter_700Bold" }}>
                  {ch.id === state.player.id ? "👑 Sen" : `🪶 ${ch.firstName} ${ch.lastName}`}
                </Body>
                <SubTitle style={{ marginTop: 2 }}>
                  {ch.regionId} · Beğeni {ch.opinion}/100
                </SubTitle>
              </View>
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor:
                    ch.opinion > 50 ? c.forest : ch.opinion > 30 ? c.gold : c.crimson,
                }}
              />
            </Row>
          </Card>
        ))
      )}

      {isConfed && (
        <>
          <Divider />
          <Label>Oylamalar</Label>
          <View style={{ height: 8 }} />

          <Card style={{ marginBottom: 10 }}>
            <Title style={{ fontSize: 14 }}>Savaş Teklif Et</Title>
            <Body style={{ marginTop: 6 }}>
              Bir krallığa savaş teklifi sun. Şefler oy verir, çoğunluk kabul ederse savaş başlar.
            </Body>
            <View style={{ height: 8 }} />
            <Row style={{ flexWrap: "wrap", gap: 6 }}>
              {otherFactions.map((f) => {
                const isWar = state.wars.includes(f.id);
                return (
                  <View key={f.id} style={{ flex: 1, minWidth: 120 }}>
                    <Button
                      title={isWar ? `${f.banner} (savaşta)` : `${f.banner} ${f.name}`}
                      size="sm"
                      variant={warTarget === f.id ? "danger" : "secondary"}
                      onPress={() => setWarTarget(warTarget === f.id ? null : f.id)}
                    />
                  </View>
                );
              })}
            </Row>
            <View style={{ height: 8 }} />
            <Button
              title={warTarget ? `Savaşı Oyla → ${warTarget}` : "Önce hedef seç"}
              variant="danger"
              disabled={!warTarget}
              onPress={() => {
                if (!warTarget) return;
                const r = game.proposeChiefVote("war", warTarget);
                r.ok ? success() : errSfx();
                setWarTarget(null);
              }}
            />
          </Card>

          <Card style={{ marginBottom: 10 }}>
            <Title style={{ fontSize: 14 }}>Barış Teklif Et</Title>
            <Body style={{ marginTop: 6 }}>Aktif savaşlardan birini şeflere oylat.</Body>
            <View style={{ height: 8 }} />
            {state.wars.length === 0 ? (
              <Body style={{ color: c.mutedForeground }}>Aktif savaş yok.</Body>
            ) : (
              state.wars.map((w) => {
                const f = FACTIONS.find((x) => x.id === w);
                return (
                  <View key={w} style={{ marginBottom: 6 }}>
                    <Button
                      title={`${f?.banner ?? ""} ${f?.name ?? w} ile barışı oyla`}
                      size="sm"
                      variant="primary"
                      onPress={() => {
                        const r = game.proposeChiefVote("peace", w);
                        r.ok ? success() : errSfx();
                      }}
                    />
                  </View>
                );
              })
            )}
          </Card>

          <Card style={{ marginBottom: 10, borderColor: c.gold }}>
            <Title style={{ fontSize: 14, color: c.gold }}>Rejim Değişikliği</Title>
            <Body style={{ marginTop: 6 }}>
              Konfederasyonu yık ve Cumhuriyet Krallığı kur. Gerekli: 75+ prestij, 200+ asker, ve
              şeflerin çoğunluk desteği.
            </Body>
            <View style={{ height: 6 }} />
            <Row style={{ flexWrap: "wrap", gap: 6 }}>
              <StatPill label="Prestij" value={`${state.player.prestige}/75`} />
              <StatPill label="Asker" value={`${state.soldiers}/200`} />
            </Row>
            <View style={{ height: 8 }} />
            <Button
              title="Cumhuriyet Krallığı'nı Kur"
              variant="gold"
              onPress={() => {
                const r = game.attemptRegimeChange();
                r.ok ? success() : errSfx();
              }}
            />
          </Card>
        </>
      )}

      {!isConfed && (
        <Card>
          <Body>Mutlak otoritesin. Tüm savaş, barış ve ittifak kararları senin yetkin altında.</Body>
        </Card>
      )}

      {state.activeProposal && (
        <Card style={{ marginTop: 12, borderColor: state.activeProposal.passed ? c.forest : c.crimson }}>
          <Label>Son Oylama</Label>
          <Body style={{ marginTop: 6 }}>
            {state.activeProposal.type === "war"
              ? "Savaş ilanı"
              : state.activeProposal.type === "peace"
                ? "Barış"
                : "Rejim değişikliği"}{" "}
            · {state.activeProposal.passed ? "Kabul" : "Red"} (
            {state.activeProposal.votesFor}-{state.activeProposal.votesAgainst})
          </Body>
        </Card>
      )}
    </Sheet>
  );
}

// ========== Region Detail (with Buildings) ==========
function RegionDetailSheet({
  regionId,
  onClose,
  onPickNpc,
  onAppointGovernorPick,
}: {
  regionId: string | null;
  onClose: () => void;
  onPickNpc: (n: NPC) => void;
  onAppointGovernorPick: (rid: string) => void;
}) {
  const c = useColors();
  const game = useGame();
  const state = game.state;
  const data = useMemo(() => (regionId ? getRegionById(regionId) : null), [regionId]);

  if (!regionId || !state || !data) return null;
  const region = state.regions[regionId];
  if (!region) return null;

  const inhabitants = Object.values(state.npcs).filter(
    (n) => n.regionId === regionId && n.alive,
  );
  const merchants = inhabitants.filter((n) => n.roles.includes("merchant"));
  const towns = inhabitants.filter(
    (n) => !n.roles.includes("merchant") && !n.roles.includes("governor"),
  );
  const governor = region.governorId ? state.npcs[region.governorId] : undefined;
  const isMine = region.ownerFactionId === state.player.factionId;

  return (
    <Sheet visible title={data.region.name} onClose={onClose}>
      <Row style={{ flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <StatPill label="Krallık" value={data.faction.name} />
        <StatPill label="Ünlü" value={data.region.good} />
        <StatPill label="Garnizon" value={region.garrison} />
        {isMine && <StatPill label="Sahip" value="Sen" color={c.gold} />}
      </Row>

      {/* Buildings (only if mine) */}
      {isMine && (
        <>
          <Label>Yapılar</Label>
          <View style={{ height: 8 }} />
          {BUILDINGS.map((b) => {
            const count = region.buildings[b.id as BuildingId] ?? 0;
            const max = b.maxPerRegion;
            const cantAfford = state.player.gold < b.cost;
            const maxed = count >= max;
            return (
              <Card key={b.id} style={{ marginBottom: 8 }}>
                <Row style={{ alignItems: "center", justifyContent: "space-between" }}>
                  <Row style={{ alignItems: "center", flex: 1 }}>
                    <Text style={{ fontSize: 26, marginRight: 10 }}>{b.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Body style={{ fontFamily: "Inter_700Bold" }}>
                        {b.name} ({count}/{max})
                      </Body>
                      <SubTitle style={{ marginTop: 2 }}>
                        {b.desc} · {b.perTurn}
                      </SubTitle>
                    </View>
                  </Row>
                  <Button
                    title={maxed ? "Dolu" : `İnşa (${b.cost}g)`}
                    size="sm"
                    variant={maxed ? "ghost" : "gold"}
                    disabled={maxed || cantAfford}
                    onPress={() => {
                      const r = game.buildBuilding(regionId, b.id as BuildingId);
                      r.ok ? success() : errSfx();
                    }}
                  />
                </Row>
              </Card>
            );
          })}
          <Divider />
        </>
      )}

      {/* Governor */}
      <Label>Vali</Label>
      <View style={{ height: 8 }} />
      {governor ? (
        <NPCRow npc={governor} onPress={() => onPickNpc(governor)} />
      ) : (
        <View
          style={{
            padding: 14,
            backgroundColor: c.muted,
            borderRadius: 12,
            marginBottom: 8,
          }}
        >
          <Body>Bu bölgede vali yok.</Body>
        </View>
      )}
      {isMine && (
        <Button
          title={governor ? "Yeni Vali Ata" : "Vali Ata"}
          variant="gold"
          size="sm"
          onPress={() => onAppointGovernorPick(regionId)}
        />
      )}

      <Divider />

      {/* Townspeople */}
      <Label>Şehir Halkı</Label>
      <View style={{ height: 8 }} />
      {towns.length === 0 ? (
        <EmptyState text="Bu bölgede tanıdığın kimse yok." />
      ) : (
        towns.map((n) => <NPCRow key={n.id} npc={n} onPress={() => onPickNpc(n)} />)
      )}

      <Divider />

      {/* Merchants */}
      <Label>Tüccar</Label>
      <View style={{ height: 8 }} />
      {merchants.length === 0 ? (
        <EmptyState text="Tüccar yok." />
      ) : (
        merchants.map((n) => <NPCRow key={n.id} npc={n} onPress={() => onPickNpc(n)} />)
      )}

      <Divider />

      <Label>Pazar</Label>
      <View style={{ height: 8 }} />
      <Body>
        Bu bölgenin pazarına Harita sekmesinden ulaşabilirsin. Bölgenin ünlü malı{" "}
        <Text style={{ fontFamily: "Inter_700Bold" }}>{data.region.good}</Text> burada en ucuzdur.
      </Body>
    </Sheet>
  );
}

function EmptyState({ text }: { text: string }) {
  const c = useColors();
  return (
    <View
      style={{
        padding: 18,
        backgroundColor: c.muted,
        borderRadius: 12,
        alignItems: "center",
        marginBottom: 8,
      }}
    >
      <Feather name="moon" size={18} color={c.mutedForeground} />
      <Text
        style={{
          color: c.mutedForeground,
          fontFamily: "Inter_500Medium",
          fontSize: 13,
          marginTop: 8,
          textAlign: "center",
        }}
      >
        {text}
      </Text>
    </View>
  );
}

function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const c = useColors();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: c.background,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingTop: 12,
            paddingBottom: 36,
            maxHeight: "92%",
            borderTopWidth: 1,
            borderColor: c.border,
          }}
        >
          <View
            style={{
              alignSelf: "center",
              width: 48,
              height: 5,
              borderRadius: 3,
              backgroundColor: c.border,
              marginBottom: 12,
            }}
          />
          <Row style={{ paddingHorizontal: 18, justifyContent: "space-between" }}>
            <Title>{title}</Title>
            <Pressable
              onPress={() => {
                tap();
                onClose();
              }}
              hitSlop={10}
            >
              <Feather name="x" size={24} color={c.foreground} />
            </Pressable>
          </Row>
          <Divider />
          <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24 }}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
