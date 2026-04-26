import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Body, Button, Card, Divider, Label, Row, SubTitle, Title } from "@/components/Themed";
import { useColors } from "@/hooks/useColors";
import { useGame, type Gender } from "@/contexts/GameContext";
import { FACTIONS } from "@/lib/gameData";
import { error as errSfx, success, tap } from "@/lib/sfx";

export default function NewGameScreen() {
  const c = useColors();
  const router = useRouter();
  const game = useGame();
  const insets = useSafeAreaInsets();

  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [gender, setGender] = useState<Gender>("male");
  const [factionId, setFactionId] = useState<string>(FACTIONS[0]?.id ?? "varon");
  const [busy, setBusy] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top + 12;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom + 16;

  const start = async () => {
    if (!first.trim() || !last.trim()) {
      errSfx();
      return;
    }
    setBusy(true);
    await game.startNewGame(first, last, gender, factionId);
    success();
    setBusy(false);
    router.replace("/(tabs)");
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[styles.content, { paddingTop: topPad, paddingBottom: bottomPad }]}
      keyboardShouldPersistTaps="handled"
    >
      <Title>Yeni Hükümdar</Title>
      <SubTitle style={{ marginTop: 4 }}>Tahta çıkmadan önce kendini tanıt.</SubTitle>

      <View style={{ height: 22 }} />

      <Label>Ad</Label>
      <TextInput
        value={first}
        onChangeText={setFirst}
        placeholder="Örn. Tuğrul"
        placeholderTextColor={c.mutedForeground}
        style={[styles.input, { color: c.foreground, borderColor: c.border, backgroundColor: c.card }]}
      />

      <View style={{ height: 12 }} />
      <Label>Soyad</Label>
      <TextInput
        value={last}
        onChangeText={setLast}
        placeholder="Örn. Han"
        placeholderTextColor={c.mutedForeground}
        style={[styles.input, { color: c.foreground, borderColor: c.border, backgroundColor: c.card }]}
      />

      <View style={{ height: 18 }} />
      <Label>Cinsiyet</Label>
      <Row style={{ marginTop: 8, gap: 10 }}>
        <GenderPill
          label="Erkek"
          icon="🧔"
          active={gender === "male"}
          onPress={() => {
            tap();
            setGender("male");
          }}
        />
        <GenderPill
          label="Kadın"
          icon="👩"
          active={gender === "female"}
          onPress={() => {
            tap();
            setGender("female");
          }}
        />
      </Row>

      <View style={{ height: 22 }} />
      <Label>Krallık Seç</Label>
      <SubTitle style={{ marginTop: 4 }}>
        Hükümdar olarak seçtiğin ülkenin başkentinde başlarsın.
      </SubTitle>
      <View style={{ height: 10 }} />

      <View style={{ gap: 10 }}>
        {FACTIONS.map((f) => {
          const selected = f.id === factionId;
          const capital = f.regions.find((r) => r.capital);
          return (
            <Pressable
              key={f.id}
              onPress={() => {
                tap();
                setFactionId(f.id);
              }}
              style={({ pressed }) => ({
                borderRadius: 14,
                borderWidth: selected ? 2 : 1,
                borderColor: selected ? c.primary : c.border,
                backgroundColor: selected ? c.muted : c.card,
                padding: 14,
                opacity: pressed ? 0.92 : 1,
              })}
            >
              <Row style={{ alignItems: "center" }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: c.parchmentDark,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 1,
                    borderColor: c.border,
                  }}
                >
                  <Text style={{ fontSize: 22 }}>{f.banner}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text
                    style={{
                      color: c.foreground,
                      fontFamily: "Inter_700Bold",
                      fontSize: 16,
                    }}
                  >
                    {f.name}
                  </Text>
                  <Text
                    style={{
                      color: c.mutedForeground,
                      fontFamily: "Inter_500Medium",
                      fontSize: 12,
                      marginTop: 2,
                    }}
                  >
                    Başkent: {capital?.name} · {f.regions.length} bölge
                  </Text>
                </View>
              </Row>
              <Divider />
              <Row style={{ flexWrap: "wrap", gap: 6 }}>
                {f.regions.map((r) => (
                  <View
                    key={r.id}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      backgroundColor: c.parchmentDark,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: c.border,
                    }}
                  >
                    <Text
                      style={{
                        color: c.foreground,
                        fontFamily: "Inter_500Medium",
                        fontSize: 11,
                      }}
                    >
                      {r.icon} {r.name}
                    </Text>
                  </View>
                ))}
              </Row>
            </Pressable>
          );
        })}
      </View>

      <View style={{ height: 28 }} />

      <Button title="Tahta Çık" variant="primary" onPress={start} disabled={busy} />
      <View style={{ height: 10 }} />
      <Button
        title="Geri"
        variant="ghost"
        onPress={() => {
          tap();
          router.back();
        }}
      />
    </ScrollView>
  );
}

function GenderPill({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: string;
  active: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: active ? 2 : 1,
        borderColor: active ? c.primary : c.border,
        backgroundColor: active ? c.muted : c.card,
        opacity: pressed ? 0.9 : 1,
      })}
    >
      <Text style={{ fontSize: 20 }}>{icon}</Text>
      <Text style={{ color: c.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: "Inter_500Medium",
    fontSize: 16,
    marginTop: 8,
  },
});
