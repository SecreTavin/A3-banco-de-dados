#!/usr/bin/env node
// Gera os ícones do app instalável (#94) a partir da marca "?!" do login:
// quadrado índigo, "?" branco e "!" dourado, na fonte Bricolage Grotesque.
//
// Uso (da raiz do repositório):
//   node scripts/web/gerar-icones.mjs
//
// Precisa do Node 22 ou mais novo (WebSocket nativo) e de um Chrome sem
// interface. Por padrão usa o que o Remotion baixa em apps/video (npm ci lá);
// outro binário pode vir em CHROME=/caminho/do/chrome.
// Os PNGs saem em apps/web/public/icones e entram no repositório: o build não
// roda este script.

import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const raiz = resolve(import.meta.dirname, '../..')
const saida = join(raiz, 'apps/web/public/icones')
const fonte = join(
  raiz,
  'apps/web/node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2',
)
const chrome =
  process.env.CHROME ??
  join(
    raiz,
    'apps/video/node_modules/.remotion/chrome-headless-shell/mac-arm64/chrome-headless-shell-mac-arm64/chrome-headless-shell',
  )

for (const [nome, caminho] of [['fonte', fonte], ['Chrome', chrome]]) {
  if (!existsSync(caminho)) {
    console.error(`Não achei o ${nome} em ${caminho}. Rode npm ci em apps/web e apps/video, ou passe CHROME=.`)
    process.exit(1)
  }
}

// lado: tamanho do PNG. arredondado: cantos próprios (ícone "any"); sem
// arredondar, o sistema recorta (maskable no Android, ícone do iPhone).
// escala: tamanho dos caracteres em relação ao lado; o maskable usa menos
// para caber na zona segura de 80%.
const icones = [
  { arquivo: 'icone-192.png', lado: 192, arredondado: true, escala: 0.8 },
  { arquivo: 'icone-512.png', lado: 512, arredondado: true, escala: 0.8 },
  { arquivo: 'icone-maskable-512.png', lado: 512, arredondado: false, escala: 0.64 },
  { arquivo: 'apple-touch-icon.png', lado: 180, arredondado: false, escala: 0.76 },
]

function html({ lado, arredondado, escala }) {
  const tamanhoFonte = Math.round(lado * escala)
  return `<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Bricolage'; src: url('file://${fonte}') format('woff2'); font-weight: 200 800; }
html, body { margin: 0; width: ${lado}px; height: ${lado}px; background: transparent; }
.icone {
  box-sizing: border-box;
  display: flex; align-items: center; justify-content: center;
  width: ${lado}px; height: ${lado}px;
  padding-top: ${Math.round(lado * 0.04)}px;
  border-radius: ${arredondado ? Math.round(lado * 0.22) : 0}px;
  background: #4433cc; color: #ffffff;
  font-family: 'Bricolage'; font-weight: 800; font-size: ${tamanhoFonte}px;
  line-height: 1; letter-spacing: -0.12em;
}
.icone em { font-style: normal; color: #f6c453; letter-spacing: 0; }
</style></head>
<body><div class="icone">?<em>!</em></div></body></html>`
}

// O modo --screenshot do Chrome trava neste Mac; o protocolo de depuração (o
// mesmo que o Puppeteer usa) funciona e deixa esperar a fonte carregar.
function abrirChrome(perfil) {
  const processo = spawn(chrome, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--remote-debugging-port=0',
    `--user-data-dir=${perfil}`,
    'about:blank',
  ])
  return new Promise((resolver, rejeitar) => {
    let log = ''
    processo.stderr.on('data', (pedaco) => {
      log += pedaco
      const achado = log.match(/DevTools listening on (ws:\/\/\S+)/)
      if (achado) resolver({ processo, endereco: achado[1] })
    })
    processo.on('exit', () => rejeitar(new Error(`O Chrome fechou antes de abrir:\n${log}`)))
  })
}

function conectar(endereco) {
  const ws = new WebSocket(endereco)
  let proximo = 0
  const pendentes = new Map()
  ws.onmessage = ({ data }) => {
    const mensagem = JSON.parse(data)
    const pendente = pendentes.get(mensagem.id)
    if (!pendente) return
    pendentes.delete(mensagem.id)
    if (mensagem.error) pendente.rejeitar(new Error(mensagem.error.message))
    else pendente.resolver(mensagem.result)
  }
  const enviar = (method, params = {}, sessionId) =>
    new Promise((resolver, rejeitar) => {
      const id = ++proximo
      pendentes.set(id, { resolver, rejeitar })
      ws.send(JSON.stringify({ id, method, params, sessionId }))
    })
  return new Promise((resolver) => (ws.onopen = () => resolver({ ws, enviar })))
}

mkdirSync(saida, { recursive: true })
const temporario = mkdtempSync(join(tmpdir(), 'icones-'))
const { processo, endereco } = await abrirChrome(join(temporario, 'perfil'))
try {
  const { ws, enviar } = await conectar(endereco)
  const { targetId } = await enviar('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await enviar('Target.attachToTarget', { targetId, flatten: true })
  const pagina = (metodo, parametros) => enviar(metodo, parametros, sessionId)

  await pagina('Page.enable')
  await pagina('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })

  for (const icone of icones) {
    const arquivoHtml = join(temporario, `${icone.arquivo}.html`)
    writeFileSync(arquivoHtml, html(icone))
    await pagina('Emulation.setDeviceMetricsOverride', {
      width: icone.lado,
      height: icone.lado,
      deviceScaleFactor: 1,
      mobile: false,
    })
    const url = `file://${arquivoHtml}`
    await pagina('Page.navigate', { url })
    // Espera a página nova (não a anterior) terminar de carregar, com a fonte.
    const { result } = await pagina('Runtime.evaluate', {
      expression: `new Promise((ok) => {
        const ver = () => location.href === ${JSON.stringify(url)} && document.readyState === 'complete'
          ? document.fonts.ready.then(() => ok(document.fonts.check('800 10px Bricolage')))
          : setTimeout(ver, 50)
        ver()
      })`,
      awaitPromise: true,
    })
    if (!result.value) throw new Error('A fonte Bricolage não carregou.')
    const { data } = await pagina('Page.captureScreenshot', { format: 'png' })
    writeFileSync(join(saida, icone.arquivo), Buffer.from(data, 'base64'))
    console.log(`apps/web/public/icones/${icone.arquivo} (${icone.lado}px)`)
  }
  ws.close()
} finally {
  processo.kill()
  await new Promise((fim) => (processo.exitCode !== null ? fim() : processo.once('exit', fim)))
  rmSync(temporario, { recursive: true, force: true })
}
