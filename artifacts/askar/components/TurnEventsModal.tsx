import React from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { Body, Button, Divider, Label, Row, Title } from "@/components/Themed";
import { useColors } from "@/hooks/useColors";
import { useGame } from "@/contexts/GameContext";
import { tap } from "@/lib/sfx";

export function TurnEventsModal() {
  const c = useColors();
  const game = useGame();
  const state = game.state;

  if (!state || !state.pendingEvents || state.pendingEvents.length === 0) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={game.acknowledgeEvents}>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.75)",
          justifyContent: "center",
          paddingHorizontal: 18,
        }}
      >
        <View
          style={{
            backgroundColor: c.card,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: c.gold,
            paddingTop: 18,
            paddingBottom: 12,
            maxHeight: "80%",
          }}
        >
          <View style={{ paddingHorizontal: 18 }}>
            <Row style={{ alignItems: "center", justifyContent: "space-between" }}>
              <View style={{ flex: 1 }}>
                <Label style={{ color: c.gold }}>Yıl {state.year}</Label>
                <Title style={{ marginTop: 2 }}>Olaylar</Title>
              </View>
              <Text style={{ fontSize: 28 }}>📜</Text>
            </Row>
          </View>
          <Divider />
          <ScrollView
            style={{ maxHeight: 380 }}
            contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 12 }}
          >
            {state.pendingEvents.map((ev) => (
              <Pressable
                key={ev.id}
                onPress={tap}
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  paddingVertical: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: c.border,
                  gap: 12,
                }}
              >
                <Text style={{ fontSize: 26 }}>{ev.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: c.foreground,
                      fontFamily: "Inter_700Bold",
                      fontSize: 15,
                    }}
                  >
                    {ev.title}
                  </Text>
                  <Body style={{ marginTop: 2, color: c.mutedForeground }}>{ev.desc}</Body>
                </View>
              </Pressable>
            ))}
          </ScrollView>
          <View style={{ paddingHorizontal: 18, paddingTop: 8 }}>
            <Button
              title="Tamam"
              variant="gold"
              onPress={() => {
                game.acknowledgeEvents();
              }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
