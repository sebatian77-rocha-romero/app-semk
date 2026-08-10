// ─────────────────────────────────────────────
//  src/app/login.tsx
//  Pantalla de FORMULARIO DE DATOS del participante.
//  Calca 1:1 la sección <section class="formulario"> de test.html
//  (campos, orden y validaciones de formulario.js).
//  Nota: se mantiene el nombre de archivo "login.tsx" porque ya es
//  a donde navega el botón CONTINUAR de instrucciones.tsx.
// ─────────────────────────────────────────────

import { API_ENDPOINTS } from "@/constants/api";
import { useSession } from "@/context/session";
import {
  obtenerInfoDispositivo,
  pedirPermisoUsoPantalla,
  tienePermisoUsoPantalla,
} from "@/services/dispositivo";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import SelectField, { SelectOption } from "../components/select";

const USO_TELEFONO_OPTS: SelectOption[] = [
  { label: "1 hora o menos", value: "1 hora o menos" },
  { label: "1-3 horas", value: "1-3 horas" },
  { label: "3-5 horas", value: "3-5 horas" },
  { label: "5-7 horas", value: "5-7 horas" },
  { label: "7 horas o más", value: "7 horas o más" },
];

const APPS_OPTS: SelectOption[] = [
  { label: "Facebook", value: "Facebook" },
  { label: "Instagram", value: "Instagram" },
  { label: "Twitter", value: "Twitter" },
  { label: "YouTube", value: "YouTube" },
  { label: "Twitch", value: "Twitch" },
  { label: "Discord", value: "Discord" },
  { label: "WhatsApp", value: "WhatsApp" },
  { label: "Otras", value: "otras" },
];

function calcularEdad(fechaISO: string): number | "" {
  if (!fechaISO) return "";
  const nac = new Date(fechaISO);
  if (isNaN(nac.getTime())) return "";
  const hoy = new Date();
  let edad = hoy.getFullYear() - nac.getFullYear();
  const mes = hoy.getMonth() - nac.getMonth();
  if (mes < 0 || (mes === 0 && hoy.getDate() < nac.getDate())) edad--;
  return edad;
}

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

// Convierte AAAA-MM-DD (lo que manda el backend, ej. en cuenta.fecha_nac)
// a DD/MM/AAAA (lo que se ve en el input).
function fechaISOToDisplay(fechaISO: string): string {
  const [anio, mes, dia] = (fechaISO || "").split("-");
  if (!dia || !mes || !anio) return "";
  return `${dia}/${mes}/${anio}`;
}

