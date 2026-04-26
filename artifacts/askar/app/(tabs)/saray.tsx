import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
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
import {
  getFactionById,
  useGame,
  type Council,
  type NPC,
} from "@/contexts/GameContext";
import { FACTIONS } from "@/lib/gameData";
import { error as errSfx, success, tap } from "@/lib/sfx";

type CouncilSlot = keyof Council;

const SLOT_LABEL: Record<CouncilSlot, string> = {
  vezir: "Vezir",
  maresal: "Mareşal",
  hazinedar: "Hazinedar",
};

const SLOT_DESC: Record<CouncilSlot, string> = {
  vezir: "Diplomasi → diğer hanedanlara mesaj",
  maresal: "Savaş ilanı ve ordu sevki",
  hazinedar: "Hazinenin koruyucusu",
};

const SLOT_ICON: Record<CouncilSlot, string> = {
  vezir: "📜",
  maresal: "⚔️",
  hazinedar: "🪙",
};

type Section = "council" | "soldiers" | "dungeon" | "diplomacy" | "war" | null;

export default function SarayTab() {
  const c = useColors();
  const game = useGame();
  const insets = useSafeAreaInsets();
  const state = game.state;
  const [section, setSection] = useState<Section>(null);
  const [pickingSlot, setPickingSlot] = useState<CouncilSlot | null>(null);
  const [selectedNpc, setSelectedNpc] = useState<NPC | null>(null);

  const friends = useMemo(() => {
    if (!state) return [] as NPC[];
    return Object.values(state.npcs).filter((n) => n.roles.includes("friend") && n.alive);
  }, [state]);

  const dungeonNpcs = useMemo(() => {
    if (!state) return [] as NPC[];
    return state.dungeon.map((id) => state.npcs[id]).filter((n): n is NPC => !!n);
  }, [state]);

  if (!state) return null;

  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;
  const myFaction = getFactionById(state.player.factionId);
  const myGov = state.governments[state.player.factionId];
  const isConfed = myGov === "confederation";
  const otherFactions = FACTIONS.filter((f) => f.id !== state.player.factionId);

  const ownedRegionCount = Object.values(state.regions).filter(
    (r) => r.ownerFactionId === state.player.factionId,
  ).length;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: topPad, paddingHorizontal: 16, paddingBottom: 24 }}
      >
        <Label>Saray</Label>
        <Title style={{ marginTop: 2 }}>İktidar Salonu</Title>
        <SubTitle style={{ marginTop: 4 }}>
          Konseyini ata, diplomasi yürüt, ordunu sevk et.
        </SubTitle>

        <View style={{ height: 14 }} />

        <Card>
          <Row style={{ justifyContent: "space-between", alignItems: "center" }}>
            <View>
              <Label>Yönetim</Label>
              <Title style={{ marginTop: 2, fontSize: 18 }}>
                {isConfed ? "Konfederasyon" : "Krallık"}
              </Title>
              <SubTitle style={{ marginTop: 2 }}>
                {myFaction?.banner} {myFaction?.name}
              </SubTitle>
            </View>
            <View style={{ alignItems: "flex-end", gap: 6 }}>
              <StatPill label="Eyalet" value={`${ownedRegionCount}/13`} color={c.gold} />
              {ownedRegionCount >= 10 && (
                <StatPill label="Ünvan" value="👑 İmparator" color={c.gold} />
              )}
            </View>
          </Row>
        </Card>

        <View style={{ height: 14 }} />

        <Row style={{ gap: 12 }}>
          <Square
            icon="users"
            title="Konsey"
            subtitle="3 makam"
            onPress={() => setSection("council")}
          />
          <Square
            icon="shield"
            title="Askerler"
            subtitle={`${state.soldiers} er`}
            onPress={() => setSection("soldiers")}
          />
          <Square
            icon="lock"
            title="Zindan"
            subtitle={`${state.dungeon.length} mahkum`}
            onPress={() => setSection("dungeon")}
          />
        </Row>

        <View style={{ height: 12 }} />

        <Row style={{ gap: 12 }}>
          <Square
            icon="message-square"
            title="Diplomasi"
            subtitle={state.council.vezir ? "Vezir hazır" : "Vezir gerekir"}
            onPress={() => setSection("diplomacy")}
          />
          <Square
            icon="zap"
            title="Savaş"
            subtitle={`${state.wars.length} aktif savaş`}
            onPress={() => setSection("war")}
          />
        </Row>

        <View style={{ height: 18 }} />

        <Card>
          <Label>Hızlı Bakış</Label>
          <View style={{ height: 8 }} />
          <Row style={{ flexWrap: "wrap", gap: 8 }}>
            <StatPill label="Asker" value={state.soldiers} />
            <StatPill label="Mahkum" value={state.dungeon.length} />
            <StatPill label="Dost" value={friends.length} />
          </Row>
          <Divider />
          <Body>
            {isConfed
              ? "Konfederasyon yönetimi: Savaş ve barış kararları için Şefler Konseyi (Bölge sekmesinde) oylama gerekir."
              : "Krallık yönetimi: Savaş, barış ve ittifaklarda mutlak otoritesin."}
          </Body>
        </Card>
      </ScrollView>

      {/* Council */}
      <Sheet visible={section === "council"} title="Konsey" onClose={() => setSection(null)}>
        {(["vezir", "maresal", "hazinedar"] as CouncilSlot[]).map((slot) => {
          const id = state.council[slot];
          const npc = id ? state.npcs[id] : undefined;
          return (
            <Card key={slot} style={{ marginBottom: 12 }}>
              <Row style={{ justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ flex: 1 }}>
                  <Row style={{ alignItems: "center", gap: 8 }}>
                    <Text style={{ fontSize: 18 }}>{SLOT_ICON[slot]}</Text>
                    <Label>{SLOT_LABEL[slot]}</Label>
                  </Row>
                  <Body style={{ marginTop: 4 }}>{SLOT_DESC[slot]}</Body>
                  {npc && (
                    <Text
                      style={{
                        marginTop: 6,
                        color: c.foreground,
                        fontFamily: "Inter_700Bold",
                        fontSize: 16,
                      }}
                    >
                      {npc.firstName} {npc.lastName}
                      {!npc.alive ? " †" : ""}
                    </Text>
                  )}
                </View>
                <Button
                  title={npc ? "Değiştir" : "Ata"}
                  variant="gold"
                  size="sm"
                  onPress={() => setPickingSlot(slot)}
                />
              </Row>
            </Card>
          );
        })}
      </Sheet>

      {/* Picker */}
      <Sheet
        visible={!!pickingSlot}
        title={pickingSlot ? `${SLOT_LABEL[pickingSlot]} Ata` : "Ata"}
        onClose={() => setPickingSlot(null)}
      >
        {friends.length === 0 ? (
          <EmptyState text="Önce arkadaşlarını saraya davet et." />
        ) : (
          friends.map((f) => (
            <NPCRow
              key={f.id}
              npc={f}
              trailing={
                <Button
                  title="Seç"
                  size="sm"
                  variant="primary"
                  onPress={() => {
                    if (!pickingSlot) return;
                    const r = game.appointCouncil(pickingSlot, f.id);
                    if (r.ok) {
                      success();
                      setPickingSlot(null);
                    } else {
                      errSfx();
                    }
                  }}
                />
              }
              onPress={() => {
                setSelectedNpc(f);
                setPickingSlot(null);
              }}
            />
          ))
        )}
      </Sheet>

      {/* Soldiers */}
      <Sheet visible={section === "soldiers"} title="Askerler" onClose={() => setSection(null)}>
        <Card>
          <Row style={{ justifyContent: "space-between", alignItems: "center" }}>
            <View>
              <Label>Mevcut Ordu</Label>
              <Title style={{ marginTop: 4 }}>{state.soldiers} er</Title>
            </View>
            <Feather name="shield" size={36} color={c.gold} />
          </Row>
          <Divider />
          <Body>Her bir asker eğitimi 5 altına mal olur.</Body>
          <View style={{ height: 12 }} />
          <Row style={{ gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Button
                title="+10 Asker (50)"
                variant="secondary"
                onPress={() => {
                  const r = game.trainSoldiers(10);
                  r.ok ? success() : errSfx();
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="+50 Asker (250)"
                variant="primary"
                onPress={() => {
                  const r = game.trainSoldiers(50);
                  r.ok ? success() : errSfx();
                }}
              />
            </View>
          </Row>
          <View style={{ height: 8 }} />
          <Button
            title="+200 Asker (1000)"
            variant="gold"
            onPress={() => {
              const r = game.trainSoldiers(200);
              r.ok ? success() : errSfx();
            }}
          />
        </Card>
      </Sheet>

      {/* Dungeon */}
      <Sheet visible={section === "dungeon"} title="Zindan" onClose={() => setSection(null)}>
        {dungeonNpcs.length === 0 ? (
          <EmptyState text="Zindan boş. Bölgenden bir kişiyi tutuklayabilirsin." />
        ) : (
          dungeonNpcs.map((p) => (
            <NPCRow
              key={p.id}
              npc={p}
              trailing={
                <Button
                  title="Salıver"
                  size="sm"
                  variant="secondary"
                  onPress={() => {
                    const r = game.release(p.id);
                    r.ok ? success() : errSfx();
                  }}
                />
              }
              onPress={() => {
                setSelectedNpc(p);
                setSection(null);
              }}
            />
          ))
        )}
      </Sheet>

      {/* Diplomacy (Vezir) */}
      <Sheet visible={section === "diplomacy"} title="Diplomasi" onClose={() => setSection(null)}>
        {!state.council.vezir ? (
          <Card style={{ borderColor: c.crimson }}>
            <Title style={{ color: c.crimson, fontSize: 16 }}>Vezir Yok</Title>
            <Body style={{ marginTop: 6 }}>
              Diplomasi yalnızca Vezir aracılığıyla yürür. Önce Konsey'den bir Vezir ata.
            </Body>
          </Card>
        ) : (
          <>
            <Card style={{ marginBottom: 12 }}>
              <Row style={{ alignItems: "center", gap: 10 }}>
                <Text style={{ fontSize: 22 }}>📜</Text>
                <View style={{ flex: 1 }}>
                  <Label>Vezir</Label>
                  <Body style={{ fontFamily: "Inter_700Bold" }}>
                    {state.npcs[state.council.vezir]?.firstName}{" "}
                    {state.npcs[state.council.vezir]?.lastName}
                  </Body>
                </View>
              </Row>
            </Card>

            {otherFactions.map((f) => {
              const op = state.factionOpinion[f.id] ?? 50;
              const ruler = state.factionRulers[f.id]
                ? state.npcs[state.factionRulers[f.id] ?? ""]
                : undefined;
              const atWar = state.wars.includes(f.id);
              return (
                <Card key={f.id} style={{ marginBottom: 12 }}>
                  <Row style={{ alignItems: "center" }}>
                    <View
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 8,
                        backgroundColor: f.color,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={{ fontSize: 18 }}>{f.banner}</Text>
                    </View>
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <Body style={{ fontFamily: "Inter_700Bold" }}>{f.name}</Body>
                      <SubTitle style={{ marginTop: 2 }}>
                        {ruler ? `Hükümdar: ${ruler.firstName} ${ruler.lastName}` : "—"}
                      </SubTitle>
                    </View>
                    {atWar && <StatPill label="Durum" value="Savaş" color={c.crimson} />}
                  </Row>
                  <View style={{ height: 8 }} />
                  <Row style={{ alignItems: "center", justifyContent: "space-between" }}>
                    <Label>Beğeni</Label>
                    <Text
                      style={{
                        color: op > 70 ? c.forest : op > 40 ? c.gold : c.crimson,
                        fontFamily: "Inter_700Bold",
                        fontSize: 12,
                      }}
                    >
                      {op}/100
                    </Text>
                  </Row>
                  <View
                    style={{
                      marginTop: 4,
                      height: 6,
                      backgroundColor: c.muted,
                      borderRadius: 3,
                      overflow: "hidden",
                    }}
                  >
                    <View
                      style={{
                        width: `${op}%`,
                        height: "100%",
                        backgroundColor: op > 70 ? c.forest : op > 40 ? c.gold : c.crimson,
                      }}
                    />
                  </View>
                  <View style={{ height: 10 }} />
                  <Row style={{ flexWrap: "wrap", gap: 6 }}>
                    <View style={{ flex: 1, minWidth: 100 }}>
                      <Button
                        title="Selam (ücretsiz)"
                        size="sm"
                        variant="secondary"
                        onPress={() => {
                          const r = game.sendDiplomatic(f.id, "greet");
                          r.ok ? success() : errSfx();
                        }}
                      />
                    </View>
                    <View style={{ flex: 1, minWidth: 100 }}>
                      <Button
                        title="Hediye (100g)"
                        size="sm"
                        variant="gold"
                        onPress={() => {
                          const r = game.sendDiplomatic(f.id, "gift");
                          r.ok ? success() : errSfx();
                        }}
                      />
                    </View>
                  </Row>
                  <View style={{ height: 6 }} />
                  <Row style={{ flexWrap: "wrap", gap: 6 }}>
                    <View style={{ flex: 1, minWidth: 100 }}>
                      <Button
                        title="Tehdit"
                        size="sm"
                        variant="danger"
                        onPress={() => {
                          const r = game.sendDiplomatic(f.id, "threat");
                          r.ok ? success() : errSfx();
                        }}
                      />
                    </View>
                    {atWar && (
                      <View style={{ flex: 1, minWidth: 100 }}>
                        <Button
                          title="Barış (200g)"
                          size="sm"
                          variant="primary"
                          onPress={() => {
                            const r = game.sendDiplomatic(f.id, "peace");
                            r.ok ? success() : errSfx();
                          }}
                        />
                      </View>
                    )}
                  </Row>
                </Card>
              );
            })}
          </>
        )}
      </Sheet>

      {/* War (Mareşal) */}
      <Sheet visible={section === "war"} title="Savaş Salonu" onClose={() => setSection(null)}>
        {!state.council.maresal ? (
          <Card style={{ borderColor: c.crimson }}>
            <Title style={{ color: c.crimson, fontSize: 16 }}>Mareşal Yok</Title>
            <Body style={{ marginTop: 6 }}>
              Savaş ilanı ve ordu sevki yalnızca Mareşal'ın yetkisinde. Önce bir Mareşal ata.
            </Body>
          </Card>
        ) : (
          <>
            <Card style={{ marginBottom: 12 }}>
              <Row style={{ alignItems: "center", gap: 10 }}>
                <Text style={{ fontSize: 22 }}>⚔️</Text>
                <View style={{ flex: 1 }}>
                  <Label>Mareşal</Label>
                  <Body style={{ fontFamily: "Inter_700Bold" }}>
                    {state.npcs[state.council.maresal]?.firstName}{" "}
                    {state.npcs[state.council.maresal]?.lastName}
                  </Body>
                  <SubTitle style={{ marginTop: 2 }}>
                    Mevcut ordu: {state.soldiers} er
                  </SubTitle>
                </View>
              </Row>
            </Card>

            {isConfed && (
              <Card style={{ marginBottom: 12, borderColor: c.gold }}>
                <Title style={{ color: c.gold, fontSize: 14 }}>Konfederasyon Uyarısı</Title>
                <Body style={{ marginTop: 6 }}>
                  Doğrudan savaş ilan edemezsin. Şefler Konseyi (Bölge sekmesinden) oylama
                  gerektirir.
                </Body>
              </Card>
            )}

            <Label style={{ marginBottom: 8 }}>Krallıklar</Label>
            {otherFactions.map((f) => {
              const atWar = state.wars.includes(f.id);
              return (
                <Card key={f.id} style={{ marginBottom: 8 }}>
                  <Row style={{ alignItems: "center", justifyContent: "space-between" }}>
                    <Row style={{ alignItems: "center", flex: 1 }}>
                      <Text style={{ fontSize: 18, marginRight: 8 }}>{f.banner}</Text>
                      <View style={{ flex: 1 }}>
                        <Body style={{ fontFamily: "Inter_700Bold" }}>{f.name}</Body>
                        {atWar && (
                          <Text
                            style={{
                              color: c.crimson,
                              fontFamily: "Inter_700Bold",
                              fontSize: 11,
                              marginTop: 2,
                            }}
                          >
                            ⚔ SAVAŞ HALİNDE
                          </Text>
                        )}
                      </View>
                    </Row>
                    {!atWar && !isConfed && (
                      <Button
                        title="Savaş İlan Et"
                        variant="danger"
                        size="sm"
                        onPress={() => {
                          const r = game.declareWar(f.id);
                          r.ok ? success() : errSfx();
                        }}
                      />
                    )}
                  </Row>
                </Card>
              );
            })}

            <Divider />

            <Label style={{ marginBottom: 8 }}>Düşman Bölgeleri (Ordu Sevk)</Label>
            {state.wars.length === 0 ? (
              <EmptyState text="Şu an savaşta olduğun bir krallık yok." />
            ) : (
              FACTIONS.filter((f) => state.wars.includes(f.id)).map((f) => (
                <View key={f.id} style={{ marginBottom: 12 }}>
                  <Row style={{ alignItems: "center", marginBottom: 6 }}>
                    <Text style={{ fontSize: 16 }}>{f.banner}</Text>
                    <Body style={{ fontFamily: "Inter_700Bold", marginLeft: 6 }}>{f.name}</Body>
                  </Row>
                  {f.regions.map((r) => {
                    const rs = state.regions[r.id];
                    if (!rs || rs.ownerFactionId !== f.id) return null;
                    return (
                      <Card key={r.id} style={{ marginBottom: 6 }}>
                        <Row style={{ justifyContent: "space-between", alignItems: "center" }}>
                          <View style={{ flex: 1 }}>
                            <Body style={{ fontFamily: "Inter_700Bold" }}>
                              {r.icon} {r.name}
                              {r.capital ? "  · Başkent" : ""}
                            </Body>
                            <SubTitle style={{ marginTop: 2 }}>
                              Garnizon: {rs.garrison} er
                            </SubTitle>
                          </View>
                          <Button
                            title="50 Sevk Et"
                            size="sm"
                            variant="danger"
                            onPress={() => {
                              const r2 = game.dispatchArmy(r.id, 50);
                              r2.ok ? success() : errSfx();
                            }}
                          />
                        </Row>
                        <View style={{ height: 6 }} />
                        <Row style={{ gap: 6 }}>
                          <View style={{ flex: 1 }}>
                            <Button
                              title="100 Sevk Et"
                              size="sm"
                              variant="primary"
                              onPress={() => {
                                const r2 = game.dispatchArmy(r.id, 100);
                                r2.ok ? success() : errSfx();
                              }}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Button
                              title="Tüm Ordu"
                              size="sm"
                              variant="gold"
                              onPress={() => {
                                const r2 = game.dispatchArmy(r.id, state.soldiers);
                                r2.ok ? success() : errSfx();
                              }}
                            />
                          </View>
                        </Row>
                      </Card>
                    );
                  })}
                </View>
              ))
            )}
          </>
        )}
      </Sheet>

      <NPCSheet npc={selectedNpc} onClose={() => setSelectedNpc(null)} />
    </View>
  );
}

function Square({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => ({
        flex: 1,
        backgroundColor: c.card,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: 14,
        padding: 14,
        opacity: pressed ? 0.85 : 1,
        minHeight: 110,
      })}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: c.muted,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 8,
        }}
      >
        <Feather name={icon} size={18} color={c.gold} />
      </View>
      <Text style={{ color: c.foreground, fontFamily: "Inter_700Bold", fontSize: 14 }}>
        {title}
      </Text>
      <Text
        style={{
          color: c.mutedForeground,
          fontFamily: "Inter_400Regular",
          fontSize: 11,
          marginTop: 3,
        }}
      >
        {subtitle}
      </Text>
    </Pressable>
  );
}

function EmptyState({ text }: { text: string }) {
  const c = useColors();
  return (
    <View
      style={{
        padding: 20,
        backgroundColor: c.muted,
        borderRadius: 12,
        alignItems: "center",
      }}
    >
      <Feather name="moon" size={20} color={c.mutedForeground} />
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
            maxHeight: "88%",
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
