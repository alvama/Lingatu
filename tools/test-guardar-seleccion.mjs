// Pruebas de «Guardar selección como TXT» (docs/ESPECIFICACIONES.md, 4.31).
// Se cargan extension/background.js en un contexto vm con un Chrome simulado:
// el acceso a storage, downloads, fetch, XMLHttpRequest y WebSocket lanza para
// comprobar que la función nueva no los usa. Datos solo ficticios.
// Aviso: node:vm NO es un sandbox de seguridad. Solo simula el entorno de Chrome
// para el código de extension/; no ejecutes estas pruebas sobre una revisión de
// origen no fiable fuera de un entorno desechable y sin secretos.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";

const BACKGROUND_PATH = new URL("../extension/background.js", import.meta.url);
const MANIFEST_PATH = new URL("../extension/manifest.json", import.meta.url);
const MESSAGES_ES_PATH = new URL("../extension/_locales/es/messages.json", import.meta.url);
const MESSAGES_EN_PATH = new URL("../extension/_locales/en/messages.json", import.meta.url);

const backgroundSource = fs.readFileSync(BACKGROUND_PATH, "utf8");
const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
const messagesEs = JSON.parse(fs.readFileSync(MESSAGES_ES_PATH, "utf8"));
const messagesEn = JSON.parse(fs.readFileSync(MESSAGES_EN_PATH, "utf8"));

// Los objetos creados dentro del contexto vm tienen el prototipo de ese
// contexto; se pasan a objetos normales antes de compararlos con deepEqual.
function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

