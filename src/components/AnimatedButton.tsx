import React, { useEffect, useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
} from "react-native";

interface Props{
    title:string;
    onPress:()=>void;
}

export default function AnimatedButton({title,onPress}:Props){

    const scale=useRef(new Animated.Value(1)).current;
    const glow=useRef(new Animated.Value(0.7)).current;

    useEffect(()=>{

        Animated.loop(

            Animated.sequence([

                Animated.timing(glow,{
                    toValue:1,
                    duration:900,
                    useNativeDriver:false,
                }),

                Animated.timing(glow,{
                    toValue:0.65,
                    duration:900,
                    useNativeDriver:false,
                }),

            ])

        ).start();

    },[]);

    const pressIn=()=>{

        Animated.spring(scale,{
            toValue:0.95,
            useNativeDriver:true,
        }).start();

    };

    const pressOut=()=>{

        Animated.spring(scale,{
            toValue:1,
            friction:4,
            useNativeDriver:true,
        }).start();

        onPress();

    };

    return(

        <Animated.View
            style={[
                styles.container,
                {
                    transform:[{scale}],
                    shadowOpacity:glow,
                }
            ]}
        >

            <Pressable

                onPressIn={pressIn}

                onPressOut={pressOut}

                style={styles.button}
            >

                <Text style={styles.text}>
                    {title}
                </Text>

            </Pressable>

        </Animated.View>

    );

}

const styles=StyleSheet.create({

    container:{

        width:"100%",

        shadowColor:"#3B82F6",

        shadowRadius:25,

        elevation:18,

        borderRadius:16,

    },

    button:{

        backgroundColor:"#2563EB",

        paddingVertical:18,

        borderRadius:16,

        alignItems:"center",

        borderWidth:1,

        borderColor:"#60A5FA",

    },

    text:{

        color:"#fff",

        fontWeight:"bold",

        fontSize:18,

        letterSpacing:2,

    }

});