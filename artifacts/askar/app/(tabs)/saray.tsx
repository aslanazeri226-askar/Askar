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
import { useGame, type Council, type NPC } from "@/contexts/GameContext";
import { error as errSfx, success, tap } from "@/lib/sfx";

type CouncilSlot = keyof Council;

const SLOT_LABEL: Record<CouncilSlot, string> = {
  vezir: "Vezir",
  maresal: "Mareşal",
  hazinedar: "Hazinedar",
};

const SLOT_DESC: Record<CouncilSlot, string> = {
  vezir: "Sarayın baş danışmanı",
  maresal: "Ordunun komutanı",
  hazinedar: "Hazinenin koruyucusu",
};

type Section = "council" | "soldiers" | "dungeon" | null;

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

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingTop: topPad, paddingHorizontal: 16, paddingBottom: 24 }}>
        <Label>Saray</Label>
        <Title style={{ marginTop: 2 }}>İktidar Salonu</Title>
        <SubTitle style={{ marginTop: 4 }}>Konseyini ata, ordunu yönet, zindanını gez.</SubTitle>

        <View style={{ height: 18 }} />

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

        <View style={{ height: 22 }} />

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
            Konsey üyelerin krallığa istikrar getirir. Saraya davet ettiğin dostlardan birini
            seçebilirsin.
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
                  <Label>{SLOT_LABEL[slot]}</Label>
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

      {/* Picker for council */}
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
        minHeight: 120,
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
        <Feather name={icon} size={18} color={c.primary} />
      </View>
      <Text style={{ color: c.foreground, fontFamily: "Inter_700Bold", fontSize: 14 }}>{title}</Text>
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
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: c.background,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingTop: 12,
            paddingBottom: 36,
            maxHeight: "85%",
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
