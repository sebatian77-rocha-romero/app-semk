// ─────────────────────────────────────────────
//  src/context/SessionContext.tsx
//  "La mochila": guarda todo lo que se va recolectando pantalla por
//  pantalla (formulario -> stroop -> sart -> nback -> resultados) y
//  arma el payload EXACTO que espera POST /api/sesion/completa
//  (routes/sesion.routes.js), reemplazando lo que sessionStorage
//  hacía en la web.
// ─────────────────────────────────────────────

import { API_ENDPOINTS } from "@/constants/api";
import * as Device from "expo-device";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useState,
} from "react";
import { Platform } from "react-native";

// ── Formas de cada bloque, calcadas del backend ──

export interface UsuarioData {
  nombre: string;
  p_apellido: string;
  s_apellido: string;
  fecha_nac: string; // YYYY-MM-DD
  edad?: number | "";
  id_genero: number | null;
  genero: string; // texto, solo para mostrar en resultados
}

export interface AcademicoData {
  id_carrera: number | null;
  carrera: string; // texto, solo para mostrar en resultados
  grado: number;
}

export interface DispositivoData {
  horas_celular: string | number;
  apps_distractoras: string[];
  tiempo_pantalla_real_min?: number | null;
  app_mas_usada_real?: string | null;
  origen?: string;
  dispositivo?: string | null; // 'movil' | 'escritorio' | 'tablet'
  sistema_operativo?: string | null;
  navegador?: string | null;
  tipo_red?: string | null;
}

export interface StroopDetalleItem {
  orden: number;
  tipo: string;
  palabra: string;
  color_tinta: string;
  respuesta_usuario: string;
  correcto: boolean;
  rt_ms: number;
}

export interface StroopData {
  rt_congruente_ms: number;
  rt_incongruente_ms: number;
  efecto_stroop_ms: number;
  aciertos_congruente: number;
  aciertos_incongruente: number;
  errores_congruente: number;
  errores_incongruente: number;
  total_items: number;
  tasa_error_pct: number;
  duracion_total_ms: number;
  detalle: StroopDetalleItem[];
}

export interface SartData {
  errores_omision: number;
  errores_comision: number;
  aciertos: number;
  total_go: number;
  total_nogo: number;
  tasa_omision_pct: number;
  tasa_comision_pct: number;
  rt_promedio_ms: number;
  rt_desviacion_ms: number;
  duracion_total_ms: number;
}

export interface NbackData {
  nivel_n: number;
  pct_aciertos: number;
  aciertos: number;
  errores_omision: number;
  errores_comision: number;
  total_targets: number;
  total_lures: number;
  rt_promedio_ms: number;
  rt_desviacion_ms: number;
  duracion_total_ms: number;
}

export interface ComportamientoData {
  cambios_pestana: number;
  segundos_fuera: number;
  en_que_test_salio: string[];
  orientacion: string | null;
  tipo_input: string | null;
  nivel_bateria_pct: number | null;
}

export interface CuentaData {
  logueado: boolean;
  usuario_id?: number;
  email?: string;
  nombre?: string;
  p_apellido?: string;
  s_apellido?: string;
  ultima_sesion_id?: number | null;
}

interface SessionState {
  usuario: UsuarioData | null;
  academico: AcademicoData | null;
  dispositivo: DispositivoData | null;
  stroop: StroopData | null;
  sart: SartData | null;
  nback: NbackData | null;
  comportamiento: ComportamientoData;
  cuenta: CuentaData | null;
}

const comportamientoInicial: ComportamientoData = {
  cambios_pestana: 0,
  segundos_fuera: 0,
  en_que_test_salio: [],
  orientacion: null,
  tipo_input: "touch",
  nivel_bateria_pct: null,
};

const estadoInicial: SessionState = {
  usuario: null,
  academico: null,
  dispositivo: null,
  stroop: null,
  sart: null,
  nback: null,
  comportamiento: comportamientoInicial,
  cuenta: null,
};

