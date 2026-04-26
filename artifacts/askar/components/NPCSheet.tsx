import React, { useMemo } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { Avatar } from "@/components/Avatar";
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

function OpinionBar({ value }: { value: number }) {
  const c = useColors();
  const pct = Math.max(0, Math.min(100, value));
  const color = pct > 70 ? c.forest : pct > 40 ? c.gold : c.crimson;
  const label = pct > 75 ? "Sevgi" : pct > 55 ? "Saygı" : pct > 30 ? "Kayıtsız" : "Düşman";
  return (
    <View style={{ marginTop: 4 }}>
      <Row style={{ justifyContent: "space-between", marginBottom: 4 }}>
        <Label>Beğeni</Label>
        <Text
          style={{
            color,
            fontFamily: "Inter_700Bold",
            fontSize: 11,
            letterSpacing: 0.5,
          }}
        >
          {label} · {pct}/100
        </Text>
      </Row>
      <View
        style={{
          height: 8,
          width: "100%",
          backgroundColor: c.muted,
          borderRadius: 4,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: c.border,
        }}
      >
        <View
          style={{
            width: `${pct}%`,
            height: "100%",
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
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
  const isHusband = npc.roles.includes("husband");
  const isMistress = npc.roles.includes("mistress");
  const isChild = npc.roles.includes("child");
  const isImprisoned = npc.roles.includes("imprisoned");
  const isChief = npc.roles.includes("chief");
  const isRuler = npc.roles.includes("ruler");
  const isOppositeSex = npc.gender !== state.player.gender;
  const playerHasSpouse = Object.values(state.npcs).some(
    (n) => (n.roles.includes("wife") || n.roles.includes("husband")) && n.alive,
  );
  const isPlayerSpouse =
    (isWife || isHusband) && npc.spouseId === state.player.id;

  const isCrowned = isRuler || isPlayerSpouse;

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.65)",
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
          <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 20 }}>
            <Row style={{ alignItems: "flex-end", marginBottom: 14 }}>
              <Avatar age={npc.age} gender={npc.gender} size={72} crowned={isCrowned} />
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
              {(isWife || isHusband) && <StatPill label="Eş" value="❤" color={c.crimson} />}
              {isMistress && <StatPill label="Metres" value="🥀" color={c.crimson} />}
              {isFriend && <StatPill label="Dost" value="✓" color={c.forest} />}
              {isChild && <StatPill label="Evlat" value="👶" />}
              {isChief && <StatPill label="Şef" value="🪶" color={c.gold} />}
              {isRuler && <StatPill label="Hükümdar" value="👑" color={c.gold} />}
              {isImprisoned && <StatPill label="Zindan" value="⛓" color={c.crimson} />}
            </Row>

            <View style={{ height: 12 }} />
            <OpinionBar value={npc.opinion} />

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
                {isOppositeSex && !isWife && !isHusband && !isMistress && (
                  <>
                    <Button
                      title="Romantik Yaklaş"
                      variant="secondary"
                      onPress={() => actionFlash(game.romance(npc.id))}
                    />
                    {!playerHasSpouse && (
                      <Button
                        title="Evlen"
                        variant="primary"
                        onPress={() => actionFlash(game.marry(npc.id))}
                      />
                    )}
                    {playerHasSpouse && (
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
            <Button
              title="Kapat"
              variant="ghost"
              onPress={() => {
                tap();
                onClose();
              }}
            />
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
  crowned,
}: {
  npc: NPC;
  onPress: () => void;
  trailing?: React.ReactNode;
  crowned?: boolean;
}) {
  const c = useColors();
  const isCrowned = crowned ?? npc.roles.includes("ruler");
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
      <Avatar age={npc.age} gender={npc.gender} size={44} crowned={isCrowned} />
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
          {npc.age} yaş · Can {npc.hp} · Beğeni {npc.opinion}
        </Text>
      </View>
      {trailing}
    </Pressable>
  );
}
