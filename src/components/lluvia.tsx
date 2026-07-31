// ─────────────────────────────────────────────
//  src/components/RainBackground.tsx
//  Replica el efecto de "lluvia" del CSS original (.container::before):
//  líneas verticales delgadas con degradado rojo/cian que caen en loop.
//  Reemplaza a AnimatedBackground + Particles cuando se quiere el look
//  exacto de la web (matrix rain), sin círculos difuminados.
// ─────────────────────────────────────────────

import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Dimensions, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

const { width, height } = Dimensions.get("window");

const COLORS = ["#F43F5E", "#38BDF8"]; // rojo / cian, igual que la web

interface StreakConfig {
  x: number;
  color: string;
  length: number;
  duration: number;
  delay: number;
  thickness: number;
}

export default function RainBackground() {
  // Columnas espaciadas ~38-45px, igual de densidad que el patrón de 300px/8 líneas de la web
  const columns = Math.max(10, Math.floor(width / 40));

  const streaks = useMemo<StreakConfig[]>(() => {
    return Array.from({ length: columns }).map((_, i) => {
      const color = COLORS[i % 2];
      const jitter = Math.random() * 16 - 8;
      return {
        x: (width / columns) * i + jitter,
        color,
        length: 90 + Math.random() * 80,
        duration: 3200 + Math.random() * 3500,
        delay: Math.random() * 3500,
        thickness: Math.random() > 0.5 ? 2 : 1.5,
      };
    });
  }, [columns]);

  return (
    <View style={[StyleSheet.absoluteFill, styles.bg]} pointerEvents="none">
      {streaks.map((s, idx) => (
        <RainStreak key={idx} {...s} />
      ))}
    </View>
  );
}

function RainStreak({ x, color, length, duration, delay, thickness }: StreakConfig) {
  const translateY = useRef(new Animated.Value(-length)).current;

  useEffect(() => {
    let mounted = true;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(translateY, {
          toValue: height + length,
          duration,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: -length,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    if (mounted) loop.start();
    return () => {
      mounted = false;
      loop.stop();
    };
  }, []);

  return (
    <Animated.View
      style={{
        position: "absolute",
        left: x,
        top: 0,
        width: thickness,
        height: length,
        transform: [{ translateY }],
      }}
    >
      <LinearGradient
        colors={["transparent", color, "transparent"]}
        style={{ flex: 1 }}
      />
      {/* Punto brillante en la cabeza del trazo, como en el CSS original */}
      <View
        style={{
          position: "absolute",
          top: length * 0.45,
          left: -1,
          width: thickness + 2,
          height: thickness + 2,
          borderRadius: thickness + 2,
          backgroundColor: color,
          opacity: 0.2,
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bg: {
    backgroundColor: "#0F172A",
  },
});  