/**
 * Guardião de Integridade & Isolamento de Escopo — Caderno de Estudo (v4.9.3)
 * - Verifica a identidade oficial do aplicativo (`data-app-id="caderno-de-estudo"`).
 * - Elimina automaticamente Service Workers intrusos e caches externos presos no escopo do Caderno,
 *   preservando integralmente outros aplicativos na mesma origem (ex.: /trilha-da-informacao-ufpb/).
 */

export const CADERNO_APP_ID = "caderno-de-estudo";
const CURRENT_CACHES = new Set(["caderno-estudo-shell-v25", "caderno-estudo-data-v25"]);
const CADERNO_CACHE_PREFIX = "caderno-estudo-";

export function iniciarGuardiaoIntegridade() {
  try {
    const root = document.documentElement;
    if (root && root.getAttribute("data-app-id") !== CADERNO_APP_ID) {
      root.setAttribute("data-app-id", CADERNO_APP_ID);
    }

    if (window.location.protocol !== "https:" && window.location.protocol !== "http:") {
      return;
    }

    const myScope = new URL("./", window.location.href).href;
    const expectedSw = new URL("./sw.js", window.location.href).href;

    if ("caches" in window && window.caches && typeof window.caches.keys === "function") {
      window.caches
        .keys()
        .then((keys) => {
          for (const key of keys) {
            if (CURRENT_CACHES.has(key)) continue;
            if (key.startsWith(CADERNO_CACHE_PREFIX)) {
              window.caches.delete(key).catch(() => {});
              continue;
            }
            window.caches
              .open(key)
              .then(async (foreignCache) => {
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
                    await window.caches.delete(key);
                  }
                }
              })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }

    if ("serviceWorker" in navigator && typeof navigator.serviceWorker.getRegistrations === "function") {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          for (const reg of regs) {
            if (!reg || reg.scope !== myScope) continue;
            const worker = reg.active || reg.waiting || reg.installing;
            const scriptUrl = worker && worker.scriptURL ? worker.scriptURL.split("?")[0] : "";
            if (scriptUrl && scriptUrl !== expectedSw) {
              reg.unregister().catch(() => {});
            } else {
              if (reg.waiting) {
                try {
                  reg.waiting.postMessage({ type: "SKIP_WAITING" });
                } catch {
                  // Ignora
                }
              }
              reg.update().catch(() => {});
              if (reg.active) {
                try {
                  reg.active.postMessage({ type: "PURGE_FOREIGN_AGENTS" });
                } catch {
                  // Ignora
                }
              }
            }
          }
        })
        .catch(() => {});
    }
  } catch {
    // Proteção silenciosa para não interromper o estudo
  }
}
