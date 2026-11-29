/**
 * App instalável (#94, ADR 0026). O Chrome e o Edge avisam que dá para instalar
 * com o evento `beforeinstallprompt`, que pode chegar antes de qualquer tela
 * montar: por isso este módulo escuta desde o `main.tsx` e guarda o evento.
 *
 * O Safari (iPhone, iPad e Mac) não tem esse evento: lá a instalação é pelo
 * menu do navegador, e o app mostra o passo a passo.
 */
import { useSyncExternalStore } from 'react'

interface EventoInstalacao extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/**
 * - `instalado`: já abriu como app; não há o que oferecer.
 * - `automatico`: o navegador instala com um clique (Chrome, Edge, Android).
 * - `iphone`: Safari ou outro navegador no iPhone e no iPad.
 * - `mac-safari`: Safari no Mac, que adiciona ao Dock.
 * - `indisponivel`: navegador sem instalação (Firefox no computador) ou ainda
 *   sem o aviso do Chrome.
 */
export type ModoInstalacao = 'instalado' | 'automatico' | 'iphone' | 'mac-safari' | 'indisponivel'

let eventoGuardado: EventoInstalacao | null = null
let instalouAgora = false
const ouvintes = new Set<() => void>()

function avisar() {
  ouvintes.forEach((ouvinte) => ouvinte())
}

function abertoComoApp() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function ehIphoneOuIpad() {
  const agente = navigator.userAgent
  // O iPad se apresenta como Mac; o toque denuncia.
  return /iPhone|iPad|iPod/.test(agente) || (/Macintosh/.test(agente) && navigator.maxTouchPoints > 1)
}

function ehSafariNoMac() {
  const agente = navigator.userAgent
  return /Macintosh/.test(agente) && /Safari\//.test(agente) && !/Chrome|Chromium|Edg\/|Firefox|OPR\//.test(agente)
}

function modoAtual(): ModoInstalacao {
  if (instalouAgora || abertoComoApp()) return 'instalado'
  if (eventoGuardado) return 'automatico'
  if (ehIphoneOuIpad()) return 'iphone'
  if (ehSafariNoMac()) return 'mac-safari'
  return 'indisponivel'
}

/** Chamado uma vez no `main.tsx`: registra o service worker e escuta os eventos. */
export function prepararInstalacao() {
  window.addEventListener('beforeinstallprompt', (evento) => {
    // Sem isto o Chrome mostra a própria barra; o app oferece o botão dele.
    evento.preventDefault()
    eventoGuardado = evento as EventoInstalacao
    avisar()
  })
  window.addEventListener('appinstalled', () => {
    eventoGuardado = null
    instalouAgora = true
    avisar()
  })
  window.matchMedia('(display-mode: standalone)').addEventListener('change', avisar)

  // Só no build: no `vite dev` o cache atrapalharia o recarregamento.
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Sem service worker o site segue funcionando; só não fica instalável.
      })
    })
  }
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

/** Abre a janela de instalação do navegador. Devolve se a pessoa aceitou. */
export async function instalarAgora(): Promise<boolean> {
  const evento = eventoGuardado
  if (!evento) return false
  await evento.prompt()
  const { outcome } = await evento.userChoice
  // O evento só serve uma vez; se a pessoa recusou, o Chrome manda outro depois.
  eventoGuardado = null
  if (outcome === 'accepted') instalouAgora = true
  avisar()
  return outcome === 'accepted'
}

export function useModoInstalacao(): ModoInstalacao {
  return useSyncExternalStore(assinar, modoAtual, () => 'indisponivel')
}
