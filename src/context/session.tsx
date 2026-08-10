// IMPORTANTE — por qué está hecho así:
// ll backend en Railway (routes/auth.routes.js) usa un JWT(json web toke) guardado en una
// cookie httpOnly (`semk_token`), NO un token en el cuerpo de la respuesta
// JSON. /login, /registro y   nunca mandan un campo `token`.
// Por eso aquí NO usamos AsyncStorage + Authorization: Bearer — usamos
// `credentials: "include"` en cada fetch para que el navegador/RN mande y
// reciba esa cookie automáticamente, igual que la versión web.
//
// Además, POST /api/sesion/completa NO requiere sesión iniciada (el diseño
// original es de acceso público, sin registro obligatorio). Por eso
// enviarSesion() ya no bloquea el envío cuando no hay cuenta logueada.

import { API_ENDPOINTS } from "@/constants/api";
import {
  initComportamientoTracking,
  obtenerComportamiento,
  reiniciarComportamiento,
} from "@/services/comportamiento";
import { router } from "expo-router";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

// --- Tipos ---
interface Usuario {
  nombre: string;
  p_apellido: string;
  s_apellido: string;
  fecha_nac: string;
  edad: number | "";
  id_genero: number;
  genero: string;
}

interface Academico {
  id_carrera: number;
  carrera: string;
  grado: number;
}

interface Dispositivo {
  horas_celular: string;
  apps_distractoras: string[];
  dispositivo?: string;
  origen?: string;
  sistema_operativo?: string | null;
  tipo_red?: string | null;
  tiempo_pantalla_real_min?: number | null;
  app_mas_usada_real?: string | null;
}

interface StroopResult {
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
  detalle: any[];
}

interface SartResult {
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

interface NbackResult {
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

export interface Cuenta {
  logueado: boolean;
  usuario_id?: number;
  email?: string;
  nombre?: string;
  p_apellido?: string;
  s_apellido?: string;
  fecha_nac?: string; // YYYY-MM-DD, para prellenar el Formulario
  id_genero?: number;
  ultima_sesion_id?: number | null;
}

interface SessionContextProps {
  // Datos del formulario
  usuario: Usuario | null;
  academico: Academico | null;
  dispositivo: Dispositivo | null;
  // Resultados de tests
  stroop: StroopResult | null;
  sart: SartResult | null;
  nback: NbackResult | null;
  // Cuenta
  cuenta: Cuenta | null;
  // Setters
  setUsuario: (data: Usuario) => void;
  setAcademico: (data: Academico) => void;
  setDispositivo: (data: Dispositivo) => void;
  setStroop: (data: StroopResult) => void;
  setSart: (data: SartResult) => void;
  setNback: (data: NbackResult) => void;
  // Acciones
  checarSesion: () => Promise<void>;
  iniciarSesion: (
    email: string,
    password: string,
  ) => Promise<{
    ok: boolean;
    message?: string;
    ultima_sesion_id?: number | null;
  }>;
  registrarCuenta: (
    data: Record<string, any>,
  ) => Promise<{ ok: boolean; message?: string }>;
  cerrarSesion: () => Promise<void>;
  enviarSesion: (overrides?: {
    stroop?: StroopResult;
    sart?: SartResult;
    nback?: NbackResult;
  }) => Promise<{ ok: boolean; message?: string; sesion_id?: number }>;
  cargarResultadosDeSesion: (
    sesionId: number,
  ) => Promise<{ ok: boolean; message?: string }>;
}

const SessionContext = createContext<SessionContextProps | undefined>(
  undefined,
);

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [academico, setAcademico] = useState<Academico | null>(null);
  const [dispositivo, setDispositivo] = useState<Dispositivo | null>(null);
  const [stroop, setStroop] = useState<StroopResult | null>(null);
  const [sart, setSart] = useState<SartResult | null>(null);
  const [nback, setNback] = useState<NbackResult | null>(null);
  const [cuenta, setCuenta] = useState<Cuenta | null>(null);

  // --- Iniciar tracking de comportamiento (cambios de app, orientación,
  // batería) una sola vez, igual que tracking.js se carga una vez por
  // página en la web ---
  useEffect(() => {
    initComportamientoTracking();
  }, []);

  // --- Checar sesión (GET /api/auth/me, cookie httpOnly) ---
  const checarSesion = useCallback(async () => {
    try {
      const res = await fetch(API_ENDPOINTS.authMe, {
        credentials: "include",
      });
      const data = await res.json();

      if (data.ok && data.logueado) {
        setCuenta({
          logueado: true,
          usuario_id: data.usuario_id,
          email: data.email,
          nombre: data.nombre,
          p_apellido: data.p_apellido,
          s_apellido: data.s_apellido,
          fecha_nac: data.fecha_nac,
          id_genero: data.id_genero,
          ultima_sesion_id: data.ultima_sesion_id ?? null,
        });
      } else {
        setCuenta({ logueado: false });
      }
    } catch (err) {
      console.error("[SEMK] Error al checar sesión:", err);
      setCuenta({ logueado: false });
    }
  }, []);

