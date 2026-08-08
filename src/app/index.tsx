import { useSession } from "@/context/session";
import { router } from "expo-router";
import { useEffect, useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import RainBackground from "../components/lluvia";

function GlitchHeaderTitle() {
  const offset = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(offset, {
          toValue: 2,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.timing(offset, {
          toValue: -2,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.timing(offset, {
          toValue: 0,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.delay(2000),
      ]),
    ).start();
  }, []);

  return (
    <View style={styles.glitchWrap}>
      <Animated.Text
        style={[
          styles.glitchLayer,
          { color: "#F43F5E", transform: [{ translateX: offset }] },
        ]}
      >
        SISTEMA S.E.M.K
      </Animated.Text>
      <Animated.Text
        style={[
          styles.glitchLayer,
          {
            color: "#38BDF8",
            transform: [{ translateX: Animated.multiply(offset, -1) }],
          },
        ]}
      >
        SISTEMA S.E.M.K
      </Animated.Text>
      <Text style={styles.glitchMain}>SISTEMA S.E.M.K</Text>
    </View>
  );
}

export default function Home() {
  const { width } = useWindowDimensions();
  const isSmall = width < 380;
  const { cuenta, checarSesion, cerrarSesion } = useSession();

  useEffect(() => {
    checarSesion();
  }, []);

  return (
    <View style={styles.container}>
      <RainBackground />

      <View style={styles.cuadro}>
        <GlitchHeaderTitle />
        <View style={styles.divider} />
        <Text style={styles.subtitle}>
          Sistema de Evaluación de la Memoria y koncentración
        </Text>
      </View>

      <View style={styles.authNav}>
        {cuenta?.logueado ? (
          <>
            <Text style={styles.authNavText}>
              Hola, {cuenta.nombre || cuenta.email}
            </Text>
            <Text style={styles.authNavSep}>|</Text>
            <Pressable onPress={() => cerrarSesion()}>
              <Text style={styles.authNavLink}>Cerrar sesión</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable onPress={() => router.push("/login2")}>
              <Text style={styles.authNavLink}>Iniciar sesión</Text>
            </Pressable>
            <Text style={styles.authNavSep}>|</Text>
            <Pressable onPress={() => router.push("/registro")}>
              <Text style={styles.authNavLink}>Registrarse</Text>
            </Pressable>
          </>
        )}
      </View>

      <View style={styles.cCuadro}>
        <View style={styles.miniCard}>
          <Text style={styles.miniCardText}>ENFOQUE</Text>
        </View>
        <View style={styles.miniCard}>
          <Text style={styles.miniCardText}>MEMORIA</Text>
        </View>
        <View style={styles.miniCard}>
          <Text style={styles.miniCardText}>ATENCIÓN</Text>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.ingresarButton,
          pressed && styles.ingresarButtonPressed,
        ]}
        onPress={() => {
          router.push("/instrucciones");
        }}
      >
        <Text style={styles.ingresarText}>INGRESAR</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
    justifyContent: "center",
    alignItems: "center",
    padding: 15,
    gap: 18,
  },

  cuadro: {
    width: "92%",
    maxWidth: 480,
    backgroundColor: "#1E293B",
    borderWidth: 2,
    borderColor: "#38BDF8",
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: "center",
  },

  glitchWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },

  glitchLayer: {
    position: "absolute",
    fontFamily: "VT323",
    fontSize: 26,
    fontWeight: "bold",
    letterSpacing: 3,
    opacity: 0.8,
  },

  glitchMain: {
    fontFamily: "VT323",
    fontSize: 26,
    fontWeight: "bold",
    color: "#F8FAFC",
    letterSpacing: 3,
    textAlign: "center",
  },

  divider: {
    width: "100%",
    height: 1,
    backgroundColor: "rgba(244,63,94,0.5)",
    marginVertical: 14,
  },

  subtitle: {
    fontFamily: "VT323",
    color: "#38BDF8",
    fontSize: 20,
    textAlign: "center",
  },

  authNav: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  authNavText: {
    fontFamily: "VT323",
    color: "#94A3B8",
    fontSize: 15,
  },

  authNavLink: {
    fontFamily: "VT323",
    color: "#38BDF8",
    fontSize: 15,
    letterSpacing: 0.5,
  },

  authNavSep: {
    color: "#334155",
    fontSize: 14,
  },

  cCuadro: {
    width: "92%",
    maxWidth: 480,
    flexDirection: "row",
    gap: 10,
  },

  miniCard: {
    flex: 1,
    backgroundColor: "#0F172A",
    borderWidth: 2,
    borderColor: "#38BDF8",
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.9,
  },

  miniCardText: {
    fontFamily: "VT323",
    color: "#38BDF8",
    fontSize: 15,
    letterSpacing: 1,
  },

  ingresarButton: {
    borderWidth: 2,
    borderColor: "#38BDF8",
    backgroundColor: "#0F172A",
    paddingVertical: 14,
    paddingHorizontal: 40,
  },

  ingresarButtonPressed: {
    backgroundColor: "#1E293B",
  },

  ingresarText: {
    fontFamily: "VT323",
    color: "#F43F5E",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: 3,
  },
});
