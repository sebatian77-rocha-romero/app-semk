import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Dimensions, StyleSheet, View } from "react-native";

const { width, height } = Dimensions.get("window");

export default function Particles() {

  const particles = useMemo(() => {
    return Array.from({ length: 30 }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 4 + 2,
      duration: 4000 + Math.random() * 5000,
    }));
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {particles.map((p, index) => (
        <Particle key={index} {...p} />
      ))}
    </View>
  );
}

function Particle({ x, y, size, duration }: any) {

  const move = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {

    Animated.loop(
      Animated.parallel([

        Animated.sequence([
          Animated.timing(move,{
            toValue:-40,
            duration,
            useNativeDriver:true,
          }),
          Animated.timing(move,{
            toValue:0,
            duration:0,
            useNativeDriver:true,
          })
        ]),

        Animated.sequence([
          Animated.timing(opacity,{
            toValue:1,
            duration:duration/2,
            useNativeDriver:true,
          }),
          Animated.timing(opacity,{
            toValue:0.2,
            duration:duration/2,
            useNativeDriver:true,
          })
        ])

      ])
    ).start();

  },[]);

  return (
    <Animated.View
      style={{
        position:"absolute",
        left:x,
        top:y,
        width:size,
        height:size,
        borderRadius:size,

        backgroundColor:"#7DD3FC",

        opacity,

        transform:[
          {
            translateY:move
          }
        ]
      }}
    />
  );

}