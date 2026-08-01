// ─────────────────────────────────────────────
//  src/constants/api.ts
//  Configuración central de la URL del backend SEMK.
// ─────────────────────────────────────────────

export const API_BASE_URL =
  "https://integradora-2-production.up.railway.app/api";

// ── Función para verificar la conexión con el backend ──
export const verificarConexion = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = await response.json();
    console.log("[SEMK] Conexión a Railway exitosa:", data);
    return { ok: true, data };
  } catch (error: any) {
    console.error("[SEMK] Error de conexión:", error.message);
    return { ok: false, error: error.message };
  }
};

// ── Función para hacer peticiones autenticadas ──
export const fetchWithAuth = async (
  endpoint: string,
  options: RequestInit = {},
) => {
  try {
    // Obtener token de AsyncStorage
    const AsyncStorage =
      require("@react-native-async-storage/async-storage").default;
    const token = await AsyncStorage.getItem("token");

    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };

    const response = await fetch(endpoint, {
      ...options,
      headers,
    });

    const data = await response.json();
    return data;
  } catch (error: any) {
    console.error("[SEMK] Error en fetchWithAuth:", error.message);
    return { ok: false, error: error.message };
  }
};

export const API_ENDPOINTS = {
  // ── Catálogos ──
  generos: `${API_BASE_URL}/sesion/generos`,
  carreras: `${API_BASE_URL}/sesion/carreras`,

  // ── Sesiones ──
  sesionCompleta: `${API_BASE_URL}/sesion/completa`,
  sesionPorId: (id: number | string) => `${API_BASE_URL}/sesion/${id}`,
  retroalimentacion: `${API_BASE_URL}/sesion/retroalimentacion`,

  // ── Health Check ──
  health: `${API_BASE_URL}/health`,

  // ── Autenticación ──
  authLogin: `${API_BASE_URL}/auth/login`,
  authRegistro: `${API_BASE_URL}/auth/registro`,
  authLogout: `${API_BASE_URL}/auth/logout`,
  authMe: `${API_BASE_URL}/auth/me`,
};
