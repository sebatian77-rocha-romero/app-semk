import * as Device from "expo-device";
import { Platform } from "react-native";

export interface InfoDispositivo {
  origen: "app";
  dispositivo: "movil" | "tablet" | "escritorio";
  sistema_operativo: string | null;
  tipo_red: string | null;
  tiempo_pantalla_real_min: number | null;
  app_mas_usada_real: string | null;
}

// Nuestro propio paquete — se excluye del cálculo para que "abrir SEMK"
// no cuente como "la app que más usas".
const PAQUETE_PROPIO = "com.sebaz.SEMK";

function mapearTipoDispositivo(): "movil" | "tablet" | "escritorio" {
  switch (Device.deviceType) {
    case Device.DeviceType.TABLET:
      return "tablet";
    case Device.DeviceType.DESKTOP:
      return "escritorio";
    default:
      return "movil";
  }
}

// ── Uso real de pantalla (solo Android, requiere permiso especial) ────
// PACKAGE_USAGE_STATS es un permiso "protegido": no hay diálogo estándar
// para pedirlo. El usuario tiene que activarlo a mano en Ajustes, así que
// exponemos dos funciones separadas: una para checar si ya está
// concedido, y otra para mandar al usuario directo a esa pantalla de
// Ajustes (pedirPermisoUsoPantalla, pensada para un botón en el
// Formulario).

export async function tienePermisoUsoPantalla(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  try {
    const { checkForPermission } = await import(
      "@brighthustle/react-native-usage-stats-manager",
    );
    return !!(await checkForPermission());
  } catch {
    // Librería no linkeada (p. ej. build vieja sin este paquete todavía,
    // o corriendo en Expo Go, que no soporta módulos nativos custom).
    return false;
  }
}

export async function pedirPermisoUsoPantalla(): Promise<void> {
  if (Platform.OS !== "android") return;
  try {
    const { showUsageAccessSettings } = await import(
      "@brighthustle/react-native-usage-stats-manager",
    );
    showUsageAccessSettings(PAQUETE_PROPIO);
  } catch (err) {
    console.warn(
      "[SEMK] No se pudo abrir Ajustes de acceso a datos de uso:",
      err,
    );
  }
}

// Suma el tiempo en primer plano de todas las apps de usuario (no
// sistema, no la propia SEMK) durante las últimas 24h, y devuelve la
// app con más tiempo. Si no hay permiso o algo falla, regresa nulls —
// nunca bloquea el flujo del Formulario por esto.
async function obtenerUsoRealPantalla(): Promise<{
  tiempo_pantalla_real_min: number | null;
  app_mas_usada_real: string | null;
}> {
  if (Platform.OS !== "android") {
    return { tiempo_pantalla_real_min: null, app_mas_usada_real: null };
  }

  try {
    const tienePermiso = await tienePermisoUsoPantalla();
    if (!tienePermiso) {
      return { tiempo_pantalla_real_min: null, app_mas_usada_real: null };
    }

    const { queryAndAggregateUsageStats } = await import(
      "@brighthustle/react-native-usage-stats-manager",
    );

    const ahora = Date.now();
    const hace24h = ahora - 24 * 60 * 60 * 1000;
    const stats = await queryAndAggregateUsageStats(hace24h, ahora);

    let totalSegundos = 0;
    let topApp: { nombre: string; segundos: number } | null = null;

    for (const paquete of Object.keys(stats || {})) {
      const app = stats[paquete];
      if (!app || app.isSystem || paquete === PAQUETE_PROPIO) continue;

      const segundos = Number(app.totalTimeInForeground) || 0;
      totalSegundos += segundos;

      if (!topApp || segundos > topApp.segundos) {
        topApp = { nombre: app.appName || paquete, segundos };
      }
    }

    return {
      tiempo_pantalla_real_min: Math.round(totalSegundos / 60),
      app_mas_usada_real: topApp?.nombre || null,
    };
  } catch (err) {
    console.warn("[SEMK] Error leyendo uso real de pantalla:", err);
    return { tiempo_pantalla_real_min: null, app_mas_usada_real: null };
  }
}

export async function obtenerInfoDispositivo(): Promise<InfoDispositivo> {
  const sistema_operativo =
    [Device.osName, Device.osVersion].filter(Boolean).join(" ") || null;

  let tipo_red: string | null = null;
  try {
    const Network = await import("expo-network");
    const estadoRed = await Network.getNetworkStateAsync();
    tipo_red = estadoRed.type ?? null;
  } catch {
    // expo-network no disponible — se queda en null
  }

  const { tiempo_pantalla_real_min, app_mas_usada_real } =
    await obtenerUsoRealPantalla();

  return {
    origen: "app",
    dispositivo: mapearTipoDispositivo(),
    sistema_operativo,
    tipo_red,
    tiempo_pantalla_real_min,
    app_mas_usada_real,
  };
}
