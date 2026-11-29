// Service worker do app instalável (#94, ADR 0026).
//
// Guarda só a casca do app, para ele abrir rápido e não ficar em branco sem
// rede. Nunca guarda resposta da API (/api/) nem da votação ao vivo (/hubs/):
// saldo, votos e desafios vêm sempre do servidor, porque o resultado mora no
// banco e não pode aparecer velho.
//
// - Página (navegação): rede primeiro, para cada deploy chegar na hora; o
//   index guardado só aparece quando a rede falha.
// - /assets/ (JS, CSS e fontes com hash no nome) e /icones/: cache primeiro,
//   porque o nome muda quando o conteúdo muda.

// Trocar o nome apaga o cache antigo na ativação.
const CACHE = 'euduvido-casca-v2'
const LIMITE_ARQUIVOS = 80

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request('/', { cache: 'reload' })))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((nome) => nome !== CACHE).map((nome) => caches.delete(nome))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request
  if (pedido.method !== 'GET') return

  const url = new URL(pedido.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/hubs/')) return

  if (pedido.mode === 'navigate') {
    evento.respondWith(paginaPelaRede(pedido))
    return
  }

  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icones/')) {
    evento.respondWith(arquivoDoCache(pedido))
  }
})

async function paginaPelaRede(pedido) {
  try {
    const resposta = await fetch(pedido)
    // Toda rota do app devolve o mesmo index (SPA); guarda a versão mais nova.
    if (resposta.ok) {
      const copia = resposta.clone()
      caches.open(CACHE).then((cache) => cache.put('/', copia))
    }
    return resposta
  } catch {
    const guardada = await caches.match('/')
    return guardada ?? Response.error()
  }
}

async function arquivoDoCache(pedido) {
  const guardado = await caches.match(pedido)
  if (guardado) return guardado

  const resposta = await fetch(pedido)
  // Na reserva da Cloudflare, arquivo que não existe volta como o index (HTML)
  // com status 200; guardá-lo no lugar de um JS quebraria o app.
  const ehHtml = (resposta.headers.get('content-type') ?? '').includes('text/html')
  if (resposta.ok && !ehHtml) {
    const copia = resposta.clone()
    caches.open(CACHE).then(async (cache) => {
      await cache.put(pedido, copia)
      await aparar(cache)
    })
  }
  return resposta
}

// Cada deploy traz arquivos com hash novo; sem limite, o cache só cresce.
// As chaves saem na ordem em que entraram, então as primeiras são as mais velhas.
async function aparar(cache) {
  const chaves = await cache.keys()
  const sobra = chaves.filter((chave) => !chave.url.endsWith('/')).length - LIMITE_ARQUIVOS
  if (sobra <= 0) return
  const velhas = chaves.filter((chave) => !chave.url.endsWith('/')).slice(0, sobra)
  await Promise.all(velhas.map((chave) => cache.delete(chave)))
}
