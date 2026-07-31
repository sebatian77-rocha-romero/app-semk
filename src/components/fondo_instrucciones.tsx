// ─────────────────────────────────────────────
//  src/components/BubblesBackground.tsx
//  Replica exacta de .area .circles li en estilos.css:
//  10 cuadros/círculos con degradado cian→rosa que suben desde abajo,
//  rotan 720°, mutan de cuadrado a círculo, y se desvanecen. Loop infinito.
// ─────────────────────────────────────────────

import React, { useEffect, useRef } from "react";
import { Animated, Dimensions, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

const { height } = Dimensions.get("window");

interface CircleConfig {
  leftPct: number; // posición horizontal en %
  size: number;
  delay: number; // ms
  duration: number; // ms
}

// Valores calcados 1:1 de .circles li:nth-child(1..10) en estilos.css
const CIRCLES: CircleConfig[] = [
  { leftPct: 100, size: 80, delay: 0, duration: 25000 },
  { leftPct: 10, size: 20, delay: 2000, duration: 12000 },
  { leftPct: 70, size: 20, delay: 4000, duration: 25000 },
  { leftPct: 40, size: 60, delay: 0, duration: 18000 },
  { leftPct: 65, size: 20, delay: 0, duration: 25000 },
  { leftPct: 75, size: 110, delay: 3000, duration: 25000 },
  { leftPct: 35, size: 150, delay: 7000, duration: 25000 },
  { leftPct: 50, size: 25, delay: 15000, duration: 45000 },
  { leftPct: 20, size: 15, delay: 2000, duration: 35000 },
  { leftPct: 85, size: 150, delay: 0, duration: 11000 },
];

export default function BubblesBackground() {
  return (
    <View style={[StyleSheet.absoluteFill, styles.bg]} pointerEvents="none">
      {CIRCLES.map((c, i) => (
        <Bubble key={i} {...c} />
      ))}
    </View>
  );
}

function Bubble({ leftPct, size, delay, duration }: CircleConfig) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(progress, {
          toValue: 1,
          duration,
          useNativeDriver: false, // necesario: animamos borderRadius (no soportado por el native driver)
        }),
        Animated.timing(progress, { toValue: 0, duration: 0, useNativeDriver: false }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -(height + 1000)],
  });
  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "720deg"],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.02, 0.95, 1],
    outputRange: [0, 1, 1, 0],
  });
  const borderRadius = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, size / 2],
  });

  return (
    <Animated.View
      style={{
        position: "absolute",
        left: `${leftPct}%`,
        bottom: -150,
        width: size,
        height: size,
        opacity,
        borderRadius,
        overflow: "hidden",
        transform: [{ translateY }, { rotate }],
      }}
    >
      <LinearGradient colors={["#38BDF8", "#F43F5E"]} style={{ flex: 1 }} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bg: {
    backgroundColor: "#0F172A",
  },
});