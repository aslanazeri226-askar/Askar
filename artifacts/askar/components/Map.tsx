import React from "react";
import { View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";

import { useColors } from "@/hooks/useColors";
import { getFactionLines, getRegionLayouts, MAP_HEIGHT, MAP_WIDTH } from "@/lib/mapLayout";
import { FACTIONS, getRegionById } from "@/lib/gameData";

type MapProps = {
  ownership: Record<string, string>; // regionId -> factionId
  playerFactionId: string;
  warFactionIds: string[];
  onPressRegion: (regionId: string) => void;
};

export function Map({ ownership, playerFactionId, warFactionIds, onPressRegion }: MapProps) {
  const c = useColors();
  const layouts = getRegionLayouts();
  const lines = getFactionLines();

  return (
    <View
      style={{
        backgroundColor: c.parchmentDark,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: c.border,
        overflow: "hidden",
      }}
    >
      <Svg width="100%" height={MAP_HEIGHT} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}>
        <Defs>
          <RadialGradient id="bg" cx="50%" cy="50%" r="75%">
            <Stop offset="0%" stopColor="#1f1810" stopOpacity="1" />
            <Stop offset="100%" stopColor="#0a0606" stopOpacity="1" />
          </RadialGradient>
        </Defs>

        {/* Background */}
        <Rect x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#bg)" />

        {/* Grid dots for "map paper" feel */}
        {Array.from({ length: 14 }).map((_, ix) =>
          Array.from({ length: 22 }).map((__, iy) => (
            <Circle
              key={`${ix}-${iy}`}
              cx={20 + ix * 24}
              cy={20 + iy * 24}
              r={0.6}
              fill={c.border}
              opacity={0.5}
            />
          )),
        )}

        {/* Faction connection lines */}
        {lines.map((l, i) => {
          const f = FACTIONS.find((ff) => ff.id === l.factionId);
          return (
            <Line
              key={`l-${i}`}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke={f?.color ?? "#888"}
              strokeWidth={1.5}
              strokeDasharray="3,4"
              opacity={0.55}
            />
          );
        })}

        {/* Regions */}
        {layouts.map((rl) => {
          const ownerId = ownership[rl.id] ?? rl.factionId;
          const owner = FACTIONS.find((f) => f.id === ownerId);
          const fill = owner?.color ?? "#888";
          const isMine = ownerId === playerFactionId;
          const atWar = warFactionIds.includes(ownerId);
          const stroke = isMine ? c.gold : atWar ? c.crimson : "#1a1310";
          const data = getRegionById(rl.id);
          return (
            <React.Fragment key={rl.id}>
              {/* outer ring for at-war or owned */}
              {(isMine || atWar) && (
                <Circle
                  cx={rl.cx}
                  cy={rl.cy}
                  r={rl.r + 4}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={1.5}
                  strokeDasharray={atWar ? "2,3" : undefined}
                  opacity={0.85}
                />
              )}
              <Circle
                cx={rl.cx}
                cy={rl.cy}
                r={rl.r}
                fill={fill}
                stroke={stroke}
                strokeWidth={rl.capital ? 2.5 : 1.5}
                opacity={0.92}
                onPressIn={() => onPressRegion(rl.id)}
              />
              <SvgText
                x={rl.cx}
                y={rl.cy + 4}
                fontSize={rl.capital ? 18 : 14}
                textAnchor="middle"
                fill="#0a0606"
              >
                {data?.region.icon ?? ""}
              </SvgText>
              <SvgText
                x={rl.cx}
                y={rl.cy + rl.r + 14}
                fontSize={11}
                fontWeight="bold"
                textAnchor="middle"
                fill={c.foreground}
              >
                {data?.region.name ?? rl.id}
              </SvgText>
              {rl.capital && (
                <SvgText
                  x={rl.cx}
                  y={rl.cy - rl.r - 6}
                  fontSize={10}
                  textAnchor="middle"
                  fill={c.gold}
                >
                  ✦
                </SvgText>
              )}
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}
