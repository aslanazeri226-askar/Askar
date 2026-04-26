import React, { useMemo } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { Avatar } from "@/components/Avatar";
import { Body, Button, Card, Divider, Label, Row, StatPill, SubTitle, Title } from "@/components/Themed";
import { useColors } from "@/hooks/useColors";
import { getRegionById, useGame, type NPC } from "@/contexts/GameContext";
import { error as errSfx, success as okSfx, tap } from "@/lib/sfx";

type Props = {
  npc: NPC | null;
  onClose: () => void;
};

function actionFlash(result: { ok: boolean; message: string }) {
  if (result.ok) okSfx();
  else errSfx();
}

export function NPCSheet({ npc, onClose }: Props) {
  const c = useColors();
  const game = useGame();
  const state = game.state;

  const region = useMemo(() => (npc?.regionId ? getRegionById(npc.regionId) : null), [npc]);
  const inMyLand = !!(
    region && state && state.regions[region.region.id]?.ownerFactionId === state.player.factionId
  );

  if (!npc || !state) return null;

  const isFriend = npc.roles.includes("friend");
  const isWife = npc.roles.includes("wife");
  const isMistress = npc.roles.includes("mistress");
  const isChild = npc.roles.includes("child");
  const isImprisoned = npc.roles.includes("imprisoned");
  const isOppositeSex = npc.gender !== state.player.gender;
  const hasWife = Object.values(state.npcs).some((n) => n.roles.includes("wife") && n.alive);

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.55)",
          justifyContent: "flex-end",
        }}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: c.background,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingTop: 12,
            paddingBottom: 32,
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
          <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 20 }}>
            <Row style={{ alignItems: "center", marginBottom: 14 }}>
              <Avatar age={npc.age} gender={npc.gender} size={72} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Title>
                  {npc.firstName} {npc.lastName}
                </Title>
                <SubTitle style={{ marginTop: 2 }}>
                  {npc.age} yaş · {npc.gender === "male" ? "Erkek" : "Kadın"}
                </SubTitle>
                {region && (
                  <SubTitle style={{ marginTop: 2 }}>
                    {region.region.name} · {region.faction.name}
                  </SubTitle>
                )}
              </View>
            </Row>

            <Row style={{ flexWrap: "wrap", gap: 8 }}>
              <StatPill label="Can" value={npc.hp} color={npc.hp > 50 ? c.forest : c.crimson} />
              <StatPill label="Prestij" value={npc.prestige} />
              {isWife && <StatPill label="Eş" value="❤" color={c.crimson} />}
              {isMistress && <StatPill label="Metres" value="🥀" color={c.crimson} />}
              {isFriend && <StatPill label="Arkadaş" value="✓" color={c.forest} />}
              {isChild && <StatPill label="Evlat" value="👶" />}
              {isImprisoned && <StatPill label="Zindan" value="⛓" color={c.crimson} />}
            </Row>

            <Divider />

            <Label style={{ marginBottom: 10 }}>Etkileşim</Label>

            {!isChild && (
              <View style={{ gap: 8 }}>
                {!isFriend && (
                  <Button
                    title="Arkadaş Ol"
                    variant="secondary"
                    onPress={() => actionFlash(game.befriend(npc.id))}
                  />
                )}
                {isFriend && !npc.invitedToPalace && (
                  <Button
                    title="Saraya Davet Et"
                    variant="gold"
                    onPress={() => actionFlash(game.invitePalace(npc.id))}
                  />
                )}
                {isOppositeSex && !isWife && !isMistress && (
                  <>
                    <Button
                      title="Romantik Yaklaş"
                      variant="secondary"
                      onPress={() => actionFlash(game.romance(npc.id))}
                    />
                    {!hasWife && (
                      <Button
                        title="Evlen"
                        variant="primary"
                        onPress={() => actionFlash(game.marry(npc.id))}
                      />
                    )}
                    {hasWife && (
                      <Button
                        title="Metres Yap"
                        variant="secondary"
                        onPress={() => actionFlash(game.takeMistress(npc.id))}
                      />
                    )}
                  </>
                )}

                <Button
                  title="Dövüş"
                  variant="danger"
                  onPress={() => actionFlash(game.fight(npc.id))}
                />

                {inMyLand && !isImprisoned && (
                  <Button
                    title="Zindana At"
                    variant="danger"
                    onPress={() => actionFlash(game.imprison(npc.id))}
                  />
                )}

                {isImprisoned && (
                  <Button
                    title="Salıver"
                    variant="secondary"
                    onPress={() => actionFlash(game.release(npc.id))}
                  />
                )}

                {npc.roles.includes("governor") && (
                  <Button
                    title="Vali ile Konuş (Prestij 40+)"
                    variant="gold"
                    onPress={() => actionFlash(game.speakGovernor(npc.id))}
                  />
                )}
              </View>
            )}

            {isChild && (
              <Card>
                <Body>
                  Bu senin çocuğun. {npc.firstName} büyüdüğünde tahtın yeni varisi olabilir.
                </Body>
              </Card>
            )}

            <View style={{ height: 14 }} />
            <Button title="Kapat" variant="ghost" onPress={() => { tap(); onClose(); }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function NPCRow({
  npc,
  onPress,
  trailing,
}: {
  npc: NPC;
  onPress: () => void;
  trailing?: React.ReactNode;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        backgroundColor: c.card,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: c.border,
        marginBottom: 8,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Avatar age={npc.age} gender={npc.gender} size={44} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text
          style={{
            color: c.foreground,
            fontFamily: "Inter_600SemiBold",
            fontSize: 15,
          }}
        >
          {npc.firstName} {npc.lastName}
          {!npc.alive ? " †" : ""}
        </Text>
        <Text
          style={{
            color: c.mutedForeground,
            fontFamily: "Inter_400Regular",
            fontSize: 12,
            marginTop: 2,
          }}
        >
          {npc.age} yaş · Can {npc.hp} · Prestij {npc.prestige}
        </Text>
      </View>
      {trailing}
    </Pressable>
  );
}
