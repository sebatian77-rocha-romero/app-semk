// ─────────────────────────────────────────────
//  src/app/registro.tsx
//  Pantalla de CREAR CUENTA (registro real).
//  Antes este archivo era una copia de login2.tsx; ahora llama a
//  registrarCuenta() del SessionContext, que pega a POST /api/auth/registro
//  con los campos exactos que valida auth.routes.js:
//  nombre, p_apellido, s_apellido?, fecha_nac (YYYY-MM-DD), id_genero,
//  email, pass (min 8, 1 número, 1 mayúscula), c_pass (=== pass).
// ─────────────────────────────────────────────

// ─────────────────────────────────────────────
//  src/app/registro.tsx
//  Pantalla de CREAR CUENTA (registro real).
//  Antes este archivo era una copia de login2.tsx; ahora llama a
//  registrarCuenta() del SessionContext, que pega a POST /api/auth/registro
//  con los campos exactos que valida auth.routes.js:
//  nombre, p_apellido, s_apellido?, fecha_nac (YYYY-MM-DD), id_genero,
//  email, pass (min 8, 1 número, 1 mayúscula), c_pass (=== pass).
// ─────────────────────────────────────────────

import AnimatedBackground from "@/components/AnimatedBackground";
import Particles from "@/components/Particles";
import { API_ENDPOINTS } from "@/constants/api";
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
import SelectField, { SelectOption } from "../components/select";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Da formato DD/MM/AAAA mientras el usuario escribe solo dígitos.
function formatearFechaInput(texto: string): string {
  const digitos = texto.replace(/\D/g, "").slice(0, 8); // máx 8 dígitos: DDMMAAAA
  const dia = digitos.slice(0, 2);
  const mes = digitos.slice(2, 4);
  const anio = digitos.slice(4, 8);

  if (digitos.length <= 2) return dia;
  if (digitos.length <= 4) return `${dia}/${mes}`;
  return `${dia}/${mes}/${anio}`;
}

// Convierte DD/MM/AAAA (lo que ve el usuario) a AAAA-MM-DD (lo que espera el backend).
function fechaDisplayToISO(fechaDisplay: string): string {
  const [dia, mes, anio] = fechaDisplay.split("/");
  if (!dia || !mes || !anio || anio.length < 4) return "";
  return `${anio}-${mes}-${dia}`;
}

