import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Botao } from '../ui/Botao'
import { Dialogo } from '../ui/Dialogo'
import { Icone } from '../ui/Icone'
import shell from '../ui/shell.module.css'
import { instalarAgora, useModoInstalacao } from './instalacao'
import estilos from './instalar.module.css'

interface Props {
  /** `icone` para a barra do app; `botao` para a tela de login. */
  forma: 'icone' | 'botao'
}

/**
 * "Instalar app" (#94). Some quando o app já está instalado ou quando o
 * navegador não instala (Firefox no computador). No Chrome e no Edge abre a
 * janela do próprio navegador; no Safari mostra o passo a passo.
 */
export function BotaoInstalar({ forma }: Props) {
  const modo = useModoInstalacao()
  const [passoAPasso, setPassoAPasso] = useState(false)

  if (modo === 'instalado' || modo === 'indisponivel') return null

  function aoClicar() {
    if (modo === 'automatico') void instalarAgora()
    else setPassoAPasso(true)
  }

  return (
    <>
      {forma === 'icone' ? (
        <button
          type="button"
          className={shell.instalar}
          onClick={aoClicar}
          title="Instalar o app"
          aria-label="Instalar o app Eu Duvido!"
        >
          <Icone nome="baixar" tamanho={18} />
        </button>
      ) : (
        <Botao type="button" variante="secundaria" bloco onClick={aoClicar}>
          <Icone nome="baixar" tamanho={18} />
          Instalar o app
        </Botao>
      )}

      {/* No body: a barra do topo é sticky com z-index e prenderia o diálogo na camada dela. */}
      {passoAPasso &&
        createPortal(
          <Dialogo titulo="Instalar o Eu Duvido!" aoFechar={() => setPassoAPasso(false)}>
            {modo === 'iphone' ? <PassosIphone /> : <PassosMac />}
            <p className={estilos.nota}>
              O app abre em tela cheia, com ícone próprio, e se atualiza sozinho. Não precisa de loja.
            </p>
            <Botao type="button" variante="fantasma" onClick={() => setPassoAPasso(false)}>
              Entendi
            </Botao>
          </Dialogo>,
          document.body,
        )}
    </>
  )
}

function PassosIphone() {
  return (
    <ol className={estilos.passos}>
      <li>
        Abra este endereço no <strong>Safari</strong>. Dentro do Instagram ou do WhatsApp não dá para
        instalar.
      </li>
      <li>
        Toque em <strong>Compartilhar</strong>
        <IconeCompartilhar />, na barra do Safari.
      </li>
      <li>
        Role a lista e toque em <strong>Adicionar à Tela de Início</strong>.
      </li>
      <li>
        Toque em <strong>Adicionar</strong>. O ícone ?! aparece junto dos seus apps.
      </li>
    </ol>
  )
}

function PassosMac() {
  return (
    <ol className={estilos.passos}>
      <li>
        No Safari, abra o menu <strong>Arquivo</strong>.
      </li>
      <li>
        Clique em <strong>Adicionar ao Dock</strong> e confirme.
      </li>
      <li>O Eu Duvido! passa a abrir em janela própria, pelo Dock ou pelo Launchpad.</li>
    </ol>
  )
}

/** O ícone de compartilhar do iOS (quadrado com seta para cima). */
function IconeCompartilhar() {
  return (
    <svg
      className={estilos.compartilhar}
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label="ícone de compartilhar"
    >
      <path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
    </svg>
  )
}