interface SessionContextValue extends SessionState {
  setUsuario: (data: UsuarioData) => void;
  setAcademico: (data: AcademicoData) => void;
  setDispositivo: (data: Partial<DispositivoData>) => void;
  setStroop: (data: StroopData) => void;
  setSart: (data: SartData) => void;
  setNback: (data: NbackData) => void;
  registrarCambioPestana: (segundosFuera: number, testActual: string) => void;
  actualizarComportamiento: (data: Partial<ComportamientoData>) => void;
  buildPayload: (
    overrides?: Partial<SessionState>,
  ) => Record<string, any> | null;
  enviarSesion: (
    overrides?: Partial<SessionState>,
  ) => Promise<{ ok: boolean; message?: string; sesion_id?: number }>;
  reset: () => void;
  // ── Cuenta (login / registro) ──
  checarSesion: () => Promise<void>;
  iniciarSesion: (
    email: string,
    pass: string,
  ) => Promise<{
    ok: boolean;
    message?: string;
    ultima_sesion_id?: number | null;
  }>;
  registrarCuenta: (
    payload: Record<string, any>,
  ) => Promise<{ ok: boolean; message?: string }>;
  cerrarSesion: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | undefined>(
  undefined,
);

function detectarInfoDispositivo(): Partial<DispositivoData> {
  return {
    origen: "app-movil",
    dispositivo:
      Device.deviceType === Device.DeviceType.TABLET ? "tablet" : "movil",
    sistema_operativo: `${Platform.OS} ${Platform.Version}`,
  };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuarioState] = useState<UsuarioData | null>(null);
  const [academico, setAcademicoState] = useState<AcademicoData | null>(null);
  const [dispositivo, setDispositivoState] = useState<DispositivoData | null>(
    null,
  );
  const [stroop, setStroopState] = useState<StroopData | null>(null);
  const [sart, setSartState] = useState<SartData | null>(null);
  const [nback, setNbackState] = useState<NbackData | null>(null);
  const [comportamiento, setComportamientoState] = useState<ComportamientoData>(
    comportamientoInicial,
  );
  const [cuenta, setCuentaState] = useState<CuentaData | null>(null);

  const setUsuario = useCallback(
    (data: UsuarioData) => setUsuarioState(data),
    [],
  );
  const setAcademico = useCallback(
    (data: AcademicoData) => setAcademicoState(data),
    [],
  );

  const setDispositivo = useCallback((data: Partial<DispositivoData>) => {
    setDispositivoState((prev) => ({
      ...(prev || { horas_celular: "", apps_distractoras: [] }),
      ...detectarInfoDispositivo(),
      ...data,
    }));
  }, []);

  const setStroop = useCallback((data: StroopData) => setStroopState(data), []);
  const setSart = useCallback((data: SartData) => setSartState(data), []);
  const setNback = useCallback((data: NbackData) => setNbackState(data), []);

  const actualizarComportamiento = useCallback(
    (data: Partial<ComportamientoData>) => {
      setComportamientoState((prev) => ({ ...prev, ...data }));
    },
    [],
  );

  // Igual que tracking.js: acumula segundos fuera y en qué test salió
  const registrarCambioPestana = useCallback(
    (segundosFuera: number, testActual: string) => {
      setComportamientoState((prev) => ({
        ...prev,
        cambios_pestana: prev.cambios_pestana + 1,
        segundos_fuera: prev.segundos_fuera + segundosFuera,
        en_que_test_salio: [...prev.en_que_test_salio, testActual],
      }));
    },
    [],
  );

  const buildPayload = useCallback(
    (overrides?: Partial<SessionState>) => {
      const data = {
        usuario,
        academico,
        dispositivo,
        stroop,
        sart,
        nback,
        comportamiento,
        ...overrides,
      };
      if (
        !data.usuario ||
        !data.academico ||
        !data.stroop ||
        !data.sart ||
        !data.nback
      ) {
        console.warn(
          "[SEMK] buildPayload: faltan datos todavía (usuario/academico/stroop/sart/nback).",
        );
        return null;
      }
      return {
        usuario: data.usuario,
        academico: data.academico,
        dispositivo: data.dispositivo || {
          horas_celular: "",
          apps_distractoras: [],
        },
        stroop: data.stroop,
        sart: data.sart,
        nback: data.nback,
        comportamiento: data.comportamiento,
      };
    },
    [usuario, academico, dispositivo, stroop, sart, nback, comportamiento],
  );