export default function Registro() {
  const { registrarCuenta } = useSession();

  // REFERENCIAS para los inputs de contraseña
  const passInputRef = useRef<TextInput>(null);
  const cPassInputRef = useRef<TextInput>(null);

  // Catálogo de géneros cargado desde la API
  const [generos, setGeneros] = useState<SelectOption[]>([]);
  const [cargandoGeneros, setCargandoGeneros] = useState(true);

  // Campos del formulario
  const [nombre, setNombre] = useState("");
  const [pApellido, setPApellido] = useState("");
  const [sApellido, setSApellido] = useState("");
  const [fechaNac, setFechaNac] = useState("");
  const [genero, setGenero] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [cPass, setCPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showCPass, setShowCPass] = useState(false);

  const [emailFocused, setEmailFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);
  const [cPassFocused, setCPassFocused] = useState(false);

  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    cargarGeneros();
  }, []);

  async function cargarGeneros() {
    try {
      const res = await fetch(API_ENDPOINTS.generos);
      const json = await res.json();
      if (json.ok && json.data?.length) {
        setGeneros(
          json.data.map((g: any) => ({ label: g.descr, value: String(g.id) })),
        );
      }
    } catch (err) {
      console.warn("[SEMK] No se pudieron cargar géneros:", err);
    } finally {
      setCargandoGeneros(false);
    }
  }

  function validar(fechaNacISO: string): string | null {
    if (!nombre.trim()) return "Ingresa tu nombre.";
    if (!pApellido.trim()) return "Ingresa tu primer apellido.";
    if (!fechaNacISO) return "Ingresa tu fecha de nacimiento (DD/MM/AAAA).";
    if (!genero) return "Selecciona tu género.";
    if (!email.trim() || !EMAIL_RE.test(email.trim()))
      return "Ingresa un correo electrónico válido.";
    if (pass.length < 8)
      return "La contraseña debe tener al menos 8 caracteres.";
    if (!/[0-9]/.test(pass))
      return "La contraseña debe incluir al menos un número.";
    if (!/[A-Z]/.test(pass))
      return "La contraseña debe incluir al menos una mayúscula.";
    if (cPass !== pass) return "Las contraseñas no coinciden.";
    return null;
  }

  async function procesarRegistro() {
    setError("");
    const fechaNacISO = fechaDisplayToISO(fechaNac);

    const mensaje = validar(fechaNacISO);
    if (mensaje) {
      setError(mensaje);
      return;
    }

    setCargando(true);
    const res = await registrarCuenta({
      nombre: nombre.trim(),
      p_apellido: pApellido.trim(),
      s_apellido: sApellido.trim() || null,
      fecha_nac: fechaNacISO,
      id_genero: parseInt(genero, 10),
      email: email.trim(),
      pass,
      c_pass: cPass,
    });
    setCargando(false);

    if (!res.ok) {
      setError(res.message || "No se pudo crear la cuenta.");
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
                  CREAR CUENTA
                </Text>
                <Text style={[styles.title, styles.titleGlitch2]}>
                  CREAR CUENTA
                </Text>
                <Text style={styles.title}>CREAR CUENTA</Text>
              </View>

              <Text style={styles.subtitle}>
                Regístrate para guardar tu historial de sesiones
              </Text>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Text style={styles.label}>Primer apellido</Text>
              <TextInput
                placeholder="Apellido"
                placeholderTextColor="#94A3B8"
                value={pApellido}
                onChangeText={setPApellido}
                autoComplete="off"
                importantForAutofill="no"
                style={styles.input}
              />

              <Text style={styles.label}>Segundo apellido (opcional)</Text>
              <TextInput
                placeholder="Apellido"
                placeholderTextColor="#94A3B8"
                value={sApellido}
                onChangeText={setSApellido}
                autoComplete="off"
                importantForAutofill="no"
                style={styles.input}
              />

              <Text style={styles.label}>Nombre</Text>
              <TextInput
                placeholder="Nombre"
                placeholderTextColor="#94A3B8"
                value={nombre}
                onChangeText={setNombre}
                autoComplete="off"
                importantForAutofill="no"
                style={styles.input}
              />

              <Text style={styles.label}>Fecha de nacimiento</Text>
              <TextInput
                placeholder="DD/MM/AAAA"
                placeholderTextColor="#94A3B8"
                value={fechaNac}
                onChangeText={(texto) =>
                  setFechaNac(formatearFechaInput(texto))
                }
                keyboardType="number-pad"
                maxLength={10}
                autoComplete="off"
                importantForAutofill="no"
                style={styles.input}
              />

              <SelectField
                label="Género"
                value={genero}
                onChange={setGenero}
                options={generos}
                loading={cargandoGeneros}
              />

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
                  passFocused && styles.passwordContainerFocused,
                ]}
              >
                <TextInput
                  ref={passInputRef}
                  placeholder="Mínimo 8 caracteres, 1 número, 1 mayúscula"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPass}
                  value={pass}
                  onChangeText={setPass}
                  onFocus={() => setPassFocused(true)}
                  onBlur={() => setPassFocused(false)}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="off"
                  importantForAutofill="no"
                  textContentType="oneTimeCode"
                  style={styles.passwordInput}
                  blurOnSubmit={false}
                  returnKeyType="next"
                  onSubmitEditing={() => {
                    cPassInputRef.current?.focus();
                  }}
                />
                <Pressable onPress={() => setShowPass(!showPass)}>
                  <Ionicons
                    name={showPass ? "eye" : "eye-off"}
                    color="#38BDF8"
                    size={22}
                  />
                </Pressable>
              </View>

              <Text style={styles.label}>Confirmar contraseña</Text>
              <View
                collapsable={false}
                style={[
                  styles.passwordContainer,
                  cPassFocused && styles.passwordContainerFocused,
                ]}
              >
                <TextInput
                  ref={cPassInputRef}
                  placeholder="Repite tu contraseña"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showCPass}
                  value={cPass}
                  onChangeText={setCPass}
                  onFocus={() => setCPassFocused(true)}
                  onBlur={() => setCPassFocused(false)}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="off"
                  importantForAutofill="no"
                  textContentType="oneTimeCode"
                  style={styles.passwordInput}
                  blurOnSubmit={false}
                  returnKeyType="done"
                  onSubmitEditing={procesarRegistro}
                />
                <Pressable onPress={() => setShowCPass(!showCPass)}>
                  <Ionicons
                    name={showCPass ? "eye" : "eye-off"}
                    color="#38BDF8"
                    size={22}
                  />
                </Pressable>
              </View>

              <Pressable
                android_ripple={{ color: "#1E40AF" }}
                disabled={cargando}
                onPress={procesarRegistro}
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
                    <Text style={styles.buttonText}>CREAR CUENTA</Text>
                  )}
                </View>
              </Pressable>

              <Pressable onPress={() => router.replace("/login2")}>
                <Text style={styles.linkRegistro}>
                  ¿Ya tienes cuenta?{" "}
                  <Text style={styles.linkRegistroFuerte}>Inicia sesión</Text>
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
    paddingVertical: 50,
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
    fontSize: 30,
    fontWeight: "bold",
    textAlign: "center",
    letterSpacing: 4,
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
    fontSize: 17,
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
    marginBottom: 18,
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
    marginBottom: 18,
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
    marginTop: 6,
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
