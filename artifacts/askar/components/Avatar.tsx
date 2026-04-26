import React from "react";
import { Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { ageEmoji } from "@/lib/avatars";

type AvatarProps = {
  age: number;
  gender: "male" | "female";
  size?: number;
  ring?: string;
};

export function Avatar({ age, gender, size = 64, ring }: AvatarProps) {
  const c = useColors();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c.parchmentDark,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        borderColor: ring ?? c.gold,
      }}
    >
      <Text style={{ fontSize: size * 0.55 }}>{ageEmoji(age, gender)}</Text>
    </View>
  );
}