export default function Formulario() {
  const { setUsuario, setAcademico, setDispositivo, cuenta } = useSession();
  const yaTieneCuenta = !!cuenta?.logueado;

  // Catálogos cargados desde la API
  const [generos, setGeneros] = useState<SelectOption[]>([]);
  const [carreras, setCarreras] = useState<SelectOption[]>([]);
  const [cargandoGeneros, setCargandoGeneros] = useState(true);
  const [cargandoCarreras, setCargandoCarreras] = useState(true);

  // Campos del formulario
  const [nombre, setNombre] = useState("");
  const [pApellido, setPApellido] = useState("");
  const [sApellido, setSApellido] = useState("");
  const [genero, setGenero] = useState("");
  const [fechaNac, setFechaNac] = useState("");
  const [carrera, setCarrera] = useState("");
  const [usoTelefono, setUsoTelefono] = useState("");
  const [permisoUsoPantalla, setPermisoUsoPantalla] = useState<
    "verificando" | "concedido" | "no_concedido"
  >("verificando");

  useEffect(() => {
    if (Platform.OS !== "android") {
      setPermisoUsoPantalla("no_concedido");
      return;
    }
    tienePermisoUsoPantalla().then((ok) =>
      setPermisoUsoPantalla(ok ? "concedido" : "no_concedido"),
    );

    // Cuando el usuario activa el permiso en Ajustes y regresa a la app
    // (la app pasa de background a active), lo volvemos a checar — no
    // hay forma de saber "ya lo activaste" sin esto.
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        tienePermisoUsoPantalla().then((ok) =>
          setPermisoUsoPantalla(ok ? "concedido" : "no_concedido"),
        );
      }
    });
    return () => sub.remove();
  }, []);

  async function activarUsoRealPantalla() {
    await pedirPermisoUsoPantalla();
  }
  const [apps, setApps] = useState("");
  const [appsOtra, setAppsOtra] = useState("");

  useEffect(() => {
    cargarGeneros();
    cargarCarreras();
  }, []);

  // Si ya hay una cuenta logueada, no le volvemos a preguntar nombre,
  // fecha de nacimiento ni género: se llenan solos con lo que ya
  // guardó al registrarse.
  useEffect(() => {
    if (!yaTieneCuenta) return;
    if (cuenta?.nombre) setNombre(cuenta.nombre);
    if (cuenta?.p_apellido) setPApellido(cuenta.p_apellido);
    if (cuenta?.s_apellido) setSApellido(cuenta.s_apellido);
    if (cuenta?.fecha_nac) setFechaNac(fechaISOToDisplay(cuenta.fecha_nac));
    if (cuenta?.id_genero) setGenero(String(cuenta.id_genero));
  }, [yaTieneCuenta, cuenta]);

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

  async function cargarCarreras() {
    try {
      const res = await fetch(API_ENDPOINTS.carreras);
      const json = await res.json();
      if (json.ok && json.data?.length) {
        setCarreras(
          json.data.map((c: any) => ({ label: c.descr, value: String(c.id) })),
        );
      }
    } catch (err) {
      console.warn("[SEMK] No se pudieron cargar carreras:", err);
    } finally {
      setCargandoCarreras(false);
    }
  }

  async function procesarContinuar() {
    const appTop = apps === "otras" ? appsOtra.trim() : apps;
    const fechaNacISO = fechaDisplayToISO(fechaNac);
    const edad = calcularEdad(fechaNacISO);

    if (!nombre.trim())
      return Alert.alert("Falta un dato", "Por favor ingresa tu nombre.");
    if (!pApellido.trim())
      return Alert.alert(
        "Falta un dato",
        "Por favor ingresa tu primer apellido.",
      );
    if (!sApellido.trim())
      return Alert.alert(
        "Falta un dato",
        "Por favor ingresa tu segundo apellido.",
      );
    if (!fechaNacISO)
      return Alert.alert(
        "Falta un dato",
        "Por favor ingresa tu fecha de nacimiento (DD/MM/AAAA).",
      );
    if (!genero)
      return Alert.alert("Falta un dato", "Por favor selecciona tu género.");
    if (!carrera)
      return Alert.alert("Falta un dato", "Por favor selecciona tu carrera.");
    if (!usoTelefono)
      return Alert.alert(
        "Falta un dato",
        "Por favor selecciona las horas de uso del celular.",
      );
    if (!appTop)
      return Alert.alert(
        "Falta un dato",
        "Por favor selecciona la app que más tiempo te quita.",
      );

    const generoText = generos.find((g) => g.value === genero)?.label || "";
    const carreraText = carreras.find((c) => c.value === carrera)?.label || "";

    // ── Guardar en la mochila (SessionContext) ──
    setUsuario({
      nombre: nombre.trim(),
      p_apellido: pApellido.trim(),
      s_apellido: sApellido.trim(),
      fecha_nac: fechaNacISO,
      edad,
      id_genero: parseInt(genero, 10),
      genero: generoText,
    });

    setAcademico({
      id_carrera: parseInt(carrera, 10),
      carrera: carreraText,
      grado: 1,
    });

    // origen, tipo de dispositivo, SO y red — equivalente al bloque que
    // nback.js arma leyendo navigator.userAgent en la web
    const infoDispositivo = await obtenerInfoDispositivo();

    setDispositivo({
      horas_celular: usoTelefono,
      apps_distractoras: [appTop],
      ...infoDispositivo,
    });

    // Siguiente pantalla: Test Stroop
    router.push("./stroop");
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </Pressable>

        <View style={styles.tituloWrap}>
          <Text
            style={[
              styles.tituloSombra,
              {
                color: "#F43F5E",
                transform: [{ translateX: -2 }, { translateY: -2 }],
              },
            ]}
          >
            FORMULARIO DE DATOS
          </Text>
          <Text
            style={[
              styles.tituloSombra,
              {
                color: "#38BDF8",
                transform: [{ translateX: 2 }, { translateY: 2 }],
              },
            ]}
          >
            FORMULARIO DE DATOS
          </Text>
          <Text style={styles.titulo}>FORMULARIO DE DATOS</Text>
        </View>

        <View style={styles.linea} />

        {yaTieneCuenta && (
          <View style={styles.cuentaNota}>
            <Text style={styles.cuentaNotaText}>
              Ya tenemos estos datos de tu cuenta ✓
            </Text>
          </View>
        )}

        {/* ── Nombres ── */}
        <View style={styles.campo}>
          <Text style={styles.label}>Primer apellido:</Text>
          <TextInput
            style={[styles.input, yaTieneCuenta && styles.inputDisabled]}
            value={pApellido}
            onChangeText={setPApellido}
            placeholder="Apellido"
            placeholderTextColor="#64748B"
            editable={!yaTieneCuenta}
          />
        </View>

        <View style={styles.campo}>
          <Text style={styles.label}>Segundo apellido:</Text>
          <TextInput
            style={[styles.input, yaTieneCuenta && styles.inputDisabled]}
            value={sApellido}
            onChangeText={setSApellido}
            placeholder="Apellido"
            placeholderTextColor="#64748B"
            editable={!yaTieneCuenta}
          />
        </View>

        <View style={styles.campo}>
          <Text style={styles.label}>Nombre:</Text>
          <TextInput
            style={[styles.input, yaTieneCuenta && styles.inputDisabled]}
            value={nombre}
            onChangeText={setNombre}
            placeholder="Nombre"
            placeholderTextColor="#64748B"
            editable={!yaTieneCuenta}
          />
        </View>

        {/* ── Género ── */}
        <SelectField
          label="Género"
          value={genero}
          onChange={setGenero}
          options={generos}
          loading={cargandoGeneros}
          disabled={yaTieneCuenta}
        />

        {/* ── Fecha de nacimiento ── */}
        <View style={styles.campo}>
          <Text style={styles.label}>Fecha de nacimiento</Text>
          <TextInput
            style={[styles.input, yaTieneCuenta && styles.inputDisabled]}
            value={fechaNac}
            onChangeText={(texto) => setFechaNac(formatearFechaInput(texto))}
            placeholder="DD/MM/AAAA"
            placeholderTextColor="#64748B"
            keyboardType="number-pad"
            maxLength={10}
            editable={!yaTieneCuenta}
          />
        </View>

        {/* ── Carrera ── */}
        <SelectField
          label="Carrera"
          value={carrera}
          onChange={setCarrera}
          options={carreras}
          loading={cargandoCarreras}
        />

        <View style={styles.linea} />

        {/* ── Uso del teléfono ── */}
        <SelectField
          label="Uso del teléfono"
          value={usoTelefono}
          onChange={setUsoTelefono}
          options={USO_TELEFONO_OPTS}
        />

        {/* ── Apps ── */}
        <SelectField
          label="Aplicaciones en las que pasa más tiempo o le quitan tiempo"
          value={apps}
          onChange={setApps}
          options={APPS_OPTS}
        />

        {apps === "otras" && (
          <View style={styles.campo}>
            <TextInput
              style={styles.input}
              value={appsOtra}
              onChangeText={setAppsOtra}
              placeholder="Escribe el nombre de la app"
              placeholderTextColor="#64748B"
            />
          </View>
        )}

        {/* ── Uso real de pantalla (opcional, solo Android) ── */}
        {Platform.OS === "android" && (
          <View style={styles.usoRealBox}>
            {permisoUsoPantalla === "concedido" ? (
              <Text style={styles.usoRealTextOk}>
                ✓ Acceso a datos de uso activado — tus respuestas se
                complementarán con tu tiempo de pantalla real de las últimas
                24h.
              </Text>
            ) : (
              <>
                <Text style={styles.usoRealText}>
                  Opcional: activa el acceso a datos de uso de Android para que
                  también registremos tu tiempo de pantalla real (además de lo
                  que acabas de responder arriba).
                </Text>
                <Pressable
                  style={styles.usoRealBtn}
                  onPress={activarUsoRealPantalla}
                  disabled={permisoUsoPantalla === "verificando"}
                >
                  <Text style={styles.usoRealBtnText}>
                    ACTIVAR ACCESO A DATOS DE USO
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.continuarButton,
            pressed && styles.continuarButtonPressed,
          ]}
          onPress={procesarContinuar}
        >
          <Text style={styles.continuarText}>CONTINUAR</Text>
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
    padding: 15,
    paddingTop: 50,
    paddingBottom: 50,
  },
  backButton: {
    position: "absolute",
    top: 20,
    left: 20,
    zIndex: 5,
  },
  tituloWrap: {
    marginBottom: 16,
    marginTop: 10,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  titulo: {
    fontFamily: "VT323",
    color: "#F8FAFC",
    fontSize: 24,
    letterSpacing: 2,
    textAlign: "center",
  },
  tituloSombra: {
    position: "absolute",
    left: 0,
    right: 0,
    fontFamily: "VT323",
    fontSize: 24,
    letterSpacing: 2,
    textAlign: "center",
    opacity: 0.9,
  },
  linea: {
    height: 1,
    backgroundColor: "#38BDF8",
    marginBottom: 20,
  },
  campo: {
    marginBottom: 18,
  },
  label: {
    fontFamily: "VT323",
    color: "#38BDF8",
    fontSize: 17,
    letterSpacing: 1,
    marginBottom: 6,
  },
  input: {
    borderWidth: 2,
    borderColor: "#38BDF8",
    color: "#F8FAFC",
    fontFamily: "VT323",
    fontSize: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  inputDisabled: {
    borderColor: "#475569",
    color: "#94A3B8",
    opacity: 0.7,
  },
  cuentaNota: {
    borderWidth: 1,
    borderColor: "#00E676",
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 18,
    backgroundColor: "rgba(0,230,118,0.08)",
  },
  cuentaNotaText: {
    fontFamily: "VT323",
    color: "#00E676",
    fontSize: 15,
    letterSpacing: 1,
    textAlign: "center",
  },
  usoRealBox: {
    borderWidth: 1,
    borderColor: "#7b2fff",
    borderRadius: 4,
    padding: 14,
    marginBottom: 20,
    backgroundColor: "rgba(123,47,255,0.06)",
  },
  usoRealText: {
    fontFamily: "VT323",
    color: "#94A3B8",
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 10,
  },
  usoRealTextOk: {
    fontFamily: "VT323",
    color: "#00E676",
    fontSize: 15,
    lineHeight: 20,
  },
  usoRealBtn: {
    borderWidth: 2,
    borderColor: "#7b2fff",
    borderRadius: 4,
    paddingVertical: 10,
    alignItems: "center",
  },
  usoRealBtnText: {
    fontFamily: "VT323",
    color: "#7b2fff",
    fontSize: 15,
    letterSpacing: 1,
  },
  continuarButton: {
    borderWidth: 3,
    borderColor: "#38BDF8",
    backgroundColor: "transparent",
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 10,
  },
  continuarButtonPressed: {
    backgroundColor: "rgba(56,189,248,0.15)",
  },
  continuarText: {
    fontFamily: "VT323",
    color: "#38BDF8",
    fontSize: 20,
    fontWeight: "bold",
    letterSpacing: 2,
  },
});