  // --- Iniciar sesión (POST /api/auth/login) ---
  const iniciarSesion = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await fetch(API_ENDPOINTS.authLogin, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, pass: password }),
        });
        const data = await res.json();

        if (!data.ok) {
          return {
            ok: false,
            message: data.message || "Correo o contraseña incorrectos.",
          };
        }

        // /login solo regresa usuario_id/email/ultima_sesion_id. Pedimos
        // el perfil completo (nombre, apellidos, fecha_nac, id_genero) para
        // poder prellenar el Formulario sin volver a preguntar.
        await checarSesion();

        return { ok: true, ultima_sesion_id: data.ultima_sesion_id ?? null };
      } catch (err) {
        console.error("[SEMK] Error al iniciar sesión:", err);
        return { ok: false, message: "Error de conexión. Intenta de nuevo." };
      }
    },
    [checarSesion],
  );

  // --- Registrar cuenta (POST /api/auth/registro) ---
  const registrarCuenta = useCallback(async (payload: Record<string, any>) => {
    try {
      const res = await fetch(API_ENDPOINTS.authRegistro, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!data.ok) {
        return {
          ok: false,
          message: data.message || "No se pudo crear la cuenta.",
        };
      }

      // Ya tenemos todos estos datos porque el usuario los acaba de
      // escribir en el formulario de registro — no hace falta otra llamada.
      setCuenta({
        logueado: true,
        usuario_id: data.usuario_id,
        email: data.email,
        nombre: payload.nombre,
        p_apellido: payload.p_apellido,
        s_apellido: payload.s_apellido,
        fecha_nac: payload.fecha_nac,
        id_genero: payload.id_genero,
        ultima_sesion_id: null,
      });

      return { ok: true };
    } catch (err) {
      console.error("[SEMK] Error al registrar cuenta:", err);
      return { ok: false, message: "Error de conexión. Intenta de nuevo." };
    }
  }, []);

  // --- Cerrar sesión (POST /api/auth/logout) ---
  const cerrarSesion = useCallback(async () => {
    try {
      await fetch(API_ENDPOINTS.authLogout, {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.warn("[SEMK] Error al cerrar sesión:", err);
    }
    setCuenta({ logueado: false });
    router.replace("/");
  }, []);

  // --- Enviar sesión completa (POST /api/sesion/completa) ---
  // No requiere estar logueado: el backend acepta invitados. Si hay una
  // cuenta activa, mandamos id_usuario_existente para reusar esa fila de
  // `usuarios` en vez de crear una nueva.
  const enviarSesion = useCallback(
    async (overrides?: {
      stroop?: StroopResult;
      sart?: SartResult;
      nback?: NbackResult;
    }) => {
      const stroopFinal = overrides?.stroop || stroop;
      const sartFinal = overrides?.sart || sart;
      const nbackFinal = overrides?.nback || nback;

      if (!academico || !stroopFinal || !sartFinal || !nbackFinal) {
        console.warn("[SEMK] Faltan datos de tests para enviar", {
          academico: !!academico,
          stroop: !!stroopFinal,
          sart: !!sartFinal,
          nback: !!nbackFinal,
        });
        return { ok: false, message: "Faltan datos de tests por completar." };
      }

      const payload: Record<string, any> = {
        usuario,
        academico,
        dispositivo: dispositivo || {
          horas_celular: "",
          apps_distractoras: [],
        },
        stroop: stroopFinal,
        sart: sartFinal,
        nback: nbackFinal,
        // Coincide con la tabla `comportamiento_sesion` (igual que nback.js
        // en la web, que llama a obtenerComportamiento() al armar el payload)
        comportamiento: obtenerComportamiento(),
      };

      if (cuenta?.logueado && cuenta.usuario_id) {
        payload.id_usuario_existente = cuenta.usuario_id;
      }

      try {
        console.log(
          "[SEMK] Enviando sesión completa a:",
          API_ENDPOINTS.sesionCompleta,
        );

        const res = await fetch(API_ENDPOINTS.sesionCompleta, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        console.log("[SEMK] Respuesta del servidor:", data);

        if (!data.ok) {
          return {
            ok: false,
            message: data.message || "Error al guardar la sesión.",
          };
        }
        // Reiniciar contadores de comportamiento para la siguiente
        // aplicación de la batería de tests.
        reiniciarComportamiento();
        return { ok: true, sesion_id: data.sesion_id };
      } catch (err) {
        console.error("[SEMK] Error al enviar sesión:", err);
        return {
          ok: false,
          message: "Error de conexión. No se pudo guardar en el servidor.",
        };
      }
    },
    [usuario, academico, dispositivo, stroop, sart, nback, cuenta],
  );

  // --- Cargar resultados de una sesión ya guardada (GET /api/sesion/:id) ---
  const cargarResultadosDeSesion = useCallback(async (idSesion: number) => {
    try {
      const res = await fetch(API_ENDPOINTS.sesionPorId(idSesion));
      const json = await res.json();
      if (!json.ok || !json.data) {
        return {
          ok: false,
          message: json.message || "No se pudo cargar tu última sesión.",
        };
      }

      const { usuario: u, stroop: s, sart: sa, nback: nb } = json.data;

      if (u) {
        setUsuario({
          nombre: u.nombre || "",
          p_apellido: u.p_apellido || "",
          s_apellido: u.s_apellido || "",
          fecha_nac: u.fecha_nac || "",
          edad: "",
          id_genero: u.id_genero ?? 0,
          genero: "",
        });
      }
      if (s) setStroop({ ...s, detalle: s.detalle || [] });
      if (sa) setSart(sa);
      if (nb) setNback(nb);

      return { ok: true };
    } catch (err) {
      console.error("[SEMK] Error al cargar resultados de sesión:", err);
      return {
        ok: false,
        message: "Error de conexión al cargar tus resultados.",
      };
    }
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
        cuenta,
        setUsuario,
        setAcademico,
        setDispositivo,
        setStroop,
        setSart,
        setNback,
        checarSesion,
        iniciarSesion,
        registrarCuenta,
        cerrarSesion,
        enviarSesion,
        cargarResultadosDeSesion,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
};

export const useSession = () => {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession debe usarse dentro de SessionProvider");
  }
  return context;
};
