import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Map } from "@/components/Map";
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
import { useGame } from "@/contexts/GameContext";
import { FACTIONS, getRegionById } from "@/lib/gameData";
import { error as errSfx, success, tap } from "@/lib/sfx";

export default function HaritaTab() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const game = useGame();
  const state = game.state;
  const [openRegion, setOpenRegion] = useState<string | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;

  const ownership = useMemo(() => {
    const m: Record<string, string> = {};
    if (state) {
      for (const r of Object.values(state.regions)) {
        m[r.id] = r.ownerFactionId;
      }
    }
    return m;
  }, [state]);

  if (!state) return null;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: topPad, paddingHorizontal: 16, paddingBottom: 24 }}
      >
        <Label>Harita</Label>
        <Title style={{ marginTop: 2 }}>Bilinen Diyar</Title>
        <SubTitle style={{ marginTop: 4 }}>
          Krallıkların eyaletleri. Bir bölgeye dokunarak pazarını ziyaret et.
        </SubTitle>

        <View style={{ height: 14 }} />

        <Map
          ownership={ownership}
          playerFactionId={state.player.factionId}
          warFactionIds={state.wars}
          onPressRegion={(rid) => {
            tap();
            setOpenRegion(rid);
          }}
        />

        <View style={{ height: 14 }} />

        <Label>Krallıklar</Label>
        <View style={{ height: 8 }} />
        {FACTIONS.map((f) => {
          const owned = Object.values(state.regions).filter(
            (r) => r.ownerFactionId === f.id,
          ).length;
          const isMine = f.id === state.player.factionId;
          const atWar = state.wars.includes(f.id);
          return (
            <Card key={f.id} style={{ marginBottom: 8 }}>
              <Row style={{ alignItems: "center" }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    backgroundColor: f.color,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontSize: 16 }}>{f.banner}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Body style={{ fontFamily: "Inter_700Bold" }}>{f.name}</Body>
                  <SubTitle style={{ marginTop: 2 }}>
                    {state.governments[f.id] === "confederation"
                      ? "Konfederasyon"
                      : "Krallık"}{" "}
                    · {owned} eyalet
                  </SubTitle>
                </View>
                {isMine && <StatPill label="" value="Sen" color={c.gold} />}
                {atWar && <StatPill label="" value="⚔ Savaş" color={c.crimson} />}
              </Row>
            </Card>
          );
        })}
      </ScrollView>

      <RegionMarketSheet regionId={openRegion} onClose={() => setOpenRegion(null)} />
    </View>
  );
}

function RegionMarketSheet({
  regionId,
  onClose,
}: {
  regionId: string | null;
  onClose: () => void;
}) {
  const c = useColors();
  const game = useGame();
  const state = game.state;
  const data = useMemo(() => (regionId ? getRegionById(regionId) : null), [regionId]);

  if (!regionId || !state || !data) return null;
  const region = state.regions[regionId];
  if (!region) return null;

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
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
            <View>
              <Label>Pazar</Label>
              <Title style={{ marginTop: 2 }}>{data.region.name}</Title>
              <SubTitle style={{ marginTop: 2 }}>
                {data.faction.name} · {data.region.icon} {data.region.good}
              </SubTitle>
            </View>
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
            <Row style={{ gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
              <StatPill label="Altının" value={state.player.gold} color={c.gold} />
              <StatPill label="Yıl" value={state.year} />
              <StatPill label="Garnizon" value={region.garrison} />
            </Row>
            {region.market.map((m) => (
              <Card key={m.good} style={{ marginBottom: 8 }}>
                <Row style={{ justifyContent: "space-between", alignItems: "center" }}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: c.foreground,
                        fontFamily: "Inter_700Bold",
                        fontSize: 15,
                      }}
                    >
                      {m.good}
                    </Text>
                    <Text
                      style={{
                        color: c.mutedForeground,
                        fontFamily: "Inter_500Medium",
                        fontSize: 12,
                        marginTop: 2,
                      }}
                    >
                      Stok: {m.stock} · {m.price} altın / adet
                    </Text>
                  </View>
                  <Row style={{ gap: 6 }}>
                    <Button
                      title="Al 1"
                      size="sm"
                      variant="secondary"
                      disabled={m.stock < 1 || state.player.gold < m.price}
                      onPress={() => {
                        const r = game.buyGood(regionId, m.good, 1);
                        r.ok ? success() : errSfx();
                      }}
                    />
                    <Button
                      title="Al 5"
                      size="sm"
                      variant="primary"
                      disabled={m.stock < 5 || state.player.gold < m.price * 5}
                      onPress={() => {
                        const r = game.buyGood(regionId, m.good, 5);
                        r.ok ? success() : errSfx();
                      }}
                    />
                  </Row>
                </Row>
              </Card>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
