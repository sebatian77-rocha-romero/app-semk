// ─────────────────────────────────────────────
//  src/constants/api.ts
//  Configuración central de la URL del backend SEMK.
//  Cambia SOLO esta constante cuando decidas entre:
//    - Tu IP local (mismo WiFi que tu celular/emulador, backend corriendo con `npm start`)
//    - La URL pública de Railway una vez que despliegues
//
//  IMPORTANTE (modo local):
//  - "localhost" NO funciona desde un celular físico ni desde el emulador Android
//    (cada uno tiene su propia idea de qué es "localhost").
//  - Usa la IP de tu PC en la red local, ej: "http://192.168.1.105:3000/api"
//  - Windows: ipconfig (busca "IPv4 Address")
//  - Mac/Linux: ifconfig | grep "inet "
//  - Tu celular y tu PC deben estar en la MISMA red WiFi.
// ─────────────────────────────────────────────

// 👇 Cambia esta línea cuando tengas tu IP local o tu URL de Railway
export const API_BASE_URL = "http://TU_IP_LOCAL:3000/api";

// Ejemplo cuando despliegues en Railway:
// export const API_BASE_URL = "https://tu-proyecto.up.railway.app/api";

export const API_ENDPOINTS = {
  generos: `${API_BASE_URL}/sesion/generos`,
  carreras: `${API_BASE_URL}/sesion/carreras`,
  sesionCompleta: `${API_BASE_URL}/sesion/completa`,
  retroalimentacion: `${API_BASE_URL}/sesion/retroalimentacion`,
  health: `${API_BASE_URL}/health`,
};