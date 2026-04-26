import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
import { FACTIONS, type RegionData, getRegionById } from "@/lib/gameData";
import { error as errSfx, success, tap } from "@/lib/sfx";

export default function HaritaTab() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const game = useGame();
  const state = game.state;
  const [openRegion, setOpenRegion] = useState<string | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;

  if (!state) return null;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingTop: topPad, paddingHorizontal: 16, paddingBottom: 24 }}>
        <Label>Harita</Label>
        <Title style={{ marginTop: 2 }}>Bilinen Diyar</Title>
        <SubTitle style={{ marginTop: 4 }}>Krallıkları gez, bölgelerin pazarından mal al.</SubTitle>

        <View style={{ height: 18 }} />

        {FACTIONS.map((f) => (
          <View key={f.id} style={{ marginBottom: 18 }}>
            <Row style={{ alignItems: "center", marginBottom: 10 }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: c.muted,
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 10,
                  borderWidth: 1,
                  borderColor: c.border,
                }}
              >
                <Text style={{ fontSize: 18 }}>{f.banner}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: c.foreground,
                    fontFamily: "Inter_700Bold",
                    fontSize: 16,
                  }}
                >
                  {f.name}
                </Text>
                {f.id === state.player.factionId && (
                  <Text
                    style={{
                      color: c.gold,
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 11,
                      letterSpacing: 1,
                    }}
                  >
                    SENİN KRALLIĞIN
                  </Text>
                )}
              </View>
            </Row>

            <View style={{ gap: 8 }}>
              {f.regions.map((r) => (
                <RegionCard
                  key={r.id}
                  region={r}
                  factionColor={f.color}
                  onPress={() => setOpenRegion(r.id)}
                />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      <RegionMarketSheet
        regionId={openRegion}
        onClose={() => setOpenRegion(null)}
      />
    </View>
  );
}

function RegionCard({
  region,
  factionColor,
  onPress,
}: {
  region: RegionData;
  factionColor: string;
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
        backgroundColor: c.card,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: 12,
        padding: 14,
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
              borderColor: factionColor,
            }}
          >
            <Text style={{ fontSize: 22 }}>{region.icon}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.foreground, fontFamily: "Inter_700Bold", fontSize: 15 }}>
              {region.name}
              {region.capital ? "  ·  Başkent" : ""}
            </Text>
            <Text
              style={{
                color: c.mutedForeground,
                fontFamily: "Inter_500Medium",
                fontSize: 12,
                marginTop: 2,
              }}
            >
              Ünlü: {region.good}
            </Text>
          </View>
        </Row>
        <Feather name="chevron-right" size={20} color={c.mutedForeground} />
      </Row>
    </Pressable>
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
