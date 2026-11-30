// Criterios del arranque: la pantalla de carga sale antes de cualquier trabajo, y el llavero del Mac no se toca.
// Estáticas sobre el main.mjs parcheado (el humo con la app real está en smoke.test.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import vm from "node:vm";
import { arbolParcheado, leer } from "./ayuda.mjs";

const arbol = await arbolParcheado();
const main = leer(arbol, "electron", "main.mjs");
const i = (texto, desde = 0) => { const n = main.indexOf(texto, desde); assert.ok(n >= 0, `no está: ${texto}`); return n; };
const listo = i("app.whenReady().then(async () => {");
const cuerpo = main.slice(listo, i("}).finally(() => allWindowsClosedQuit.settleStartup());", listo));

test("la ventana con la pantalla de carga se abre lo primero en whenReady, antes de cualquier await", () => {
  const inicio = cuerpo.indexOf("openBotInicio.start()");
  assert.ok(inicio > 0, "openBotInicio.start() está en whenReady");
  assert.equal(cuerpo.split("openBotInicio.start()").length, 2, "una sola llamada");
  const antes = cuerpo.slice(0, inicio);
  assert.doesNotMatch(antes, /\bawait\b/, "ningún await antes de abrir la ventana");
  for (const pesado of ["bootHeadStart", "secureCredentials", "evictStartupCache", "acquireDataDirLease", "ensurePhoneSecretIdentity", "startServerPackaged", "organizationEntry", "cloudEntry", "safeStorage"]) {
    assert.ok(!antes.includes(pesado), `${pesado} no va antes de la ventana`);
  }
  assert.match(antes, /environmentsState = environmentsStore\.read\(\)/, "el registro se lee (síncrono) para que la dirección quede permitida");
});

test("todo lo pesado del arranque va después de la ventana, o ya no está", () => {
  const inicio = cuerpo.indexOf("openBotInicio.start()");
  for (const pesado of ["evictStartupCacheOnce(", "acquireDataDirLease(", "bootHeadStart.take(\"credentials\")", "createDesktopCompanionE2E("]) {
    const n = cuerpo.indexOf(pesado);
    assert.ok(n > inicio, `${pesado} va después de la ventana`);
  }
  assert.doesNotMatch(cuerpo, /bootHeadStart\.start\(\)/, "no se adelanta ninguna lectura de credenciales");
  assert.doesNotMatch(cuerpo, /await evictStartupCacheOnce/, "la caché por versión no frena el arranque");
  for (const fuera of ["ensurePhoneSecretIdentity()", "secureComposioConfig()", "secureWorkspaceConfig()", "companionE2E.start()", "organizationEntry.restore()", "deliverOrganizationEntry()", "cloudEntry.ready()", "teamLinks.ready()", "togetherBackground.start()", "startServerPackaged()"]) {
    assert.ok(!cuerpo.replace(/else if \(false\) \{[\s\S]*?\n  \}\n/, "").includes(fuera), `${fuera} ya no se llama en el arranque`);
  }
  assert.doesNotMatch(cuerpo.replace(/\n  if \(false\) void refreshSharedComputersAllowed[\s\S]*?\n  \}\);/, ""), /refreshSharedComputersAllowed\(\)/);
  assert.match(cuerpo, /if \(false\) \{\n    cloudAccountRestoring = true;/, "la nube sigue apagada en el arranque");
});

test("el llavero no se toca en el arranque: safeStorage de Electron ya no se importa y el modo sin llavero está activo", () => {
  const importElectron = main.split("\n")[0];
  assert.doesNotMatch(importElectron, /\bsafeStorage\b/, "no se importa safeStorage de electron");
  assert.match(main, /if \(process\.platform === "darwin"\) app\.commandLine\.appendSwitch\("use-mock-keychain"\)/, "Chromium no usa el llavero para las cookies");
  assert.ok(i('appendSwitch("use-mock-keychain")') < i("app.whenReady()"), "el modo se pone antes de whenReady");
  assert.match(main, /bootHeadStart = createBootHeadStart\(\{ credentials: \(\) => \(\{\}\)/, "las credenciales del arranque son vacías, sin leer nada");
  assert.doesNotMatch(main, /launchRecord\.span\("keychain"/);
});

test("con safeStorage indisponible o denegado la app abre igual: todo falla al instante, sin esperar ni reintentar", async () => {
  const definicion = /^const safeStorage = (Object\.freeze\(\{[^\n]*\}\));$/m.exec(main);
  assert.ok(definicion, "el sustituto de safeStorage está definido");
  const safeStorage = vm.runInNewContext(definicion[1]);
  const t0 = Date.now();
  assert.equal(await safeStorage.isAsyncEncryptionAvailable(), false);
  await assert.rejects(safeStorage.encryptStringAsync("x"));
  await assert.rejects(safeStorage.decryptStringAsync(Buffer.from("x")));
  assert.equal(safeStorage.getSelectedStorageBackend(), "basic_text");
  assert.ok(Date.now() - t0 < 200, "sin esperas");
  // Los sitios que lo usan lo tratan como «no hay llavero»: guardar falla, y la página de nube/teléfono no se ofrece.
  assert.match(main, /if \(!\(await safeStorage\.isAsyncEncryptionAvailable\(\)\)\) \{\s*throw new Error\("The operating-system credential store is unavailable"\)/);
  assert.match(main, /const cloudEncryption = \{ available: async \(\) => \(await safeStorage\.isAsyncEncryptionAvailable\(\)\)/);
});

test("la app no sondea el servidor por su cuenta: sin lista de lugares, sin ofrecer el ordenador y sin 'casa' en el arranque", () => {
  assert.match(main, /function railChanged\(\) \{\}/, "la lista de lugares no se calcula (pedía /api/auth/session al servidor)");
  assert.doesNotMatch(main, /serverLending\.offer\(win\)/, "no se ofrece este ordenador al abrir la web");
  assert.doesNotMatch(main, /void oneHome\.kick\(\); void homeWindow\.refresh\(\)/);
  assert.doesNotMatch(main, /homeWindow\.navigated\(url\)/);
});

test("lo aprobado sigue: sin actualizador ni analítica y con 'Cambiar servidor…'", () => {
  assert.match(main, /onChangeServer: \(\) => openBotInicio\.change\(\)/);
  assert.match(main, /openBotInicio\.fallo\(validatedURL/);
  assert.match(leer(arbol, "electron", "menu.mjs"), /Cambiar servidor…/);
  assert.ok(path.isAbsolute(arbol));
});
