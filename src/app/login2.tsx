import AnimatedBackground from "@/components/AnimatedBackground";
import Particles from "@/components/Particles";
import { useSession } from "@/context/session";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

export default function Login() {
  const { iniciarSesion, cargarResultadosDeSesion } = useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function procesarLogin() {
    setError("");
    if (!email.trim() || !password) {
      setError("Ingresa tu correo y contraseña.");
      return;
    }

    setCargando(true);
    const res = await iniciarSesion(email.trim(), password);

    // Si ya tiene una sesión de test guardada, cargamos sus resultados
    // y lo mandamos directo a verlos (sin repetir Stroop/SART/N-Back).
    if (res.ok && res.ultima_sesion_id) {
      const resultados = await cargarResultadosDeSesion(res.ultima_sesion_id);
      setCargando(false);
      if (resultados.ok) {
        router.replace("/resultados");
        return;
      }
      // Si por algo falla la carga, no bloqueamos el login: lo mandamos
      // al flujo normal para que pueda hacer los tests de nuevo.
      router.replace("/instrucciones");
      return;
    }

    setCargando(false);

    if (!res.ok) {
      setError(res.message || "Correo o contraseña incorrectos.");
      return;
    }

    router.replace("/instrucciones");
  }

  const fade = useRef(new Animated.Value(0)).current;
  const translate = useRef(new Animated.Value(60)).current;
  const shine = useRef(new Animated.Value(-300)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(translate, {
        toValue: 0,
        friction: 7,
        useNativeDriver: true,
      }),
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
      ]),
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      <AnimatedBackground />
      <Particles />

      <KeyboardAvoidingView
        style={{ flex: 1, width: "100%" }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={{
              opacity: fade,
              transform: [{ translateY: translate }],
            }}
          >
            <BlurView intensity={35} tint="dark" style={styles.card}>
              <Pressable
                style={styles.backButton}
                onPress={() => router.back()}
              >
                <Ionicons name="arrow-back" size={24} color="#38BDF8" />
              </Pressable>

              <Animated.View
                style={[
                  styles.shine,
                  {
                    transform: [{ translateX: shine }, { rotate: "25deg" }],
                  },
                ]}
              >
                <LinearGradient
                  colors={[
                    "transparent",
                    "rgba(255,255,255,.15)",
                    "transparent",
                  ]}
                  style={{ flex: 1 }}
                />
              </Animated.View>

              {/* Título con efecto glitch similar al CSS */}
              <View style={styles.titleContainer}>
                <Text style={[styles.title, styles.titleGlitch1]}>
                  INICIAR SESIÓN
                </Text>
                <Text style={[styles.title, styles.titleGlitch2]}>
                  INICIAR SESIÓN
                </Text>
                <Text style={styles.title}>INICIAR SESIÓN</Text>
              </View>

              <Text style={styles.subtitle}>
                Ingrese sus credenciales para continuar
              </Text>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Text style={styles.label}>Correo electrónico</Text>
              <TextInput
                placeholder="tucorreo@ejemplo.com"
                placeholderTextColor="#94A3B8"
                value={email}
                onChangeText={setEmail}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="off"
                importantForAutofill="no"
                style={[styles.input, emailFocused && styles.inputFocused]}
              />

              <Text style={styles.label}>Contraseña</Text>
              <View
                collapsable={false}
                style={[
                  styles.passwordContainer,
                  passwordFocused && styles.passwordContainerFocused,
                ]}
              >
                <TextInput
                  placeholder="Tu contraseña"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="off"
                  importantForAutofill="no"
                  textContentType="oneTimeCode"
                  style={styles.passwordInput}
                  blurOnSubmit={false} // Impide que el campo pierda el foco al presionar Enter
                  returnKeyType="done" // Cambia el botón del teclado a "Listo"
                  onSubmitEditing={procesarLogin} // Ejecuta el login al presionar Enter
                />
                <Pressable onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons
                    name={showPassword ? "eye" : "eye-off"}
                    color="#38BDF8"
                    size={22}
                  />
                </Pressable>
              </View>

              <Pressable
                android_ripple={{ color: "#1E40AF" }}
                disabled={cargando}
                onPress={procesarLogin}
                style={({ pressed }) => [
                  {
                    transform: [{ scale: pressed ? 0.95 : 1 }],
                    opacity: cargando ? 0.7 : 1,
                  },
                ]}
              >
                <View style={styles.buttonWrapper}>
                  {cargando ? (
                    <ActivityIndicator color="#38BDF8" />
                  ) : (
                    <Text style={styles.buttonText}>INICIAR SESIÓN</Text>
                  )}
                </View>
              </Pressable>

              <Pressable onPress={() => router.push("/registro")}>
                <Text style={styles.linkRegistro}>
                  ¿No tienes cuenta?{" "}
                  <Text style={styles.linkRegistroFuerte}>Regístrate</Text>
                </Text>
              </Pressable>
            </BlurView>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    padding: 30,
    overflow: "hidden",
    position: "relative",
    borderRadius: 25,
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    borderWidth: 1,
    borderColor: "#38BDF8",
    shadowColor: "#38BDF8",
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  titleContainer: {
    position: "relative",
    marginBottom: 8,
    alignItems: "center",
  },
  title: {
    fontFamily: "VT323",
    color: "#F8FAFC",
    fontSize: 34,
    fontWeight: "bold",
    textAlign: "center",
    letterSpacing: 5,
    textShadowColor: "#38BDF8",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 0,
  },
  titleGlitch1: {
    position: "absolute",
    left: 0,
    right: 0,
    transform: [{ translateX: -2 }, { translateY: -2 }],
    color: "#F43F5E",
    opacity: 0.6,
    textShadowColor: "transparent",
    zIndex: -1,
  },
  titleGlitch2: {
    position: "absolute",
    left: 0,
    right: 0,
    transform: [{ translateX: 2 }, { translateY: 2 }],
    color: "#38BDF8",
    opacity: 0.6,
    textShadowColor: "transparent",
    zIndex: -1,
  },
  subtitle: {
    color: "#94A3B8",
    textAlign: "center",
    marginBottom: 25,
    fontSize: 15,
    letterSpacing: 1,
    fontFamily: "VT323",
  },
  label: {
    color: "#38BDF8",
    fontSize: 18,
    marginBottom: 6,
    letterSpacing: 1,
    fontFamily: "VT323",
  },
  input: {
    height: 50,
    borderRadius: 4,
    backgroundColor: "transparent",
    paddingHorizontal: 16,
    color: "#F8FAFC",
    marginBottom: 20,
    fontSize: 18,
    fontFamily: "VT323",
    borderWidth: 2,
    borderColor: "#38BDF8",
  },
  inputFocused: {
    borderColor: "#38BDF8",
    shadowColor: "#38BDF8",
    shadowOpacity: 0.9,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  passwordContainer: {
    height: 50,
    borderRadius: 4,
    backgroundColor: "transparent",
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
    borderWidth: 2,
    borderColor: "#38BDF8",
  },
  passwordContainerFocused: {
    borderColor: "#38BDF8",
    shadowColor: "#38BDF8",
    shadowOpacity: 0.9,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  passwordInput: {
    flex: 1,
    color: "#F8FAFC",
    fontSize: 18,
    fontFamily: "VT323",
  },
  buttonWrapper: {
    paddingVertical: 14,
    borderRadius: 4,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#38BDF8",
    backgroundColor: "transparent",
    position: "relative",
    overflow: "hidden",
  },
  buttonText: {
    color: "#38BDF8",
    fontWeight: "bold",
    fontSize: 18,
    letterSpacing: 3,
    fontFamily: "VT323",
    textTransform: "uppercase",
  },
  backButton: {
    position: "absolute",
    top: 16,
    left: 16,
    zIndex: 5,
    padding: 4,
  },
  shine: {
    position: "absolute",
    top: -40,
    left: -120,
    width: 80,
    height: 500,
  },
  errorText: {
    color: "#F87171",
    backgroundColor: "rgba(248, 113, 113, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(248, 113, 113, 0.4)",
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    textAlign: "center",
    marginBottom: 16,
    fontFamily: "VT323",
  },
  linkRegistro: {
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 18,
    fontSize: 16,
    fontFamily: "VT323",
  },
  linkRegistroFuerte: {
    color: "#38BDF8",
    fontWeight: "bold",
  },
});
