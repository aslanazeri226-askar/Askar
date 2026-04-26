import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Body, Button, Card, Divider, Label, Row, StatPill, SubTitle, Title } from "@/components/Themed";
import { useColors } from "@/hooks/useColors";
import { useGame } from "@/contexts/GameContext";
import { success, warn } from "@/lib/sfx";

export default function AyarlarTab() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const game = useGame();
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top + 8;
  const state = game.state;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingTop: topPad, paddingHorizontal: 16, paddingBottom: 24 }}>
        <Label>Ayarlar</Label>
        <Title style={{ marginTop: 2 }}>Oyun Tercihleri</Title>
        <SubTitle style={{ marginTop: 4 }}>Oyun dili her zaman Türkçedir.</SubTitle>

        <View style={{ height: 18 }} />

        <Card>
          <Row style={{ alignItems: "center", justifyContent: "space-between" }}>
            <View>
              <Label>Oyun Dili</Label>
              <Body style={{ marginTop: 4, fontFamily: "Inter_700Bold" }}>Türkçe</Body>
            </View>
            <Feather name="globe" size={24} color={c.gold} />
          </Row>
        </Card>

        <View style={{ height: 14 }} />

        <Card>
          <Label>Oturum</Label>
          <View style={{ height: 6 }} />
          {state ? (
            <>
              <Body>
                Oturum kimliği: <Body style={{ fontFamily: "Inter_700Bold" }}>{state.sessionId}</Body>
              </Body>
              <View style={{ height: 6 }} />
              <Row style={{ flexWrap: "wrap", gap: 8 }}>
                <StatPill label="Yıl" value={state.year} />
                <StatPill label="NPC" value={Object.keys(state.npcs).length} />
              </Row>
            </>
          ) : (
            <Body>Aktif oyun yok.</Body>
          )}
        </Card>

        <View style={{ height: 14 }} />

        <Button
          title="Kaydet"
          variant="primary"
          onPress={async () => {
            await game.saveGame();
            success();
            setSavedAt(new Date().toLocaleTimeString("tr-TR"));
          }}
        />
        {savedAt && (
          <SubTitle style={{ marginTop: 8, textAlign: "center" }}>Kaydedildi · {savedAt}</SubTitle>
        )}

        <View style={{ height: 10 }} />

        <Button
          title="Ana Menüye Dön"
          variant="secondary"
          onPress={() => router.replace("/")}
        />

        <View style={{ height: 10 }} />

        <Button
          title="Kaydı Sil ve Yeni Oyun"
          variant="danger"
          onPress={() => {
            const confirm = async () => {
              warn();
              await game.deleteSave();
              router.replace("/");
            };
            if (Platform.OS === "web") {
              confirm();
            } else {
              Alert.alert(
                "Kaydı sil",
                "Tüm ilerleme silinecek. Emin misin?",
                [
                  { text: "Vazgeç", style: "cancel" },
                  { text: "Sil", style: "destructive", onPress: confirm },
                ],
              );
            }
          }}
        />

        <View style={{ height: 18 }} />

        <Card>
          <Label>Hakkında</Label>
          <Divider />
          <Body>
            Askar — antik çağda hüküm sürdüğün bir hayat ve krallık simülatörü. Her tur 1 yıldır.
            Yaşlanırsın, evlenir, çocuk sahibi olur, dost edinir, valiler atar ve pazarlardan mal
            toplarsın. Ölümünden sonra bir varisini seçerek hanedanı sürdür.
          </Body>
        </Card>
      </ScrollView>
    </View>
  );
}
