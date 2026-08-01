import { router } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

export default function BtnVolver() {
  return (
    <Pressable
      onPress={() => router.push("/")}
      style={({ pressed }) => [styles.boton, pressed && styles.botonPresionado]}
    >
      {({ pressed }) => (
        <Text style={[styles.texto, pressed && styles.textoPresionado]}>
          ← VOLVER AL INICIO
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    alignSelf: "center",
    marginTop: 20,
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderWidth: 2,
    borderColor: "#38BDF8",
    borderRadius: 2,
    backgroundColor: "transparent",
  },
  botonPresionado: {
    backgroundColor: "#38BDF8",
  },
  texto: {
    fontFamily: "VT323",
    fontSize: 18,
    letterSpacing: 1,
    color: "#38BDF8",
    textTransform: "uppercase",
  },
  textoPresionado: {
    color: "#0F172A",
  },
});
