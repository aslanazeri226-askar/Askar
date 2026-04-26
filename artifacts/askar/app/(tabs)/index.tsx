import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RoyalCouple } from "@/components/Avatar";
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
import { TurnEventsModal } from "@/components/TurnEventsModal";
import { useColors } from "@/hooks/useColors";
import {
  getFactionById,
  useGame,
  type NPC,
} from "@/contexts/GameContext";
import { heavy, success, tap } from "@/lib/sfx";

type Sheet = "inventory" | "relationships" | "log" | "heir" | null;

const TITLE_LABEL: Record<string, string> = {
  şef: "Şef",
  kral: "Kral",
  imparator: "İmparator",
};

export default function HomeTab() {
  const c = useColors();
  const router = useRouter();
  const game = useGame();
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [selectedNpc, setSelectedNpc] = useState<NPC | null>(null);

  const state = game.state;

  const relationships = useMemo(() => {
    if (!state) return { spouse: undefined, mistresses: [], children: [], friends: [] };
    const all = Object.values(state.npcs);
    return {
      spouse: all.find(
        (n) => (n.roles.includes("wife") || n.roles.includes("husband")) && n.alive,
      ),
      mistresses: all.filter((n) => n.roles.includes("mistress") && n.alive),
      children: all.filter(
        (n) => n.roles.includes("child") && n.parentIds?.includes(state.player.id),
      ),
      friends: all.filter((n) => n.roles.includes("friend") && n.alive),
    };
  }, [state]);

  if (!state) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: c.background,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Body>Yükleniyor…</Body>
      </View>
    );
  }

  const faction = getFactionById(state.player.factionId);
  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;
  const titleLabel = TITLE_LABEL[state.player.title] ?? "Hükümdar";

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: topPad,
          paddingHorizontal: 16,
          paddingBottom: 24,
        }}
      >
        <Row style={{ justifyContent: "space-between" }}>
          <View style={{ flex: 1 }}>
            <Label>{titleLabel}</Label>
            <Title style={{ marginTop: 2 }}>
              {state.player.firstName} {state.player.lastName}
            </Title>
            <SubTitle style={{ marginTop: 2 }}>
              {faction?.banner} {faction?.name} · Yıl {state.year}
            </SubTitle>
          </View>
          <Pressable
            onPress={() => {
              tap();
              setSheet("log");
            }}
            style={({ pressed }) => ({
              padding: 10,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: c.card,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Feather name="book-open" size={20} color={c.foreground} />
          </Pressable>
        </Row>

        <View style={{ height: 18 }} />

        <Card>
          <Row style={{ alignItems: "flex-end", gap: 16 }}>
            <RoyalCouple
              player={{
                age: state.player.age,
                gender: state.player.gender,
                firstName: state.player.firstName,
              }}
              spouse={
                relationships.spouse
                  ? {
                      age: relationships.spouse.age,
                      gender: relationships.spouse.gender,
                      firstName: relationships.spouse.firstName,
                    }
                  : null
              }
              size={76}
            />
            <View style={{ flex: 1 }}>
              <Row style={{ flexWrap: "wrap", gap: 6 }}>
                <StatPill label="Yaş" value={state.player.age} />
                <StatPill
                  label="Can"
                  value={state.player.hp}
                  color={state.player.hp > 50 ? c.forest : c.crimson}
                />
              </Row>
              <View style={{ height: 6 }} />
              <Row style={{ flexWrap: "wrap", gap: 6 }}>
                <StatPill label="Prestij" value={state.player.prestige} color={c.gold} />
                <StatPill label="Altın" value={state.player.gold} color={c.gold} />
              </Row>
              <View style={{ height: 6 }} />
              <Row style={{ flexWrap: "wrap", gap: 6 }}>
                <StatPill label="Asker" value={state.soldiers} />
                {state.wars.length > 0 && (
                  <StatPill label="Savaş" value={state.wars.length} color={c.crimson} />
                )}
              </Row>
            </View>
          </Row>
        </Card>

        <View style={{ height: 14 }} />

        <Button
          title={state.player.alive ? "▸ Tur Atla (1 Yıl)" : "Varisini Seç"}
          variant="primary"
          onPress={() => {
            if (!state.player.alive) {
              setSheet("heir");
              return;
            }
            heavy();
            game.nextTurn();
            success();
          }}
        />

        <View style={{ height: 18 }} />

        <Row style={{ gap: 12 }}>
          <CategorySquare
            icon="briefcase"
            title="Çanta"
            subtitle={`${state.player.inventory.length} eşya`}
            onPress={() => setSheet("inventory")}
          />
          <CategorySquare
            icon="heart"
            title="İlişkiler"
            subtitle={`${relationships.children.length} çocuk · ${relationships.friends.length} dost`}
            onPress={() => setSheet("relationships")}
          />
        </Row>

        <View style={{ height: 18 }} />

        <Label>Son Olaylar</Label>
        <View style={{ height: 8 }} />
        <Card>
          {state.logs.slice(0, 4).map((l) => (
            <View key={l.id} style={{ paddingVertical: 6 }}>
              <Text
                style={{
                  color: c.mutedForeground,
                  fontFamily: "Inter_500Medium",
                  fontSize: 11,
                  letterSpacing: 0.5,
                }}
              >
                YIL {l.year}
              </Text>
              <Text
                style={{
                  color: c.foreground,
                  fontFamily: "Inter_400Regular",
                  fontSize: 14,
                  marginTop: 2,
                }}
              >
                {l.text}
              </Text>
            </View>
          ))}
          {state.logs.length === 0 && <Body>Henüz bir olay yok.</Body>}
        </Card>

        {!state.player.alive && (
          <Card style={{ marginTop: 14, borderColor: c.crimson }}>
            <Title style={{ color: c.crimson }}>Hükümdar Öldü</Title>
            <Body style={{ marginTop: 6 }}>
              Tahtta varisin oturmalı. Devam etmek için bir çocuğunu seç.
            </Body>
            <View style={{ height: 10 }} />
            <Button title="Varisini Seç" variant="primary" onPress={() => setSheet("heir")} />
          </Card>
        )}
      </ScrollView>

      <BottomSheet visible={sheet === "inventory"} title="Çanta" onClose={() => setSheet(null)}>
        {state.player.inventory.length === 0 ? (
          <EmptyState text="Henüz hiçbir mal almadın. Haritadan pazarları gez." />
        ) : (
          state.player.inventory.map((it) => (
            <Row
              key={it.good}
              style={{
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: c.border,
                justifyContent: "space-between",
              }}
            >
              <Body style={{ fontFamily: "Inter_600SemiBold" }}>{it.good}</Body>
              <StatPill label="Adet" value={it.qty} />
            </Row>
          ))
        )}
      </BottomSheet>

      <BottomSheet
        visible={sheet === "relationships"}
        title="İlişkiler"
        onClose={() => setSheet(null)}
      >
        <Section title="Eş">
          {relationships.spouse ? (
            <NPCRow
              npc={relationships.spouse}
              crowned
              onPress={() => {
                setSelectedNpc(relationships.spouse ?? null);
                setSheet(null);
              }}
            />
          ) : (
            <EmptyState text="Henüz evli değilsin." />
          )}
        </Section>

        <Section title="Metresler">
          {relationships.mistresses.length === 0 ? (
            <EmptyState text="Hiç metres yok." />
          ) : (
            relationships.mistresses.map((m) => (
              <NPCRow
                key={m.id}
                npc={m}
                onPress={() => {
                  setSelectedNpc(m);
                  setSheet(null);
                }}
              />
            ))
          )}
        </Section>

        <Section title="Çocuklar">
          {relationships.children.length === 0 ? (
            <EmptyState text="Henüz çocuğun yok." />
          ) : (
            relationships.children.map((ch) => (
              <NPCRow
                key={ch.id}
                npc={ch}
                onPress={() => {
                  setSelectedNpc(ch);
                  setSheet(null);
                }}
              />
            ))
          )}
        </Section>

        <Section title="Arkadaşlar">
          {relationships.friends.length === 0 ? (
            <EmptyState text="Henüz dostun yok." />
          ) : (
            relationships.friends.map((f) => (
              <NPCRow
                key={f.id}
                npc={f}
                onPress={() => {
                  setSelectedNpc(f);
                  setSheet(null);
                }}
              />
            ))
          )}
        </Section>
      </BottomSheet>

      <BottomSheet visible={sheet === "log"} title="Tarih Kayıtları" onClose={() => setSheet(null)}>
        {state.logs.length === 0 ? (
          <EmptyState text="Hiç olay yok." />
        ) : (
          state.logs.map((l) => (
            <View
              key={l.id}
              style={{
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: c.border,
              }}
            >
              <Label>YIL {l.year}</Label>
              <Body style={{ marginTop: 4 }}>{l.text}</Body>
            </View>
          ))
        )}
      </BottomSheet>

      <BottomSheet visible={sheet === "heir"} title="Varisini Seç" onClose={() => setSheet(null)}>
        {relationships.children.filter((ch) => ch.alive).length === 0 ? (
          <View>
            <EmptyState text="Hayatta hiç varisin yok. Hanedan sona erdi." />
            <View style={{ height: 12 }} />
            <Button
              title="Yeni Bir Hanedan Başlat"
              variant="primary"
              onPress={async () => {
                await game.deleteSave();
                router.replace("/");
              }}
            />
          </View>
        ) : (
          relationships.children
            .filter((ch) => ch.alive)
            .map((ch) => (
              <NPCRow
                key={ch.id}
                npc={ch}
                trailing={
                  <Button
                    title="Tahta Çıkar"
                    size="sm"
                    variant="gold"
                    onPress={() => {
                      const r = game.chooseHeir(ch.id);
                      if (r.ok) {
                        success();
                        setSheet(null);
                      }
                    }}
                  />
                }
                onPress={() => {
                  setSelectedNpc(ch);
                  setSheet(null);
                }}
              />
            ))
        )}
      </BottomSheet>

      <NPCSheet npc={selectedNpc} onClose={() => setSelectedNpc(null)} />
      <TurnEventsModal />
    </View>
  );
}

function CategorySquare({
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
        padding: 16,
        opacity: pressed ? 0.85 : 1,
        minHeight: 110,
      })}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 10,
          backgroundColor: c.muted,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 10,
        }}
      >
        <Feather name={icon} size={20} color={c.gold} />
      </View>
      <Text
        style={{
          color: c.foreground,
          fontFamily: "Inter_700Bold",
          fontSize: 15,
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          color: c.mutedForeground,
          fontFamily: "Inter_400Regular",
          fontSize: 12,
          marginTop: 4,
        }}
      >
        {subtitle}
      </Text>
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Label style={{ marginBottom: 8 }}>{title}</Label>
      {children}
    </View>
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

function BottomSheet({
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
            maxHeight: "85%",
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
