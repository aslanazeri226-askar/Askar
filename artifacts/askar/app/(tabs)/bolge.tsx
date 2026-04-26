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
import { FACTIONS, getRegionById } from "@/lib/gameData";
import { error as errSfx, success, tap } from "@/lib/sfx";

export default function BolgeTab() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const game = useGame();
  const state = game.state;

  const [openRegion, setOpenRegion] = useState<string | null>(null);
  const [selectedNpc, setSelectedNpc] = useState<NPC | null>(null);
  const [pickingGovernor, setPickingGovernor] = useState<string | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;

  if (!state) return null;

  const myFaction = FACTIONS.find((f) => f.id === state.player.factionId);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingTop: topPad, paddingHorizontal: 16, paddingBottom: 24 }}>
        <Label>Bölge</Label>
        <Title style={{ marginTop: 2 }}>Halkın & Topraklar</Title>
        <SubTitle style={{ marginTop: 4 }}>
          Bir bölgeye dokun, halkını gör, vali ata ya da pazarını ziyaret et.
        </SubTitle>

        <View style={{ height: 18 }} />

        {FACTIONS.map((f) => {
          const isMine = f.id === state.player.factionId;
          return (
            <View key={f.id} style={{ marginBottom: 16 }}>
              <Row style={{ alignItems: "center", marginBottom: 8 }}>
                <Text style={{ fontSize: 16 }}>{f.banner}</Text>
                <Text
                  style={{
                    marginLeft: 8,
                    color: c.foreground,
                    fontFamily: "Inter_700Bold",
                    fontSize: 14,
                  }}
                >
                  {f.name}
                </Text>
                {isMine && (
                  <View
                    style={{
                      marginLeft: 8,
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 999,
                      backgroundColor: c.gold,
                    }}
                  >
                    <Text
                      style={{
                        color: c.accentForeground,
                        fontFamily: "Inter_700Bold",
                        fontSize: 9,
                        letterSpacing: 1,
                      }}
                    >
                      SENİN
                    </Text>
                  </View>
                )}
              </Row>
              <View style={{ gap: 8 }}>
                {f.regions.map((r) => {
                  const rs = state.regions[r.id];
                  const governor = rs?.governorId ? state.npcs[rs.governorId] : undefined;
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
                          <Text style={{ fontSize: 22, marginRight: 10 }}>{r.icon}</Text>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                color: c.foreground,
                                fontFamily: "Inter_700Bold",
                                fontSize: 14,
                              }}
                            >
                              {r.name}
                              {r.capital ? "  ·  Başkent" : ""}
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
                                ? `Vali: ${governor.firstName} ${governor.lastName}`
                                : isMine
                                  ? "Vali atanmamış"
                                  : "—"}
                            </Text>
                          </View>
                        </Row>
                        <Feather name="chevron-right" size={20} color={c.mutedForeground} />
                      </Row>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })}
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

      <NPCSheet npc={selectedNpc} onClose={() => setSelectedNpc(null)} />
    </View>
  );
}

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
  const towns = inhabitants.filter((n) => !n.roles.includes("merchant") && !n.roles.includes("governor"));
  const governor = region.governorId ? state.npcs[region.governorId] : undefined;
  const isMine = region.ownerFactionId === state.player.factionId;

  return (
    <Sheet visible title={data.region.name} onClose={onClose}>
      <Row style={{ flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <StatPill label="Krallık" value={data.faction.name} />
        <StatPill label="Ünlü" value={data.region.good} />
        {isMine && <StatPill label="Sahip" value="Sen" color={c.gold} />}
      </Row>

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
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: c.background,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingTop: 12,
            paddingBottom: 36,
            maxHeight: "88%",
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
