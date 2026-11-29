# 0026 - App instalável (PWA), fora das lojas

* **Status:** Aceita
* **Data:** 2026-11-29
* **Decisores:** Octávio Augusto Arruda dos Prazeres (Product Owner), com o time
* **Issue:** [#94](https://github.com/SecreTavin/A3-banco-de-dados/issues/94)

## Contexto

Antes de abrir o Eu Duvido! ao público, o PO pediu que a versão web ofereça
**baixar o app** e ficar com ele no celular e no computador. Um dev do time propôs
Expo.

O frontend é React 19 com Vite e CSS Modules: 46 arquivos de tela e componente
(cerca de 3.700 linhas) e 5.100 linhas de CSS. O login é o botão do Google
Identity Services, feito para navegador (ADR 0021).

## Opções avaliadas

| | PWA (o site instalável) | Expo (React Native) |
| --- | --- | --- |
| Código | O mesmo frontend | Telas reescritas: o React Native não usa HTML nem CSS |
| Login com Google | O mesmo botão | Login nativo, Client IDs novos para Android e iPhone e a API aceitando mais de um |
| Android | Botão **Instalar app** | App nativo |
| iPhone | Safari → **Adicionar à Tela de Início** | App nativo, só pela App Store |
| Computador | Chrome, Edge e Safari do Mac instalam | Sem suporte oficial em novembro de 2026 |
| Atualização | A cada deploy | Novo build e revisão da loja |
| Custo | Zero | US$ 25 na Play Store e US$ 99 por ano na App Store |
| Manutenção | Um frontend | Dois frontends |

## Decisão

**O Eu Duvido! vira um PWA, com o mesmo código do site, distribuído fora das
lojas.** É o caminho que mais reaproveita o projeto, e o PO decidiu que por
enquanto o app não vai para a Play Store nem para a App Store.

O que entra ([#94](https://github.com/SecreTavin/A3-banco-de-dados/issues/94)):

* **Manifesto** (`apps/web/public/manifest.webmanifest`): nome, cores, abertura em
  tela cheia (`standalone`) e início em `/desafios`.
* **Ícones** em `apps/web/public/icones/`, gerados da marca "?!" por
  `scripts/web/gerar-icones.mjs`: 192 e 512 px, *maskable* para o Android e o
  ícone do iPhone.
* **Service worker** (`apps/web/public/sw.js`), escrito à mão, sem biblioteca:
  * guarda só a casca do app (o `index.html` e os arquivos de `/assets/`, que têm
    hash no nome);
  * **nunca guarda `/api/` nem `/hubs/`**. O resultado mora no banco, e saldo, voto
    ou desafio velho na tela seria pior que um aviso de "sem internet";
  * a página vem da rede primeiro, para cada deploy chegar no app instalado; o
    `index` guardado só aparece quando a rede falha.
* **Botão Instalar app** no login e na barra do app. Ele some quando o app já está
  instalado ou quando o navegador não instala. No Chrome e no Edge abre a janela de
  instalação do navegador. No Safari, do iPhone e do Mac, mostra o passo a passo,
  porque o Safari não tem instalação automática.
* **nginx**: `index.html`, `sw.js` e o manifesto com `Cache-Control: no-cache`.

Por que o service worker é escrito à mão: são cerca de 90 linhas, e as regras de
cache ficam explícitas na revisão do PR. Uma biblioteca como o `vite-plugin-pwa`
pré-carregaria todos os arquivos do build e exigiria entender a configuração dela
para garantir que a API nunca entra no cache.

## Consequências

* **O app continua dependendo da internet.** Sem rede, a casca abre e avisa que
  não falou com o servidor. Não há modo offline, por decisão: o resultado mora no
  banco.
* **iPhone:** a instalação é manual, pelo Safari. Navegadores embutidos (Instagram,
  WhatsApp) não instalam. O passo a passo diz isso.
* **Firefox no computador** não instala apps web; lá o botão não aparece.
* **Login com Google no app instalado** precisa de teste em aparelho real,
  principalmente no iPhone, onde o app instalado roda separado do Safari.
* **Ícones novos** pedem rodar o script de novo; os PNGs ficam no repositório.

## Se um dia for para as lojas

Não é preciso reescrever. O mesmo PWA pode ser empacotado:

* **Play Store:** Trusted Web Activity (TWA), com o Bubblewrap ou o PWABuilder.
* **Play Store e App Store:** Capacitor, que embrulha o mesmo build do Vite.

Expo só volta à mesa se o app precisar de recursos nativos que a web não dá.

## Fontes

* [Instalação de PWAs (MDN)](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Installable_PWAs)
* [Prompt de instalação (web.dev)](https://web.dev/learn/pwa/installation-prompt)
* [Expo e desktop (App.js Conf 2026)](https://speakerdeck.com/shirakaba/expo-on-desktop)
* [Limitações do PWA no iOS](https://www.magicbell.com/blog/pwa-ios-limitations-safari-support-complete-guide)