function createHarness({ messages = messagesEs, allowStorage = false } = {}) {
  const state = {
    createdMenus: [],
    installedListeners: [],
    clickedListeners: [],
    actionListeners: [],
    executeScriptCalls: [],
    downloadCalls: [],
    toastCalls: [],
    badgeText: [],
    badgeColor: [],
    warnings: [],
    errors: [],
    blobs: [],
    objectUrls: [],
    revokedUrls: [],
    anchors: [],
    appended: [],
    timeouts: [],
    openOptionsPageCalls: 0,
    storageGetCalls: 0,
    downloadFn: null,
    behavior: "success",
    cancelClick: false,
  };

  let blobSeq = 0;
  class MockURL extends URL {}
  MockURL.createObjectURL = (blob) => {
    blobSeq += 1;
    const url = `blob:ficticio/${blobSeq}`;
    state.blobs.push(blob);
    state.objectUrls.push(url);
    return url;
  };
  MockURL.revokeObjectURL = (url) => {
    state.revokedUrls.push(url);
  };

  const document = {
    documentElement: {
      appendChild(node) {
        state.appended.push(node);
      },
    },
    createElement(tag) {
      assert.equal(tag, "a");
      const anchor = {
        tagName: "A",
        href: "",
        download: "",
        style: {},
        clicks: 0,
        removed: false,
        listeners: [],
        addEventListener(type, fn) {
          assert.equal(type, "click");
          this.listeners.push(fn);
        },
        click() {
          this.clicks += 1;
          // Despacho simulado: la página puede cancelar el clic o tragárselo
          // antes de que llegue al <a> (stopPropagation en captura).
          if (state.behavior === "swallowclick") return;
          const event = { defaultPrevented: state.cancelClick };
          for (const fn of this.listeners) fn(event);
        },
        remove() {
          this.removed = true;
        },
      };
      state.anchors.push(anchor);
      return anchor;
    },
  };

  const chrome = {
    i18n: {
      getMessage(key, substitutions) {
        const entry = messages[key];
        if (!entry) return "";
        let text = entry.message || "";
        if (Array.isArray(substitutions)) {
          substitutions.forEach((value, index) => {
            text = text.replace(new RegExp(`\\$${index + 1}`, "g"), String(value));
          });
        }
        return text;
      },
    },
    runtime: {
      onInstalled: {
        addListener(fn) {
          state.installedListeners.push(fn);
        },
      },
      openOptionsPage() {
        state.openOptionsPageCalls += 1;
      },
    },
    action: {
      onClicked: {
        addListener(fn) {
          state.actionListeners.push(fn);
        },
      },
      setBadgeText(details) {
        state.badgeText.push(details);
      },
      setBadgeBackgroundColor(details) {
        state.badgeColor.push(details);
      },
    },
    contextMenus: {
      onClicked: {
        addListener(fn) {
          state.clickedListeners.push(fn);
        },
      },
      removeAll(callback) {
        if (callback) callback();
      },
      create(item) {
        state.createdMenus.push(item);
      },
    },
    scripting: {
      async executeScript(config) {
        state.executeScriptCalls.push(config);
        if (state.behavior === "throwall") {
          throw new Error("pestaña no inyectable");
        }
        if (config.func === state.downloadFn) {
          state.downloadCalls.push(config);
          if (state.behavior === "throw") {
            throw new Error("página no inyectable");
          }
          if (state.behavior === "okfalse") {
            return [{ result: { ok: false, reason: "descarga-rechazada" } }];
          }
          return [{ result: config.func(...config.args) }];
        }
        // showPageToast y demás scripts inyectados: se registran sin ejecutarlos.
        state.toastCalls.push(config);
        return [{ result: undefined }];
      },
    },
    tabs: {
      query: async () => [],
      create: async () => ({ id: 1 }),
      update: async () => {},
      get: async () => ({ windowId: 1 }),
      onUpdated: { addListener() {}, removeListener() {} },
    },
    windows: { update: async () => {} },
  };

  if (allowStorage) {
    chrome.storage = {
      local: {
        async get() {
          state.storageGetCalls += 1;
          return {};
        },
      },
    };
  } else {
    Object.defineProperty(chrome, "storage", {
      get() {
        throw new Error("chrome.storage no debe usarse en esta función");
      },
    });
  }
  Object.defineProperty(chrome, "downloads", {
    get() {
      throw new Error("chrome.downloads no debe usarse");
    },
  });

  const sandbox = {
    chrome,
    console: {
      warn(...args) {
        state.warnings.push(args);
      },
      error(...args) {
        state.errors.push(args);
      },
      log() {},
    },
    document,
    URL: MockURL,
    Blob: globalThis.Blob,
    setTimeout(fn, ms) {
      state.timeouts.push({ fn, ms });
      return state.timeouts.length;
    },
    clearTimeout() {},
  };
  for (const prohibited of ["fetch", "XMLHttpRequest", "WebSocket"]) {
    Object.defineProperty(sandbox, prohibited, {
      get() {
        throw new Error(`${prohibited} no debe usarse`);
      },
    });
  }

  const context = vm.createContext(sandbox);
  vm.runInContext(backgroundSource, context, { filename: "extension/background.js" });
  state.downloadFn = context.triggerTextDownload;

  return {
    state,
    context,
    async clickMenuItem(info, tab = { id: 7, title: "Página ficticia", url: "https://ejemplo.test/nota" }) {
      const listener = state.clickedListeners[0];
      assert.ok(listener, "onClicked debe estar registrado");
      await listener(info, tab);
    },
    triggerInstalled() {
      const listener = state.installedListeners[0];
      assert.ok(listener, "onInstalled debe estar registrado");
      listener();
    },
  };
}

async function downloadViaMenu(h, text, { title = "Título ficticio", url = "https://ejemplo.test/nota", tabId = 7 } = {}) {
  await h.clickMenuItem(
    { menuItemId: "lingatu-guardar-seleccion-txt", selectionText: text },
    { id: tabId, title, url }
  );
}

async function assertExactBlob(h, text) {
  const s = h.state;
  assert.equal(s.downloadCalls.length, 1);
  assert.equal(s.toastCalls.length, 0);
  assert.equal(s.blobs.length, 1);
  const blob = s.blobs[0];
  assert.equal(blob.type, "text/plain;charset=utf-8");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const expected = new TextEncoder().encode(text);
  assert.equal(bytes.length, expected.length);
  assert.equal(Buffer.compare(Buffer.from(bytes), Buffer.from(expected)), 0);
  // Sin BOM: los primeros bytes no son EF BB BF.
  assert.equal(bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf, false);
}

