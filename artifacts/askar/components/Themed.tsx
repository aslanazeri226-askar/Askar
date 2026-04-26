import React from "react";
import {
  Pressable,
  type PressableProps,
  StyleSheet,
  Text,
  type TextProps,
  View,
  type ViewProps,
} from "react-native";

import { useColors } from "@/hooks/useColors";
import { tap } from "@/lib/sfx";

export function Card({ style, ...props }: ViewProps) {
  const c = useColors();
  return (
    <View
      {...props}
      style={[
        {
          backgroundColor: c.card,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: c.border,
          padding: 14,
        },
        style,
      ]}
    />
  );
}

export function Title({ style, ...props }: TextProps) {
  const c = useColors();
  return (
    <Text
      {...props}
      style={[
        {
          color: c.foreground,
          fontFamily: "Inter_700Bold",
          fontSize: 22,
          letterSpacing: 0.3,
        },
        style,
      ]}
    />
  );
}

export function SubTitle({ style, ...props }: TextProps) {
  const c = useColors();
  return (
    <Text
      {...props}
      style={[
        {
          color: c.mutedForeground,
          fontFamily: "Inter_500Medium",
          fontSize: 13,
          letterSpacing: 0.2,
        },
        style,
      ]}
    />
  );
}

export function Body({ style, ...props }: TextProps) {
  const c = useColors();
  return (
    <Text
      {...props}
      style={[
        { color: c.foreground, fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
        style,
      ]}
    />
  );
}

export function Label({ style, ...props }: TextProps) {
  const c = useColors();
  return (
    <Text
      {...props}
      style={[
        {
          color: c.mutedForeground,
          fontFamily: "Inter_600SemiBold",
          fontSize: 11,
          letterSpacing: 1.2,
          textTransform: "uppercase",
        },
        style,
      ]}
    />
  );
}

type ButtonProps = PressableProps & {
  title: string;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "gold";
  size?: "sm" | "md";
};

export function Button({
  title,
  variant = "primary",
  size = "md",
  style,
  onPress,
  disabled,
  ...rest
}: ButtonProps) {
  const c = useColors();
  const colors = {
    primary: { bg: c.primary, fg: c.primaryForeground, border: c.primary },
    secondary: { bg: c.card, fg: c.foreground, border: c.border },
    ghost: { bg: "transparent", fg: c.foreground, border: "transparent" },
    danger: { bg: c.destructive, fg: c.destructiveForeground, border: c.destructive },
    gold: { bg: c.accent, fg: c.accentForeground, border: c.goldDark },
  } as const;
  const v = colors[variant];
  const padV = size === "sm" ? 8 : 13;
  const padH = size === "sm" ? 12 : 18;
  const fs = size === "sm" ? 13 : 15;
  return (
    <Pressable
      {...rest}
      disabled={disabled}
      onPress={(e) => {
        tap();
        onPress?.(e);
      }}
      style={({ pressed }) => [
        {
          backgroundColor: v.bg,
          borderColor: v.border,
          borderWidth: 1,
          paddingVertical: padV,
          paddingHorizontal: padH,
          borderRadius: 10,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        typeof style === "function" ? style({ pressed, hovered: false }) : style,
      ]}
    >
      <Text
        style={{
          color: v.fg,
          fontFamily: "Inter_600SemiBold",
          fontSize: fs,
          letterSpacing: 0.3,
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function Divider() {
  const c = useColors();
  return <View style={{ height: 1, backgroundColor: c.border, marginVertical: 12 }} />;
}

export function Row({ style, ...props }: ViewProps) {
  return <View {...props} style={[styles.row, style]} />;
}

export function StatPill({
  label,
  value,
  color,
}: {
  label: string;
  value: string | number;
  color?: string;
}) {
  const c = useColors();
  return (
    <View
      style={{
        backgroundColor: c.muted,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 999,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        borderWidth: 1,
        borderColor: c.border,
      }}
    >
      <Text
        style={{
          color: c.mutedForeground,
          fontFamily: "Inter_500Medium",
          fontSize: 11,
          letterSpacing: 0.5,
          textTransform: "uppercase",
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: color ?? c.foreground,
          fontFamily: "Inter_700Bold",
          fontSize: 13,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