  const enviarSesion = useCallback(
    async (overrides?: Partial<SessionState>) => {
      const payload = buildPayload(overrides);
      if (!payload) {
        return {
          ok: false,
          message: "Faltan datos por completar antes de enviar.",
        };
      }
      try {
        const res = await fetch(API_ENDPOINTS.sesionCompleta, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        return json;
      } catch (err: any) {
        console.error("[SEMK] Error al enviar sesión:", err);
        return {
          ok: false,
          message: err?.message || "Error de red al enviar la sesión.",
        };
      }
    },
    [buildPayload],
  );

  // ── Cuenta: calca inicio_sesion.js / registro.js / index.js de la web ──
  // Usa fetch con credentials:"include" para que la cookie httpOnly
  // (semk_token) que pone el backend viaje en cada request, igual que
  // en el navegador.
  const checarSesion = useCallback(async () => {
    try {
      const res = await fetch(API_ENDPOINTS.authMe, { credentials: "include" });
      const data = await res.json();
      if (data.ok) setCuentaState(data.logueado ? data : { logueado: false });
    } catch (err) {
      console.warn("[SEMK] No se pudo verificar la sesión:", err);
    }
  }, []);

  const iniciarSesion = useCallback(async (email: string, pass: string) => {
    try {
      const res = await fetch(API_ENDPOINTS.authLogin, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, pass }),
      });
      const data = await res.json();
      if (!data.ok)
        return {
          ok: false,
          message: data.message || "Correo o contraseña incorrectos.",
        };

      setCuentaState({
        logueado: true,
        usuario_id: data.usuario_id,
        email: data.email,
        ultima_sesion_id: data.ultima_sesion_id,
      });
      return { ok: true, ultima_sesion_id: data.ultima_sesion_id };
    } catch (err: any) {
      console.error("[SEMK] Error al iniciar sesión:", err);
      return { ok: false, message: "Error de conexión. Intenta de nuevo." };
    }
  }, []);

  const registrarCuenta = useCallback(async (payload: Record<string, any>) => {
    try {
      const res = await fetch(API_ENDPOINTS.authRegistro, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.ok)
        return {
          ok: false,
          message: data.message || "No se pudo crear la cuenta.",
        };

      setCuentaState({
        logueado: true,
        usuario_id: data.usuario_id,
        email: data.email,
        ultima_sesion_id: null,
      });
      return { ok: true };
    } catch (err: any) {
      console.error("[SEMK] Error al registrar:", err);
      return { ok: false, message: "Error de conexión. Intenta de nuevo." };
    }
  }, []);

  const cerrarSesion = useCallback(async () => {
    try {
      await fetch(API_ENDPOINTS.authLogout, {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.warn("[SEMK] Error al cerrar sesión:", err);
    }
    setCuentaState({ logueado: false });
  }, []);

  const reset = useCallback(() => {
    setUsuarioState(null);
    setAcademicoState(null);
    setDispositivoState(null);
    setStroopState(null);
    setSartState(null);
    setNbackState(null);
    setComportamientoState(comportamientoInicial);
  }, []);

  return (
    <SessionContext.Provider
      value={{
        usuario,
        academico,
        dispositivo,
        stroop,
        sart,
        nback,
        comportamiento,
        cuenta,
        setUsuario,
        setAcademico,
        setDispositivo,
        setStroop,
        setSart,
        setNback,
        registrarCambioPestana,
        actualizarComportamiento,
        buildPayload,
        enviarSesion,
        reset,
        checarSesion,
        iniciarSesion,
        registrarCuenta,
        cerrarSesion,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession() debe usarse dentro de <SessionProvider>.");
  }
  return ctx;
}