function assertTxtFailure(h, expectedTabId) {
  const s = h.state;
  assert.equal(s.downloadCalls.length, 1);
  assert.equal(s.badgeText.at(-1).text, "!");
  assert.equal(s.badgeColor.at(-1).color, "#c0392b");
  assert.equal(s.warnings.length, 1);
  assert.equal(s.errors.length, 0);
  assert.equal(s.toastCalls.length, 1);
  const toast = s.toastCalls[0];
  assert.equal(toast.target.tabId, expectedTabId);
  assert.deepEqual(plain(toast.args), [
    messagesEs.toastTxtFailed.message,
    messagesEs.toastTxtFailedDetail.message,
    true,
  ]);
}

test("nombre: caracteres inválidos, controles e invisibles pasan a espacio", () => {
  const build = createHarness().context.buildTxtFileName;
  assert.equal(
    build('a<b>c:d"e/f\\g|h?i*j', "https://ejemplo.test/x", "seleccion"),
    "a b c d e f g h i j.txt"
  );
  assert.equal(
    build("a\u0000b\u0009c\u0085d\u009Fe", "https://ejemplo.test/x", "seleccion"),
    "a b c d e.txt"
  );
  assert.equal(
    build("a\u2028b\u2029c\u200Ed\u200Fe\u202Af\u2066g\u200Bh\u200Ci\u200Dj\uFEFFk", "https://ejemplo.test/x", "seleccion"),
    "a b c d e f g h i j k.txt"
  );
});

test("nombre: máximo 100 puntos de código sin partir un emoji", () => {
  const build = createHarness().context.buildTxtFileName;
  const name = build("a".repeat(99) + "😀" + "zzz", "", "seleccion");
  assert.equal(name, "a".repeat(99) + "😀.txt");
  assert.equal(Array.from(name.slice(0, -4)).length, 100);
  assert.equal(name.includes("\uFFFD"), false);
  // Emoji justo en el punto 100 (ocupa dos unidades UTF-16): no se parte.
  assert.equal(build("b".repeat(99) + "😀", "", "seleccion"), "b".repeat(99) + "😀.txt");
  assert.equal(build("c".repeat(100) + "😀", "", "seleccion"), "c".repeat(100) + ".txt");
});

test("nombre: recorta espacios y puntos tras truncar y en los bordes", () => {
  const build = createHarness().context.buildTxtFileName;
  assert.equal(build("x".repeat(99) + ".zzz", "", "seleccion"), "x".repeat(99) + ".txt");
  assert.equal(build("  ...Título...  ", "", "seleccion"), "Título.txt");
  assert.equal(build(".oculto.", "", "seleccion"), "oculto.txt");
});

test("nombre: vacío o solo símbolos inválidos usa el host http(s) o el fallback", () => {
  const build = createHarness().context.buildTxtFileName;
  assert.equal(build("   ...   ", "https://www.ejemplo.test/ruta?x=1", "seleccion"), "ejemplo.test.txt");
  assert.equal(build("///:::*", "http://sub.ejemplo.test:8080/a", "seleccion"), "sub.ejemplo.test.txt");
  assert.equal(build("", "ftp://www.ejemplo.test/a", "seleccion"), "seleccion.txt");
  assert.equal(build("", "file:///tmp/pagina.html", "seleccion"), "seleccion.txt");
  assert.equal(build("", "no-es-url", "seleccion"), "seleccion.txt");
  assert.equal(build("", "", "selection"), "selection.txt");
});

test("nombre: evita nombres reservados de Windows sin distinguir mayúsculas", () => {
  const build = createHarness().context.buildTxtFileName;
  for (const reserved of ["CON", "prn", "Aux", "nul", "COM1", "com9", "LPT1", "lpt9"]) {
    assert.equal(build(reserved, "", "seleccion"), `${reserved}_.txt`);
  }
  assert.equal(build("CON.notas", "", "seleccion"), "CON_.notas.txt");
  assert.equal(build("con.tar.gz", "", "seleccion"), "con_.tar.gz.txt");
  assert.equal(build("COM0", "", "seleccion"), "COM0.txt");
  assert.equal(build("CONsole", "", "seleccion"), "CONsole.txt");
});

