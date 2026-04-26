import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Body, Button, Title } from "@/components/Themed";
import { useColors } from "@/hooks/useColors";
import { useGame } from "@/contexts/GameContext";

export default function StartScreen() {
  const c = useColors();
  const router = useRouter();
  const game = useGame();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);

  // If a save loads automatically, jump in
  useEffect(() => {
    (async () => {
      if (!game.loading && game.hasSave && !game.state) {
        const ok = await game.loadGame();
        if (ok) router.replace("/(tabs)");
      } else if (!game.loading && game.state) {
        router.replace("/(tabs)");
      }
    })();
  }, [game.loading, game.hasSave, game.state, game, router]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: c.background, paddingTop: topPad, paddingBottom: bottomPad },
      ]}
    >
      <View style={{ alignItems: "center", marginTop: 60 }}>
        <Image
          source={require("../assets/images/icon.png")}
          style={{ width: 130, height: 130, borderRadius: 28, marginBottom: 24 }}
        />
        <Text
          style={{
            fontFamily: "Inter_700Bold",
            fontSize: 44,
            letterSpacing: 4,
            color: c.foreground,
          }}
        >
          ASKAR
        </Text>
        <Text
          style={{
            color: c.mutedForeground,
            fontFamily: "Inter_500Medium",
            fontSize: 13,
            marginTop: 6,
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          Krallar Çağı
        </Text>
      </View>

      <View style={{ flex: 1 }} />

      <View style={{ paddingHorizontal: 28, gap: 12 }}>
        {game.loading ? (
          <ActivityIndicator color={c.primary} />
        ) : (
          <>
            {game.hasSave && (
              <Button
                title="Devam Et"
                variant="primary"
                disabled={busy}
                onPress={async () => {
                  setBusy(true);
                  const ok = await game.loadGame();
                  setBusy(false);
                  if (ok) router.replace("/(tabs)");
                }}
              />
            )}
            <Button
              title="Yeni Oyun"
              variant={game.hasSave ? "secondary" : "primary"}
              onPress={() => router.push("/new-game")}
            />
            {game.hasSave && (
              <Button
                title="Kaydı Sil"
                variant="ghost"
                onPress={async () => {
                  await game.deleteSave();
                }}
              />
            )}
          </>
        )}
      </View>

      <View style={{ alignItems: "center", marginTop: 28 }}>
        <Body style={{ color: c.mutedForeground, fontSize: 11, letterSpacing: 1 }}>
          v1 · Türkçe oynanır
        </Body>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 20 },
});
