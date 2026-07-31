import React, { useEffect, useRef } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function GlitchTitle() {

  const opacity = useRef(new Animated.Value(1)).current;
  const offset = useRef(new Animated.Value(0)).current;

  useEffect(() => {

    Animated.loop(

      Animated.sequence([

        Animated.parallel([

          Animated.timing(opacity,{
            toValue:0.6,
            duration:70,
            useNativeDriver:true,
          }),

          Animated.timing(offset,{
            toValue:3,
            duration:70,
            useNativeDriver:true,
          }),

        ]),

        Animated.parallel([

          Animated.timing(opacity,{
            toValue:1,
            duration:70,
            useNativeDriver:true,
          }),

          Animated.timing(offset,{
            toValue:-3,
            duration:70,
            useNativeDriver:true,
          }),

        ]),

        Animated.parallel([

          Animated.timing(offset,{
            toValue:0,
            duration:70,
            useNativeDriver:true,
          }),

        ]),

      ])

    ).start();

  },[]);

  return (

    <View style={styles.container}>

      <Animated.Text
        style={[
          styles.shadowBlue,
          {
            opacity,
            transform:[{translateX:offset}],
          },
        ]}>
        SEMK
      </Animated.Text>

      <Animated.Text
        style={[
          styles.shadowPink,
          {
            opacity,
            transform:[{translateX:Animated.multiply(offset,-1)}],
          },
        ]}>
        SEMK
      </Animated.Text>

      <Text style={styles.main}>
        SEMK
      </Text>

    </View>

  );

}

const styles = StyleSheet.create({

  container:{
    alignItems:"center",
    justifyContent:"center",
    marginBottom:15,
  },

  main:{
    fontSize:46,
    fontWeight:"900",
    color:"#fff",
    letterSpacing:6,
    textShadowColor:"#00E5FF",
    textShadowRadius:20,
  },

  shadowBlue:{
    position:"absolute",
    fontSize:46,
    fontWeight:"900",
    color:"#00E5FF",
    left:2,
  },

  shadowPink:{
    position:"absolute",
    fontSize:46,
    fontWeight:"900",
    color:"#FF0088",
    left:-2,
  },

});