test("nombre: reservados con superíndices de Windows y sin pasar de 100 puntos", () => {
  const build = createHarness().context.buildTxtFileName;
  assert.equal(build("COM\u00B9.informe", "", "seleccion"), "COM\u00B9_.informe.txt");
  assert.equal(build("lpt\u00B2", "", "seleccion"), "lpt\u00B2_.txt");
  assert.equal(build("COM\u00B3", "", "seleccion"), "COM\u00B3_.txt");
  // Reservado con sufijo justo en el límite: el "_" no puede hacer pasar de 100.
  const longName = build("CON." + "a".repeat(96), "", "seleccion");
  assert.equal(Array.from(longName.slice(0, -4)).length <= 100, true);
  assert.equal(longName.startsWith("CON_."), true);
  assert.equal(longName.endsWith(".txt"), true);
});

test("nombre: los caracteres de formato (Cf) como U+2060 y el guion blando pasan a espacio", () => {
  const build = createHarness().context.buildTxtFileName;
  assert.equal(build("a\u2060b\u00ADc\u061Cd", "", "seleccion"), "a b c d.txt");
  assert.equal(build("\u2060\u2060", "https://www.ejemplo.test/x", "seleccion"), "ejemplo.test.txt");
});

test("isBlankSelection distingue vacío/espacios de texto real", () => {
  const isBlank = createHarness().context.isBlankSelection;
  assert.equal(isBlank(""), true);
  assert.equal(isBlank("   \n\t\r\n "), true);
  assert.equal(isBlank(null), true);
  assert.equal(isBlank(undefined), true);
  assert.equal(isBlank(" a "), false);
  assert.equal(isBlank("."), false);
});

const contentCases = [
  { name: "una línea", text: "Solo una línea ficticia." },
  { name: "varios párrafos con \\n\\n", text: "Primer párrafo ficticio.\n\nSegundo párrafo\ncon salto simple." },
  { name: "CRLF sin normalizar", text: "Línea uno\r\nLínea dos\r\n\r\nLínea cuatro" },
  { name: "acentos y eñes", text: "Año, canción, pingüino, eñe Ñ y áéíóú." },
  { name: "japonés", text: "日本語のテキスト（架空）" },
  { name: "emoji con selector y familia ZWJ", text: "Corazón ❤️ y familia 👨‍👩‍👧‍👦 intactos." },
  { name: "caracteres especiales", text: '<script>&"\'</script>' },
  { name: "espacios y saltos en los bordes (sin trim)", text: "  \n\t Texto con bordes ficticios \n\n  " },
];

for (const contentCase of contentCases) {
  test(`contenido exacto UTF-8 sin BOM: ${contentCase.name}`, async () => {
    const h = createHarness();
    await downloadViaMenu(h, contentCase.text);
    await assertExactBlob(h, contentCase.text);
    const s = h.state;
    assert.equal(s.anchors.length, 1);
    assert.equal(s.anchors[0].download, "Título ficticio.txt");
    assert.equal(s.anchors[0].href, s.objectUrls[0]);
    assert.equal(s.anchors[0].clicks, 1);
    assert.equal(s.anchors[0].removed, true);
    assert.deepEqual(s.appended, [s.anchors[0]]);
    assert.equal(s.timeouts.length, 1);
    assert.equal(s.timeouts[0].ms, 60000);
    assert.deepEqual(s.revokedUrls, []);
    s.timeouts[0].fn();
    assert.deepEqual(s.revokedUrls, [s.objectUrls[0]]);
  });
}

test("contenido exacto UTF-8 sin BOM: texto de más de 2 MB", async () => {
  const unit = 'Ficticio ñ 日本語 😀 <>&"\'\r\n';
  const text = unit.repeat(Math.ceil((2 * 1024 * 1024) / unit.length) + 10);
  assert.ok(text.length > 2 * 1024 * 1024);
  const h = createHarness();
  await downloadViaMenu(h, text);
  await assertExactBlob(h, text);
  assert.equal(h.state.anchors[0].download, "Título ficticio.txt");
  assert.equal(h.state.anchors[0].clicks, 1);
});

test("triggerTextDownload devuelve ok:false capturando excepciones", () => {
  const h = createHarness();
  const okResult = h.context.triggerTextDownload("texto ficticio", "ficticio.txt");
  assert.deepEqual(plain(okResult), { ok: true });
  h.context.URL.createObjectURL = () => {
    throw new Error("fallo simulado");
  };
  const failed = h.context.triggerTextDownload("texto ficticio", "ficticio.txt");
  assert.equal(failed.ok, false);
  assert.match(failed.reason, /fallo simulado/);
});

