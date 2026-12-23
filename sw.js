/**
 * sw.js — Service Worker Offline-First com Isolamento Estrito de Escopo
 * Caderno de Estudo · v4.9.4 (cache v26)
 * Autoria: Emerson Balbueno Teles
 */

const CACHE_SHELL = "caderno-estudo-shell-v26";
const CACHE_DATA = "caderno-estudo-data-v26";
const CADERNO_CACHE_PREFIX = "caderno-estudo-";

const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./assets/css/tokens.css",
  "./assets/css/app.css",
  "./assets/js/integrity-guard.js",
  "./assets/js/storage.js",
  "./assets/js/text-prep.js",
  "./assets/js/study-engine.js",
  "./assets/js/crossword-engine.js",
  "./assets/js/cloze-engine.js",
  "./assets/js/exam-engine.js",
  "./assets/js/pdf-export.js",
  "./assets/js/pdf-module.js",
  "./assets/js/pix-config.js",
  "./assets/js/autor-config.js",
  "./assets/js/a11y-tts.js",
  "./assets/js/workspace.js",
  "./assets/js/app.js",
  "./assets/icons/icon.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/img/ranhuras-metalicas.svg",
  "./assets/img/ranhuras-metalicas-dark.svg",
  "./assets/img/cantoneira-futurista.svg",
  "./assets/img/estante-futurista.svg",
  "./assets/img/tira-facil.svg",
  "./assets/img/tira-media.svg",
  "./assets/img/tira-dificil.svg",
  "./assets/img/tira-branca.svg",
  "./estudos/index.json",
  "./estudos/cruzadas.json",
  "./estudos/lacunas-exemplos.json",
  "./estudos/exemplo-modelo.json",
  "./estudos/baralho-cartas-brancas-biblio-memoria.json",
  "./estudos/baralho-hlrc-u1-antiguidade.json",
  "./estudos/baralho-hlrc-u2-media-imprensa.json",
  "./estudos/baralho-hlrc-u3-modernidade-digital.json",
  "./estudos/apontamentos-hlrc.json",
  "./prompts/PROMPT-MESTRE-CHAT-PDF.md",
  "./prompts/PROMPT-MESTRE-NOTEBOOKLM.md",
  "./prompts/GUIA-CONFERENCIA-VIDE-VERSO.md"
];

async function sanearCachesNoEscopo() {
  const allowed = new Set([CACHE_SHELL, CACHE_DATA]);
  const myScope = self.registration ? self.registration.scope : new URL("./", self.location.href).href;
  const keys = await caches.keys();

  await Promise.all(
    keys.map(async (key) => {
      if (allowed.has(key)) return;

      if (key.startsWith(CADERNO_CACHE_PREFIX)) {
        await caches.delete(key);
        return;
      }

      try {
        const foreignCache = await caches.open(key);
        const reqs = await foreignCache.keys();
        let removed = 0;
        for (const req of reqs) {
          if (req && typeof req.url === "string" && req.url.startsWith(myScope)) {
            await foreignCache.delete(req);
            removed += 1;
          }
        }
        if (removed > 0) {
          const left = await foreignCache.keys();
          if (left.length === 0) {
            await caches.delete(key);
          }
        }
      } catch {
        // Ignora cache inacessível
      }
    })
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_SHELL).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(sanearCachesNoEscopo().then(() => self.clients.claim()));
});

self.addEventListener("message", (event) => {
  if (!event.data) return;
  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (event.data.type === "PURGE_FOREIGN_AGENTS") {
    event.waitUntil(sanearCachesNoEscopo());
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const myScope = self.registration ? self.registration.scope : new URL("./", self.location.href).href;
  if (!url.href.startsWith(myScope)) return;

  if (url.pathname.endsWith("/pix-config.js") || url.pathname.endsWith("/autor-config.js")) {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const clone = response.clone();
            event.waitUntil(caches.open(CACHE_SHELL).then((cache) => cache.put(request, clone)));
          }
          return response;
        })
        .catch(() =>
          caches.open(CACHE_SHELL).then((cache) =>
            cache.match(request).then(
              (cached) => cached || new Response("", { status: 503, statusText: "Offline" })
            )
          )
        )
    );
    return;
  }

  if (url.pathname.includes("/estudos/") && url.pathname.endsWith(".json")) {
    event.respondWith(
      caches.open(CACHE_DATA).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok && response.type === "basic") {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const fresh = await networkPromise;
        if (fresh) return fresh;
        const shellCache = await caches.open(CACHE_SHELL);
        const fromShell = await shellCache.match(request);
        return (
          fromShell ||
          new Response("{}", {
            status: 503,
            statusText: "Offline",
            headers: { "Content-Type": "application/json; charset=utf-8" }
          })
        );
      })
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const c1 = response.clone();
            const c2 = response.clone();
            event.waitUntil(
              caches.open(CACHE_SHELL).then((cache) =>
                Promise.all([cache.put("./index.html", c1), cache.put("./", c2)])
              )
            );
          }
          return response;
        })
        .catch(() =>
          caches.open(CACHE_SHELL).then((cache) =>
            cache.match("./index.html").then(
              (fallback) => fallback || cache.match("./") || new Response("Offline", { status: 503, statusText: "Offline" })
            )
          )
        )
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_SHELL).then((cache) =>
      cache.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response && response.ok && response.type === "basic") {
              const clone = response.clone();
              event.waitUntil(cache.put(request, clone));
            }
            return response;
          })
          .catch(() => new Response("", { status: 503, statusText: "Offline" }));
      })
    )
  );
});
