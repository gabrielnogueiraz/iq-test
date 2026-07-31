/* Service worker do Levty Treino.
 *
 * Estratégia:
 *  - assets versionados do Next (/_next/static): cache-first, são imutáveis;
 *  - navegações: network-first com fallback para o cache — telas já visitadas
 *    continuam abrindo offline, e /offline cobre o que nunca foi carregado;
 *  - demais GETs de mesma origem: stale-while-revalidate.
 *
 * Nada de API do Supabase é cacheado: dados de sessão e ranking precisam ser
 * sempre frescos, e cachear respostas autenticadas seria um risco.
 */

const VERSAO = "levty-v1";
const CACHE_ESTATICO = `${VERSAO}-estatico`;
const CACHE_PAGINAS = `${VERSAO}-paginas`;

const PRE_CACHE = ["/offline", "/icones/icone.svg", "/icones/icone-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_ESTATICO)
      .then((cache) => cache.addAll(PRE_CACHE).catch(() => undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((chaves) =>
        Promise.all(
          chaves
            .filter((c) => !c.startsWith(VERSAO))
            .map((c) => caches.delete(c)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function ehMesmaOrigem(url) {
  return new URL(url).origin === self.location.origin;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (!ehMesmaOrigem(request.url)) return;

  const url = new URL(request.url);

  // Nunca cachear rotas de autenticação.
  if (url.pathname.startsWith("/auth/")) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (cacheado) =>
          cacheado ||
          fetch(request).then((resposta) => {
            const copia = resposta.clone();
            caches.open(CACHE_ESTATICO).then((c) => c.put(request, copia));
            return resposta;
          }),
      ),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((resposta) => {
          const copia = resposta.clone();
          caches.open(CACHE_PAGINAS).then((c) => c.put(request, copia));
          return resposta;
        })
        .catch(async () => {
          const cacheado = await caches.match(request);
          if (cacheado) return cacheado;
          const offline = await caches.match("/offline");
          return (
            offline ||
            new Response("Você está offline.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cacheado) => {
      const rede = fetch(request)
        .then((resposta) => {
          const copia = resposta.clone();
          caches.open(CACHE_ESTATICO).then((c) => c.put(request, copia));
          return resposta;
        })
        .catch(() => cacheado);
      return cacheado || rede;
    }),
  );
});
