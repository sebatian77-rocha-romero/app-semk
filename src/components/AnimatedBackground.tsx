import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  StyleSheet,
  View,
} from "react-native";

const { width, height } = Dimensions.get("window");

export default function AnimatedBackground() {
  const move1 = useRef(new Animated.Value(0)).current;
  const move2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(move1, {
        toValue: 1,
        duration: 15000,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.timing(move2, {
        toValue: 1,
        duration: 22000,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  const translate1 = move1.interpolate({
    inputRange: [0, 1],
    outputRange: [-80, 80],
  });

  const translate2 = move2.interpolate({
    inputRange: [0, 1],
    outputRange: [80, -80],
  });

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          styles.circle1,
          {
            transform: [
              { translateX: translate1 },
              { translateY: translate1 },
            ],
          },
        ]}
      />

      <Animated.View
        style={[
          styles.circle2,
          {
            transform: [
              { translateX: translate2 },
              { translateY: translate2 },
            ],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circle1: {
    position: "absolute",
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "rgba(0,255,255,0.12)",
    top: -60,
    left: -80,
  },

  circle2: {
    position: "absolute",
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: "rgba(59,130,246,0.10)",
    bottom: -120,
    right: -100,
  },
});