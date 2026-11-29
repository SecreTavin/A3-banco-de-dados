# 2026-11-29 — App instalável (PWA), fora das lojas

| Campo | Valor |
| --- | --- |
| **Data** | 2026-11-29 |
| **Responsável** | Octávio Augusto Arruda dos Prazeres |
| **Ferramenta** | Claude Code (Opus 5.5) |
| **Artefato afetado** | `apps/web/public/` (manifesto, `sw.js`, ícones), `apps/web/src/shared/pwa/`, `AppShell.tsx`, `shell.module.css`, `Icone.tsx`, `LoginView.tsx`, `main.tsx`, `client.ts`, `index.html`, `nginx.conf`, `scripts/web/gerar-icones.mjs`, ADR 0026 |

## O que foi pedido

Terceira etapa antes de abrir o Eu Duvido! ao público: na versão web, a opção
de baixar o app no celular e no computador
([#94](https://github.com/SecreTavin/A3-banco-de-dados/issues/94)). Antes, o PO
pediu uma análise da proposta de Expo feita por um dev do time.

## Prompt utilizado

> Na próxima etapa, o nosso dev disse que podemos fazer em expo, mas não sei se
> com o projeto atual é possível e se a tecnologia vai valer a pena pro projeto,
> me retorne isso antes de começarmos a realizar.

> vamos fazer a versão app de uma maneira que da pra mais reaproveitar o que ja
> existe do projeto, e a versão de app por enquanto vai ficar fora de lojas.

## O que a IA produziu

* **Análise Expo × PWA.** Com Expo, as telas seriam reescritas, o login do Google
  mudaria e não haveria versão oficial para computador. Recomendação: PWA. A
  comparação está no ADR 0026.
* **Manifesto e ícones.** Os ícones são gerados da marca "?!" por um script que usa
  o Chrome sem interface do Remotion.
* **Service worker escrito à mão.**
  * Guarda só a casca do app.
  * Nunca guarda `/api/` nem `/hubs/`.
  * A página vem da rede primeiro.
  * O cache de arquivos tem limite.
* **Botão Instalar app** no login e na barra do app.
  * No Chrome e no Edge, abre a janela de instalação do navegador.
  * No Safari, do iPhone e do Mac, abre o passo a passo.
  * Some quando o app já está instalado.
* **nginx.** `index.html`, `sw.js` e o manifesto sem cache longo.
* **Mensagem de rede.** "Verifique o console" virou "Verifique sua internet". No app
  instalado, quem lê essa mensagem não tem console.

* **Índice do GitBook.** Depois de mesclar a #93, a IA notou que o `SUMMARY.md`
  parava no ADR 0022 e acrescentou os ADRs 0023, 0024 e 0025, além do 0026.

## O que a IA errou

* **Script de ícones travado.** A primeira versão usava o `--screenshot` do Chrome
  sem interface, que trava neste Mac. A IA trocou pelo protocolo de depuração, o
  mesmo que o Puppeteer usa. Essa versão tinha duas falhas, corrigidas antes do
  commit:
  * ela podia fotografar a página anterior;
  * ela apagava a pasta temporária antes de o Chrome fechar.
* **Ícones pequenos.** Na primeira geração, o "?!" ocupava pouco do ícone. A IA
  aumentou e conferiu as imagens. No *maskable*, os caracteres ficam dentro da zona
  segura de 80%.
* **Nome cortado no celular.** O ícone novo na barra cortou o nome da marca
  ("Eu Duvid…") por 1 px, em 375 px de largura. A correção:
  * menos espaço entre os botões;
  * abaixo de 375 px, e só quando o botão de instalar aparece, o "A+" some. Ele é
    para projetor.
* **Explicação errada para o diálogo.** O passo a passo do iPhone apareceu
  transparente na captura. A IA atribuiu isso ao desfoque da barra, mas a captura
  tinha pego o meio da animação. O diálogo continua no `body`, porque a barra é
  `sticky` com `z-index`, e o comentário no código foi corrigido.
* **HTML guardado como JavaScript.** O primeiro service worker guardava qualquer
  resposta 200 de `/assets/`. Na reserva da Cloudflare, um arquivo que não existe
  volta como o `index.html` com status 200, e o teste no ar achou o HTML guardado
  como `.js`. Num deploy com arquivos removidos, isso quebraria o app instalado. O
  service worker passou a recusar HTML em `/assets/`, e o cache mudou de nome
  (`v2`) para descartar o que já tinha sido guardado.
* **Limite do navegador embutido.** O navegador embutido do app da Anthropic não
  registra service worker. O teste do service worker foi refeito no Chrome sem
  interface.

## Como o time validou

* `tsc` e `npm run build` sem erros. O `dist` traz o manifesto, o `sw.js` e os
  ícones.
* Ambiente isolado (Docker, porta 58080), cabeçalhos conferidos com `curl`:
  * `index.html`, `sw.js` e manifesto com `no-cache`;
  * manifesto como `application/manifest+json`.
* Chrome sem interface, pelo protocolo de depuração:
  * `Page.getInstallabilityErrors` vazio, ou seja, **instalável**;
  * o manifesto, sem erros;
  * o service worker ativo e controlando a página;
  * o cache com `/` e os arquivos de `/assets/`, sem nenhuma chamada a `/api/`;
  * sem rede, o app abre e avisa que não falou com o servidor.
* Navegador embutido, com eventos simulados:
  * o aviso de instalação do Chrome mostra o botão, e o clique abre a janela de
    instalação; depois ele some;
  * com o agente de usuário do iPhone, o ícone abre o passo a passo;
  * o nome da marca não corta em 375 px nem em 360 px;
  * no computador, o ícone fica no rodapé da coluna lateral.
* **Não testado:** a instalação de verdade num Android, num iPhone e no computador,
  e o login com Google dentro do app instalado. Também não rodou o roteiro de tela,
  porque o Google Chrome não está instalado neste computador.

* Publicado na reserva (`euduvido.secretavin.workers.dev`), com backup do banco
  antes. Lá o Chrome também considera o site instalável, e o service worker fica
  ativo.

## Decisão final

Entra na PR da #94, com o ADR 0026. O PO testa a instalação e o login nos
aparelhos reais depois do deploy na reserva.