test("triggerTextDownload es autocontenida al serializarla", () => {
  const { context } = createHarness();
  let clicks = 0;
  let blobSeen = null;
  let anchorSeen = null;
  class IsoURL {}
  IsoURL.createObjectURL = (blob) => {
    blobSeen = blob;
    return "blob:aislado/1";
  };
  IsoURL.revokeObjectURL = () => {};
  const isoDocument = {
    documentElement: { appendChild() {} },
    createElement() {
      const listeners = [];
      anchorSeen = {
        style: {},
        addEventListener(type, fn) {
          listeners.push(fn);
        },
        click() {
          clicks += 1;
          for (const fn of listeners) fn({ defaultPrevented: false });
        },
        remove() {},
      };
      return anchorSeen;
    },
  };
  const timers = [];
  const iso = vm.createContext({
    document: isoDocument,
    URL: IsoURL,
    Blob: globalThis.Blob,
    setTimeout(fn, ms) {
      timers.push(ms);
      return 1;
    },
  });
  const fn = vm.runInContext(`(${context.triggerTextDownload.toString()})`, iso);
  const result = fn("texto ficticio", "ficticio.txt");
  assert.deepEqual(plain(result), { ok: true });
  assert.equal(clicks, 1);
  assert.equal(anchorSeen.download, "ficticio.txt");
  assert.equal(blobSeen.type, "text/plain;charset=utf-8");
  assert.equal(timers[0], 60000);
});

test("selección vacía y solo espacios: no descarga y muestra toast de error", async () => {
  for (const selection of ["", "   \n\t\r\n  "]) {
    const h = createHarness();
    await downloadViaMenu(h, selection, { tabId: 11 });
    const s = h.state;
    assert.equal(s.downloadCalls.length, 0);
    assert.equal(s.executeScriptCalls.length, 1);
    assert.equal(s.toastCalls.length, 1);
    const toast = s.toastCalls[0];
    assert.equal(toast.target.tabId, 11);
    assert.deepEqual(plain(toast.args), [messagesEs.toastTxtEmpty.message, "", true]);
  }
});

test("onInstalled crea los tres menús con sus ids y contextos originales", () => {
  const h = createHarness();
  h.triggerInstalled();
  const menus = h.state.createdMenus;
  assert.equal(menus.length, 3);
  const byId = new Map(menus.map((menu) => [menu.id, plain(menu)]));
  assert.deepEqual(byId.get("lingatu-guardar-pagina"), {
    id: "lingatu-guardar-pagina",
    title: "Guardar en Lingatu",
    contexts: ["page"],
  });
  assert.deepEqual(byId.get("lingatu-anadir-seleccion-nota"), {
    id: "lingatu-anadir-seleccion-nota",
    title: "Añadir selección como nota en Lingatu",
    contexts: ["selection"],
  });
  assert.deepEqual(byId.get("lingatu-guardar-seleccion-txt"), {
    id: "lingatu-guardar-seleccion-txt",
    title: "Guardar selección como TXT",
    contexts: ["selection"],
  });
});

test("onInstalled usa el título en inglés con el locale en", () => {
  const h = createHarness({ messages: messagesEn });
  h.triggerInstalled();
  const menu = h.state.createdMenus.find((item) => item.id === "lingatu-guardar-seleccion-txt");
  assert.equal(menu.title, "Save selection as TXT");
  assert.deepEqual(plain(menu.contexts), ["selection"]);
});

test("onClicked con el id nuevo inyecta una vez, sin world MAIN y en la pestaña", async () => {
  const h = createHarness();
  const selection = "Texto ficticio seleccionado\ncon dos líneas.";
  await h.clickMenuItem(
    { menuItemId: "lingatu-guardar-seleccion-txt", selectionText: selection },
    { id: 42, title: "Nota ficticia", url: "https://www.ejemplo.test/nota" }
  );
  const s = h.state;
  assert.equal(s.downloadCalls.length, 1);
  assert.equal(s.toastCalls.length, 0);
  assert.equal(s.executeScriptCalls.length, 1);
  const config = s.downloadCalls[0];
  assert.equal(config.func, s.downloadFn);
  assert.deepEqual(plain(config.target), { tabId: 42 });
  assert.equal("world" in config, false);
  assert.equal(config.world, undefined);
  assert.deepEqual(plain(config.args), [selection, "Nota ficticia.txt"]);
  assert.equal(s.badgeText.length, 0);
  assert.equal(s.errors.length, 0);
});

