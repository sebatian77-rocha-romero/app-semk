import React, { useState } from "react";
import AnimatedBackground from "@/components/AnimatedBackground";
import Particles from "@/components/Particles";
import { Animated, Easing } from "react-native";
import { useEffect, useRef } from "react";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
} from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";

export default function Login() {

  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [showPassword,setShowPassword]=useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
const [passwordFocused, setPasswordFocused] = useState(false);

    const fade = useRef(new Animated.Value(0)).current;
const translate = useRef(new Animated.Value(60)).current;
const shine = useRef(new Animated.Value(-300)).current;

useEffect(() => {
    Animated.parallel([

        Animated.timing(fade,{
            toValue:1,
            duration:800,
            useNativeDriver:true,
        }),

        Animated.spring(translate,{
            toValue:0,
            friction:7,
            useNativeDriver:true,
        })

    ]).start();


   Animated.loop(
  Animated.sequence([
    Animated.timing(shine, {
      toValue: 500,
      duration: 3500,
      easing: Easing.linear,
      useNativeDriver: true,
    }),
    Animated.timing(shine, {
      toValue: -300,
      duration: 0,
      useNativeDriver: true,
    }),
  ])
).start();

},[]);



  return(

  <View style={styles.container}>

    <AnimatedBackground/>

    <Particles/>


     <Animated.View
      style={{
        opacity: fade,
        transform: [{ translateY: translate }],
      }}
    > 
    


      <BlurView
        intensity={35}
        tint="dark"
        style={styles.card}
      >
<Pressable
  style={styles.backButton}
  onPress={() => router.back()}
>
  <Ionicons
    name="arrow-back"
    size={24}
    color="white"
  />
</Pressable>

<Animated.View
  style={[
    styles.shine,
    {
      transform: [
        { translateX: shine },
        { rotate: "25deg" },
      ],
    },
  ]}
>
  <LinearGradient
    colors={[
      "transparent",
      "rgba(255,255,255,.25)",
      "transparent",
    ]}
    style={{ flex: 1 }}
  />
</Animated.View>
        <Text style={styles.title}>
          Iniciar Sesión
        </Text>
        <Text style={styles.subtitle}>
Ingrese sus credenciales para continuar
</Text>

        <TextInput
  placeholder="Correo electrónico"
  placeholderTextColor="#94A3B8"
  value={email}
  onChangeText={setEmail}
  onFocus={() => setEmailFocused(true)}
  onBlur={() => setEmailFocused(false)}
  style={[
    styles.input,
    emailFocused && styles.inputFocused
  ]}
/>

     <View
  style={[
    styles.passwordContainer,
    passwordFocused && styles.passwordContainerFocused
  ]}
>

          <TextInput
  placeholder="Contraseña"
  placeholderTextColor="#94A3B8"
  secureTextEntry={!showPassword}
  value={password}
  onChangeText={setPassword}
  onFocus={() => setPasswordFocused(true)}
  onBlur={() => setPasswordFocused(false)}
  style={[
    styles.passwordInput,
    passwordFocused && styles.passwordInputFocused
  ]}
/>

          <Pressable
            onPress={()=>{
              setShowPassword(!showPassword);
            }}
          >

            <Ionicons
              name={showPassword?"eye":"eye-off"}
              color="white"
              size={22}
            />

          </Pressable>

        </View>

        <Pressable
  android_ripple={{ color: "#1E40AF" }}
  style={({ pressed }) => [
    {
      transform: [{ scale: pressed ? 0.97 : 1 }],
    },
  ]}
>
  <LinearGradient
    colors={["#2563EB", "#3B82F6", "#38BDF8"]}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 0 }}
    style={styles.button}
  >
    <Text style={styles.buttonText}>
      INGRESAR
    </Text>
  </LinearGradient>
</Pressable>

      </BlurView>
       </Animated.View>

    </View>

  );

}

const styles=StyleSheet.create({

container:{
flex:1,
backgroundColor:"#0F172A",
justifyContent:"center",
alignItems:"center",
padding:25,
},

card:{
width:"100%",
maxWidth:420,
padding:30,
overflow: "hidden",
position: "relative",
borderRadius:25,
backgroundColor:"rgba(15,23,42,.35)",
borderWidth:1,
borderColor:"#38BDF8",
},

title:{
color:"white",
fontSize:32,
fontWeight:"bold",
textAlign:"center",
marginBottom:30,
},

input:{

height:55,
borderRadius:15,
backgroundColor:"rgba(255,255,255,.08)",

paddingHorizontal:20,
color:"white",

marginBottom:20,

fontSize:16,

borderWidth:2,
borderColor:"transparent",

},

passwordContainer:{

height:55,

borderRadius:15,

backgroundColor:"rgba(255,255,255,.08)",

paddingHorizontal:20,

flexDirection:"row",

alignItems:"center",

marginBottom:25,

borderWidth:2,
borderColor:"transparent",

},

passwordInput:{
flex:1,
color:"white",
fontSize:16,
},

button: {
  paddingVertical: 17,
  borderRadius: 15,
  alignItems: "center",

  shadowColor: "#38BDF8",
  shadowOpacity: 0.8,
  shadowRadius: 15,
  shadowOffset: {
    width: 0,
    height: 0,
  },

  elevation: 12,
},

buttonText: {
  color: "white",
  fontWeight: "bold",
  fontSize: 17,
  letterSpacing: 2,
},
backButton:{
    position:"absolute",
    top:20,
    left:20,
    zIndex:5,
},
subtitle:{
    color:"#94A3B8",
    textAlign:"center",
    marginBottom:25,
    fontSize:15,
},
inputFocused: {

  borderWidth:2,
  borderColor:"#38BDF8",

  shadowColor:"#38BDF8",
  shadowOpacity:0.9,
  shadowRadius:12,
  shadowOffset:{
    width:0,
    height:0,
  },

  elevation:8,

},

passwordContainerFocused:{

  borderWidth:2,
  borderColor:"#38BDF8",

  shadowColor:"#38BDF8",
  shadowOpacity:0.9,
  shadowRadius:12,
  shadowOffset:{
    width:0,
    height:0,
  },

  elevation:8,

},

passwordInputFocused:{

},
shine: {
  position: "absolute",
  top: -40,
  left: -120,
  width: 80,
  height: 500,
},
});

