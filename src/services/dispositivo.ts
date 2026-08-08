import * as Device from "expo-device";

export interface InfoDispositivo {
  origen: "app";
  dispositivo: "movil" | "tablet" | "escritorio";
  sistema_operativo: string | null;
  tipo_red: string | null;
}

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

  return {
    origen: "app",
    dispositivo: mapearTipoDispositivo(),
    sistema_operativo,
    tipo_red,
  };
}