test("los ids antiguos siguen despachando a su flujo", async () => {
  const h = createHarness({ allowStorage: true });
  await h.clickMenuItem(
    { menuItemId: "lingatu-guardar-pagina" },
    { id: 9, title: "Ficticia", url: "https://ejemplo.test" }
  );
  assert.equal(h.state.storageGetCalls, 1);
  assert.equal(h.state.openOptionsPageCalls, 1);
  assert.equal(h.state.downloadCalls.length, 0);

  await h.clickMenuItem(
    { menuItemId: "lingatu-anadir-seleccion-nota", selectionText: "Nota ficticia" },
    { id: 9, title: "Ficticia", url: "https://ejemplo.test" }
  );
  assert.equal(h.state.storageGetCalls, 2);
  assert.equal(h.state.openOptionsPageCalls, 2);
  assert.equal(h.state.downloadCalls.length, 0);
});

test("fallo de executeScript al lanzar: badge rojo y toast de error", async () => {
  const h = createHarness();
  h.state.behavior = "throw";
  await downloadViaMenu(h, "Texto ficticio", { tabId: 5 });
  assertTxtFailure(h, 5);
});

test("executeScript con ok:false: badge rojo y toast de error", async () => {
  const h = createHarness();
  h.state.behavior = "okfalse";
  await downloadViaMenu(h, "Texto ficticio", { tabId: 5 });
  assertTxtFailure(h, 5);
});

test("la selección se descarga en el marco donde se hizo, no en el principal", async () => {
  const h = createHarness();
  await h.clickMenuItem(
    { menuItemId: "lingatu-guardar-seleccion-txt", selectionText: "Texto ficticio de un iframe", frameId: 3 },
    { id: 42, title: "Nota ficticia", url: "https://ejemplo.test/nota" }
  );
  const s = h.state;
  assert.equal(s.downloadCalls.length, 1);
  assert.deepEqual(plain(s.downloadCalls[0].target), { tabId: 42, frameIds: [3] });
  assert.equal(s.toastCalls.length, 0);

  // Marco principal explícito (frameId 0).
  const h0 = createHarness();
  await h0.clickMenuItem(
    { menuItemId: "lingatu-guardar-seleccion-txt", selectionText: "Texto ficticio", frameId: 0 },
    { id: 42, title: "Nota ficticia", url: "https://ejemplo.test/nota" }
  );
  assert.deepEqual(plain(h0.state.downloadCalls[0].target), { tabId: 42, frameIds: [0] });
});

test("si el marco de la selección no admite la inyección, no se reintenta en el principal", async () => {
  const h = createHarness();
  h.state.behavior = "throw";
  await h.clickMenuItem(
    { menuItemId: "lingatu-guardar-seleccion-txt", selectionText: "Texto ficticio de un iframe", frameId: 3 },
    { id: 5, title: "Nota ficticia", url: "https://ejemplo.test/nota" }
  );
  const s = h.state;
  // Una sola inyección con el texto (la del marco 3) y un aviso sin texto de la selección.
  assert.equal(s.downloadCalls.length, 1);
  assert.deepEqual(plain(s.downloadCalls[0].target), { tabId: 5, frameIds: [3] });
  assert.equal(s.toastCalls.length, 1);
  assert.equal(JSON.stringify(plain(s.toastCalls[0].args)).includes("iframe"), false);
  assert.equal(s.badgeText.at(-1).text, "!");
});

test("si la página cancela el clic o se lo traga, la descarga se da por fallida y se revoca la URL", async () => {
  for (const mode of ["cancel", "swallow"]) {
    const h = createHarness();
    if (mode === "cancel") h.state.cancelClick = true;
    else h.state.behavior = "swallowclick";
    await downloadViaMenu(h, "Texto ficticio", { tabId: 5 });
    const s = h.state;
    assert.equal(s.downloadCalls.length, 1, mode);
    assert.equal(s.badgeText.at(-1).text, "!", mode);
    assert.equal(s.toastCalls.length, 1, mode);
    assert.deepEqual(s.revokedUrls, [s.objectUrls[0]], mode);
    assert.equal(s.anchors[0].removed, true, mode);
    // El único temporizador es el del badge; no se programa la revocación a 60 s.
    assert.equal(s.timeouts.some((t) => t.ms === 60000), false, mode);
  }
});

