// ─────────────────────────────────────────────
//  src/services/comportamiento.ts
//  Equivalente en la app móvil a tracking.js (frontend web).
//  Captura datos de comportamiento_sesion:
//  - cambios_pestana / segundos_fuera / en_que_test_salio
//    (aquí: la app pasa a segundo plano / vuelve a primer plano)
//  - orientacion (vertical|horizontal)
//  - tipo_input (siempre "touch" en móvil — no hay mouse ni teclado físico)
//  - nivel_bateria_pct
//
//  Se inicializa una sola vez (initComportamientoTracking, llamado desde
//  SessionProvider) y vive durante toda la vida de la app, igual que
//  tracking.js vive durante toda la carga de test.html.
//  Las pantallas de test (stroop/sart/nback) llaman a
//  registrarPantallaActiva("stroop" | "sart" | "nback") al montarse, y
//  obtenerComportamiento() al armar su payload final — igual que nback.js.
// ─────────────────────────────────────────────

import { AppState, Dimensions, type AppStateStatus } from "react-native";

export interface Comportamiento {
  cambios_pestana: number;
  segundos_fuera: number;
  en_que_test_salio: string[];
  orientacion: "vertical" | "horizontal";
  tipo_input: "touch";
  nivel_bateria_pct: number | null;
}

const estado: {
  cambios_pestana: number;
  segundos_fuera: number;
  en_que_test_salio: string[];
  nivel_bateria_pct: number | null;
  pantallaActiva: string | null;
  hiddenAt: number | null;
  inicializado: boolean;
} = {
  cambios_pestana: 0,
  segundos_fuera: 0,
  en_que_test_salio: [],
  nivel_bateria_pct: null,
  pantallaActiva: null,
  hiddenAt: null,
  inicializado: false,
};

// ── Pantalla de test activa (la llaman stroop.tsx/sart.tsx/nback.tsx) ──
export function registrarPantallaActiva(nombreTest: string | null) {
  estado.pantallaActiva = nombreTest;
}

// ── App pasa a segundo plano / vuelve a primer plano ──
function alCambiarEstadoApp(next: AppStateStatus) {
  if (next === "background" || next === "inactive") {
    if (estado.hiddenAt === null) {
      estado.hiddenAt = Date.now();
      estado.cambios_pestana++;
      if (estado.pantallaActiva) {
        estado.en_que_test_salio.push(estado.pantallaActiva);
      }
    }
  } else if (next === "active" && estado.hiddenAt !== null) {
    const secs = Math.round((Date.now() - estado.hiddenAt) / 1000);
    estado.segundos_fuera += secs;
    estado.hiddenAt = null;
  }
}

// ── Orientación actual (se recalcula al momento de guardar) ──
function comportamientoOrientacion(): "vertical" | "horizontal" {
  const { width, height } = Dimensions.get("window");
  return height >= width ? "vertical" : "horizontal";
}

// ── Batería: se lee y se suscribe una sola vez (expo-battery es opcional) ──
async function inicializarBateria() {
  try {
    const Battery = await import("expo-battery");

    // Nivel inicial
    const nivelInicial = await Battery.getBatteryLevelAsync();
    // getBatteryLevelAsync regresa -1 en simuladores/web sin soporte
    estado.nivel_bateria_pct =
      nivelInicial >= 0 ? Math.round(nivelInicial * 100) : null;

    // Listener de cambios (no se desuscribe explícitamente porque el
    // tracking vive toda la vida de la app, igual que en tracking.js)
    Battery.addBatteryLevelListener(({ batteryLevel }) => {
      estado.nivel_bateria_pct =
        batteryLevel >= 0 ? Math.round(batteryLevel * 100) : null;
    });
  } catch {
    // Módulo no disponible (p. ej. web) o falla el import dinámico —
    // se queda en null. Este catch sí funciona porque estamos dentro
    // de una función async y usamos await, no una promesa suelta.
    estado.nivel_bateria_pct = null;
  }
}

// ── Inicializar listeners (llamar una sola vez, desde SessionProvider) ──
export function initComportamientoTracking() {
  if (estado.inicializado) return;
  estado.inicializado = true;

  AppState.addEventListener("change", alCambiarEstadoApp);
  void inicializarBateria();
}

// ── Snapshot final para enviar al backend (igual que obtenerComportamiento) ──
export function obtenerComportamiento(): Comportamiento {
  return {
    cambios_pestana: estado.cambios_pestana,
    segundos_fuera: estado.segundos_fuera,
    en_que_test_salio: estado.en_que_test_salio,
    orientacion: comportamientoOrientacion(),
    tipo_input: "touch",
    nivel_bateria_pct: estado.nivel_bateria_pct,
  };
}

// ── Reiniciar contadores entre aplicaciones de la batería de tests ──
export function reiniciarComportamiento() {
  estado.cambios_pestana = 0;
  estado.segundos_fuera = 0;
  estado.en_que_test_salio = [];
  estado.pantallaActiva = null;
  estado.hiddenAt = null;
}
