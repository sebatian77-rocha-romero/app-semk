import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import BubblesBackground from "../components/fondo_instrucciones";

interface BloqueInstruccionProps {
  titulo: string;
  texto: string;
  duracion?: string;
  color: string;
}

function BloqueInstruccion({ titulo, texto, duracion, color }: BloqueInstruccionProps) {
  return (
    <View style={[styles.bloque, { borderColor: color }]}>
      <Text style={[styles.bloqueTitulo, { color }]}>{titulo}</Text>
      <Text style={styles.bloqueTexto}>{texto}</Text>
      {duracion ? (
        <Text style={[styles.bloqueDuracion, { color }]}>⏱ Duración: {duracion}</Text>
      ) : null}
    </View>
  );
}

export default function Instrucciones() {
  return (
    <View style={styles.container}>
      <BubblesBackground />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </Pressable>

        <View style={styles.tituloWrap}>
          <Text style={[styles.tituloSombra, { color: "#38BDF8", top: -2, left: -2 }]}>
            INSTRUCCIONES
          </Text>
          <Text style={[styles.tituloSombra, { color: "#F43F5E", top: 2, left: 2 }]}>
            INSTRUCCIONES
          </Text>
          <Text style={styles.titulo}>INSTRUCCIONES</Text>
        </View>

        <BlurView intensity={35} tint="dark" style={styles.card}>
          <Text style={styles.intro}>
            Antes de comenzar, completa este breve formulario y luego realizarás 3 pruebas de atención. Duración total: máx. 10 minutos.

          </Text>
        </BlurView>

        <BloqueInstruccion
          color="#F43F5E"
          titulo="TEST STROOP"
          texto={
            'Verás palabras escritas en distintos colores. Selecciona el color de la tinta, no lo que dice la palabra.Ejemplo: si "ROJO" está escrito en azul, la respuesta correcta es azul. Responde lo más rápido posible, sin cometer errores.'
          }
          duracion="2:30 min"
        />

        <BloqueInstruccion
          color="#38BDF8"
          titulo="TEST SART"
          texto={
            "Aparecerán números del 1 al 9, uno a la vez. Presiona RESPONDER con cada número, excepto cuando sea el 3 — ahí no presiones nada. Los números aparecen brevemente, mantén la concentración."
          }
          duracion="3:00 min"
        />

        <BloqueInstruccion
          color="#7B2FFF"
          titulo="TEST N-BACK"
          texto={
            'Verás una secuencia de letras, una por una. Presiona COINCIDEN si la letra actual es igual a la que apareció 2 posiciones antes. Ejemplo: A → B → A → presiona COINCIDEN (la 3ª letra coincide con la 1ª). Habrá una práctica corta antes de empezar la prueba real.'
          }
          duracion="2:30 min"
        />

        <Pressable
          style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.97 : 1 }] }]}
          onPress={() => router.push("/login")}
        >
          <LinearGradient
            colors={["#2563EB", "#3B82F6", "#38BDF8"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.continuarButton}
          >
            <Text style={styles.continuarText}>CONTINUAR</Text>
          </LinearGradient>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  scrollContent: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 50,
    alignItems: "center",
  },
  backButton: {
    position: "absolute",
    top: 20,
    left: 20,
    zIndex: 5,
  },
  titulo: {
    fontFamily: "VT323",
    color: "#F8FAFC",
    fontSize: 42,
    letterSpacing: 4,
    textAlign: "center",
  },
  tituloWrap: {
    marginBottom: 20,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  tituloSombra: {
    position: "absolute",
    fontFamily: "VT323",
    fontSize: 42,
    letterSpacing: 4,
    textAlign: "center",
    opacity: 0.9,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "rgba(56,189,248,0.6)",
    overflow: "hidden",
    marginBottom: 20,
  },
  intro: {
    color: "#E2E8F0",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  bloque: {
    width: "100%",
    maxWidth: 420,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1.5,
    backgroundColor: "rgba(15,23,42,0.5)",
    marginBottom: 16,
  },
  bloqueTitulo: {
    fontFamily: "VT323",
    fontSize: 22,
    letterSpacing: 2,
    marginBottom: 8,
  },
  bloqueTexto: {
    color: "#CBD5E1",
    fontSize: 14,
    lineHeight: 21,
  },
  bloqueDuracion: {
    fontSize: 13,
    marginTop: 10,
    fontWeight: "600",
  },
  continuarButton: {
    marginTop: 10,
    width: "100%",
    maxWidth: 420,
    paddingVertical: 18,
    borderRadius: 15,
    alignItems: "center",
    shadowColor: "#38BDF8",
    shadowOpacity: 0.8,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  continuarText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 17,
    letterSpacing: 2,
  },
});