test("si falla tras crear la URL del Blob, se revoca y se retira el enlace", () => {
  const h = createHarness();
  const originalCreate = h.context.document.createElement;
  h.context.document.createElement = (tag) => {
    const anchor = originalCreate(tag);
    anchor.click = () => {
      throw new Error("clic fallido");
    };
    return anchor;
  };
  const result = h.context.triggerTextDownload("texto ficticio", "ficticio.txt");
  assert.equal(result.ok, false);
  assert.match(result.reason, /clic fallido/);
  assert.deepEqual(h.state.revokedUrls, [h.state.objectUrls[0]]);
  assert.equal(h.state.anchors[0].removed, true);
});

test("página donde ni la descarga ni el aviso se pueden inyectar: queda el badge rojo", async () => {
  const h = createHarness();
  h.state.behavior = "throwall";
  await downloadViaMenu(h, "Texto ficticio", { tabId: 5 });
  const s = h.state;
  // Intento de descarga + intento de aviso, ambos rechazados sin excepción hacia fuera.
  assert.equal(s.executeScriptCalls.length, 2);
  assert.equal(s.badgeText.at(-1).text, "!");
  assert.equal(s.badgeColor.at(-1).color, "#c0392b");
  assert.equal(s.warnings.length, 2);
  assert.equal(s.errors.length, 0);
});

test("manifest: permisos exactos, host_permissions y sin downloads", () => {
  assert.deepEqual(manifest.permissions, ["activeTab", "contextMenus", "scripting", "storage"]);
  assert.deepEqual(manifest.host_permissions, ["file:///*"]);
  assert.equal(manifest.permissions.includes("downloads"), false);
  assert.equal(JSON.stringify(manifest).includes('"downloads"'), false);
});

test("background.js no introduce referencias prohibidas", () => {
  assert.equal(/\bchrome\.downloads\b/.test(backgroundSource), false);
  assert.equal(/\bfetch\s*\(/.test(backgroundSource), false);
  assert.equal(/\bXMLHttpRequest\b/.test(backgroundSource), false);
  assert.equal(/\bWebSocket\b/.test(backgroundSource), false);
  const worldMain = backgroundSource.match(/world:\s*"MAIN"/g) || [];
  assert.equal(worldMain.length, 2, "solo los dos usos existentes del puente");
});

test("i18n: mismas claves en es y en y textos exactos", () => {
  assert.deepEqual(Object.keys(messagesEs).sort(), Object.keys(messagesEn).sort());
  for (const key of [
    "menuSaveSelectionTxt",
    "toastTxtEmpty",
    "toastTxtFailed",
    "toastTxtFailedDetail",
    "downloadFallbackName",
  ]) {
    assert.equal(typeof messagesEs[key].message, "string");
    assert.equal(typeof messagesEn[key].message, "string");
    assert.ok(messagesEs[key].message.length > 0);
    assert.ok(messagesEn[key].message.length > 0);
  }
  assert.equal(messagesEs.menuSaveSelectionTxt.message, "Guardar selección como TXT");
  assert.equal(messagesEn.menuSaveSelectionTxt.message, "Save selection as TXT");
  assert.equal(messagesEs.toastTxtEmpty.message, "No hay texto seleccionado");
  assert.equal(messagesEn.toastTxtEmpty.message, "There is no text selected");
  assert.equal(messagesEs.toastTxtFailed.message, "No se pudo guardar el archivo");
  assert.equal(messagesEn.toastTxtFailed.message, "The file could not be saved");
  assert.equal(
    messagesEs.toastTxtFailedDetail.message,
    "Esta página no permite descargar desde ella. Copia el texto a mano."
  );
  assert.equal(
    messagesEn.toastTxtFailedDetail.message,
    "This page does not allow downloading from it. Copy the text manually."
  );
  assert.equal(messagesEs.downloadFallbackName.message, "seleccion");
  assert.equal(messagesEn.downloadFallbackName.message, "selection");
});
