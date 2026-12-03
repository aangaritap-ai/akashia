// Genera el proyecto Android de Akashia (una "Trusted Web Activity": la app
// abre akashia.app a pantalla completa) en Documentos/Akashia-android/proyecto.
//
//   node tienda/android/generar.mjs
//
// El empaquetador (@bubblewrap/cli) está en Documentos/Akashia-android.
//
// Para publicar una versión nueva en Play Store, sube versionCode y vuelve a
// ejecutar este archivo antes de compilar. El resto del contenido se
// actualiza solo con el sitio.
import { createRequire } from "node:module";
import os from "node:os";
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.join(os.homedir(), "Documents", "Akashia-android");
const require = createRequire(path.join(root, "empaquetador", "package.json"));
const { TwaManifest, TwaGenerator, ConsoleLog } = require("@bubblewrap/core");

const VERSION_CODE = 2;
const VERSION_NAME = "1.1.0";

const target = path.join(root, "proyecto");

const manifest = new TwaManifest({
  // Identificador de la app en Play Store: no se puede cambiar después.
  packageId: "app.akashia",
  host: "akashia.app",
  name: "Akashia",
  launcherName: "Akashia",
  display: "standalone",
  orientation: "default",
  startUrl: "/inicio",
  themeColor: "#faf6ef",
  themeColorDark: "#1b3a5c",
  navigationColor: "#faf6ef",
  navigationColorDark: "#1b3a5c",
  navigationDividerColor: "#faf6ef",
  navigationDividerColorDark: "#1b3a5c",
  backgroundColor: "#faf6ef",
  iconUrl: "https://akashia.app/icons/512",
  maskableIconUrl: "https://akashia.app/icons/maskable",
  webManifestUrl: "https://akashia.app/manifest.webmanifest",
  fullScopeUrl: "https://akashia.app/",
  splashScreenFadeOutDuration: 300,
  // Los avisos de la página salen como avisos de la app, con su ícono.
  enableNotifications: true,
  monochromeIconUrl: "https://akashia.app/icons/badge",
  fallbackType: "customtabs",
  signingKey: { path: path.join(root, "llave", "akashia.keystore"), alias: "akashia" },
  appVersion: VERSION_NAME,
  appVersionCode: VERSION_CODE,
  // Android 7 en adelante: lo exige la librería de Google que abre el sitio.
  minSdkVersion: 24,
  shortcuts: [],
  features: {},
  isChromeOSOnly: false,
  generatorApp: "bubblewrap-cli",
});

const problem = manifest.validate?.();
if (problem) throw new Error("Configuración inválida: " + problem);

rmSync(target, { recursive: true, force: true });
await new TwaGenerator().createTwaProject(target, manifest, new ConsoleLog("generar"));
writeFileSync(
  path.join(target, "twa-manifest.json"),
  JSON.stringify(manifest.toJson(), null, 2) + "\n"
);
console.log("Proyecto listo en", target);
