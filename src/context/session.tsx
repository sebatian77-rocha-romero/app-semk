// src/context/session.tsx
import { API_ENDPOINTS } from "@/constants/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { createContext, useContext, useEffect, useState } from "react";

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

interface Cuenta {
  logueado: boolean;
  id?: number;
  email?: string;
  nombre?: string;
  p_apellido?: string;
  s_apellido?: string;
  fecha_nac?: string;
  id_genero?: number;
  token?: string;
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
  iniciarSesion: (email: string, password: string) => Promise<any>;
  registrarCuenta: (data: any) => Promise<any>;
  cerrarSesion: () => Promise<void>;
  enviarSesion: (data: { nback?: NbackResult }) => Promise<any>;
  cargarResultadosDeSesion: (sesionId: number) => Promise<any>;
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

  // --- Obtener token ---
  const getToken = async (): Promise<string | null> => {
    try {
      const token = await AsyncStorage.getItem("token");
      return token;
    } catch (error) {
      console.error("[SEMK] Error al obtener token:", error);
      return null;
    }
  };

  // --- Checar sesión ---
  const checarSesion = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        setCuenta({ logueado: false });
        return;
      }

      const response = await fetch(API_ENDPOINTS.authMe, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.ok && data.data) {
        setCuenta({
          logueado: true,
          id: data.data.id,
          email: data.data.email,
          nombre: data.data.nombre,
          p_apellido: data.data.p_apellido,
          s_apellido: data.data.s_apellido,
          fecha_nac: data.data.fecha_nac,
          id_genero: data.data.id_genero,
          token: token,
        });
      } else {
        await AsyncStorage.removeItem("token");
        setCuenta({ logueado: false });
      }
    } catch (error) {
      console.error("[SEMK] Error al checar sesión:", error);
      setCuenta({ logueado: false });
    }
  };

  // --- Iniciar sesión ---
  const iniciarSesion = async (email: string, password: string) => {
    try {
      const response = await fetch(API_ENDPOINTS.authLogin, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, pass: password }),
      });

      const data = await response.json();

      if (data.ok && data.token) {
        await AsyncStorage.setItem("token", data.token);
        setCuenta({
          logueado: true,
          id: data.usuario?.id,
          email: data.usuario?.email,
          nombre: data.usuario?.nombre,
          p_apellido: data.usuario?.p_apellido,
          s_apellido: data.usuario?.s_apellido,
          fecha_nac: data.usuario?.fecha_nac,
          id_genero: data.usuario?.id_genero,
          token: data.token,
        });
        return { ok: true, ultima_sesion_id: data.ultima_sesion_id };
      }

      return { ok: false, message: data.message || "Error al iniciar sesión" };
    } catch (error) {
      console.error("[SEMK] Error en login:", error);
      return { ok: false, message: "Error de conexión" };
    }
  };

  // --- Registrar cuenta ---
  const registrarCuenta = async (data: any) => {
    try {
      const response = await fetch(API_ENDPOINTS.authRegistro, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.ok && result.token) {
        await AsyncStorage.setItem("token", result.token);
        setCuenta({
          logueado: true,
          id: result.usuario?.id,
          email: result.usuario?.email,
          nombre: result.usuario?.nombre,
          p_apellido: result.usuario?.p_apellido,
          s_apellido: result.usuario?.s_apellido,
          fecha_nac: result.usuario?.fecha_nac,
          id_genero: result.usuario?.id_genero,
          token: result.token,
        });
        return { ok: true };
      }

      return { ok: false, message: result.message || "Error al registrar" };
    } catch (error) {
      console.error("[SEMK] Error en registro:", error);
      return { ok: false, message: "Error de conexión" };
    }
  };

  // --- Cerrar sesión ---
  const cerrarSesion = async () => {
    try {
      await AsyncStorage.removeItem("token");
      setCuenta({ logueado: false });
      router.replace("/");
    } catch (error) {
      console.error("[SEMK] Error al cerrar sesión:", error);
    }
  };

  // --- ENVIAR SESIÓN COMPLETA (CORREGIDO) ---
  const enviarSesion = async (data: { nback?: NbackResult }) => {
    try {
      const token = await getToken();
      if (!token) {
        console.warn("[SEMK] No hay token, usuario no autenticado");
        return { ok: false, message: "No autenticado" };
      }

      const payload = {
        usuario: usuario || undefined,
        academico: academico || undefined,
        dispositivo: dispositivo || undefined,
        stroop: stroop || undefined,
        sart: sart || undefined,
        nback: data.nback || nback || undefined,
      };

      // Verificar que tengamos datos para enviar
      if (!payload.stroop || !payload.sart || !payload.nback) {
        console.warn("[SEMK] Faltan datos de tests para enviar");
        return { ok: false, message: "Faltan datos de tests" };
      }

      console.log(
        "[SEMK] Enviando sesión completa a:",
        API_ENDPOINTS.sesionCompleta,
      );
      console.log("[SEMK] Payload:", JSON.stringify(payload, null, 2));

      const response = await fetch(API_ENDPOINTS.sesionCompleta, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      console.log("[SEMK] Respuesta del servidor:", result);

      if (result.ok) {
        return { ok: true, sesion_id: result.sesion_id };
      }

      return { ok: false, message: result.message || "Error al guardar" };
    } catch (error) {
      console.error("[SEMK] Error al enviar sesión:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Error de conexión";
      return { ok: false, message: errorMessage };
    }
  };

  // --- Cargar resultados de una sesión ---
  const cargarResultadosDeSesion = async (sesionId: number) => {
    try {
      const token = await getToken();
      if (!token) {
        return { ok: false, message: "No autenticado" };
      }

      const response = await fetch(API_ENDPOINTS.sesionPorId(sesionId), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.ok && data.data) {
        // Cargar los datos en el contexto
        if (data.data.stroop) setStroop(data.data.stroop);
        if (data.data.sart) setSart(data.data.sart);
        if (data.data.nback) setNback(data.data.nback);
        return { ok: true, data: data.data };
      }

      return { ok: false, message: data.message || "Error al cargar" };
    } catch (error) {
      console.error("[SEMK] Error al cargar resultados:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Error de conexión";
      return { ok: false, message: errorMessage };
    }
  };

  // --- Efecto para checar sesión al inicio ---
  useEffect(() => {
    checarSesion();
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
