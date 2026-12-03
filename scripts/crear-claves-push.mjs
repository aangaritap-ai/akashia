// Crea las dos claves que permiten mandar avisos a los celulares y abre el
// archivo para copiarlas en Vercel. Las claves no se muestran en pantalla ni se
// suben a GitHub.
//
//   node scripts/crear-claves-push.mjs
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url);
const webpush = require("web-push");

const folder = path.join(os.homedir(), "Documents", "Akashia-claves");
const file = path.join(folder, "avisos-para-vercel.env");

if (existsSync(file)) {
  console.log("Las claves ya existían: no se crean otras.");
} else {
  const keys = webpush.generateVAPIDKeys();
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    file,
    `VAPID_PUBLIC_KEY=${keys.publicKey}\nVAPID_PRIVATE_KEY=${keys.privateKey}\n`
  );
  console.log("Claves creadas.");
}

console.log(`Archivo: ${file}`);
console.log("Se abre en el Bloc de notas. Selecciona todo, copia y pégalo en Vercel.");
if (process.platform === "win32") {
  spawn("notepad.exe", [file], { detached: true, stdio: "ignore" }).unref();
}
