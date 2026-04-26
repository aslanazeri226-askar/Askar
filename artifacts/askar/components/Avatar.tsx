import React from "react";
import { Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { ageEmoji } from "@/lib/avatars";

type AvatarProps = {
  age: number;
  gender: "male" | "female";
  size?: number;
  ring?: string;
  crowned?: boolean;
};

export function Avatar({ age, gender, size = 64, ring, crowned }: AvatarProps) {
  const c = useColors();
  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      {crowned && (
        <Text
          style={{
            fontSize: size * 0.42,
            position: "absolute",
            top: -size * 0.35,
            zIndex: 2,
          }}
        >
          👑
        </Text>
      )}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: c.parchmentDark,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 2,
          borderColor: ring ?? (crowned ? c.gold : c.border),
        }}
      >
        <Text style={{ fontSize: size * 0.55 }}>{ageEmoji(age, gender)}</Text>
      </View>
    </View>
  );
}

export function RoyalCouple({
  player,
  spouse,
  size = 80,
}: {
  player: { age: number; gender: "male" | "female"; firstName: string };
  spouse?: { age: number; gender: "male" | "female"; firstName: string } | null;
  size?: number;
}) {
  const c = useColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 14 }}>
      <View style={{ alignItems: "center" }}>
        <Avatar age={player.age} gender={player.gender} size={size} crowned />
        <Text
          style={{
            color: c.gold,
            fontFamily: "Inter_700Bold",
            fontSize: 11,
            marginTop: 6,
            letterSpacing: 0.5,
          }}
        >
          {player.firstName}
        </Text>
      </View>
      {spouse && (
        <View style={{ alignItems: "center" }}>
          <Avatar age={spouse.age} gender={spouse.gender} size={size * 0.85} crowned />
          <Text
            style={{
              color: c.gold,
              fontFamily: "Inter_600SemiBold",
              fontSize: 11,
              marginTop: 6,
              letterSpacing: 0.5,
            }}
          >
            {spouse.firstName}
          </Text>
        </View>
      )}
    </View>
  );
}
