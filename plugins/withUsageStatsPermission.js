// plugins/withUsageStatsPermission.js
//
// @brighthustle/react-native-usage-stats-manager no trae su propio config
// plugin de Expo, así que este archivo agrega manualmente el permiso
// PACKAGE_USAGE_STATS al AndroidManifest.xml durante `expo prebuild`
// (que EAS Build corre automáticamente antes de compilar).
//
// PACKAGE_USAGE_STATS es un permiso "protegido": aunque esté declarado
// en el manifest, Android NO lo concede con un diálogo normal — el
// usuario tiene que activarlo a mano en Ajustes > Acceso especial >
// Acceso a datos de uso. Por eso además se necesita
// showUsageAccessSettings() del lado de JS para mandarlo directo ahí
// (ver src/services/dispositivo.ts).

const { withAndroidManifest } = require("@expo/config-plugins");

const PERMISSION = "android.permission.PACKAGE_USAGE_STATS";

function withUsageStatsPermission(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;

    if (!manifest["uses-permission"]) {
      manifest["uses-permission"] = [];
    }

    const yaExiste = manifest["uses-permission"].some(
      (p) => p.$["android:name"] === PERMISSION,
    );

    if (!yaExiste) {
      manifest["uses-permission"].push({
        $: {
          "android:name": PERMISSION,
          // Es un permiso "protegido" — sin este flag, algunas
          // herramientas de build/lint lo marcan como advertencia.
          "tools:ignore": "ProtectedPermissions",
        },
      });
    }

    // El atributo tools:ignore requiere que el namespace "tools" esté
    // declarado en la etiqueta <manifest>, si no, el XML queda inválido.
    if (!manifest.$["xmlns:tools"]) {
      manifest.$["xmlns:tools"] = "http://schemas.android.com/tools";
    }

    return config;
  });
}

module.exports = withUsageStatsPermission;
