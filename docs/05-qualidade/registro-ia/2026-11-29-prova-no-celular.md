# 2026-11-29 — Celular: a parte de enviar a prova não aparecia

| Campo | Valor |
| --- | --- |
| **Data** | 2026-11-29 |
| **Responsável** | Octávio Augusto Arruda dos Prazeres |
| **Ferramenta** | Claude Code (Opus 5.5) |
| **Artefato afetado** | `shell.module.css`, `login.module.css`, `dialogo.module.css`, `detalhe.module.css`, `DetalheDesafioView.tsx`, tela 26 |

## O que foi pedido

Corrigir o erro crítico achado depois da banca: no celular, o desafiado não
conseguia publicar a prova, porque a parte de prova não aparecia
([#90](https://github.com/SecreTavin/A3-banco-de-dados/issues/90)).

## Prompt utilizado

> Erro critico: foi notado que os usuários de mobile não conseguem publicar suas
> provas, a parte de prova não aparece para eles.

## O que a IA produziu

* **Investigação.** Num celular emulado (375x812), o formulário existia, mas ficava
  no fim da página, a uns 1.150 px do topo.
* **Causa provável 1, navegadores sem `dvh`.** O app usa `height: 100dvh` na moldura
  e `overflow: hidden` no `body`. Navegadores sem `dvh` ignoram a altura:
  * Safari do iOS até 15.3;
  * Chrome do Android antes da versão 108;
  * navegadores embutidos antigos.

  Sem a altura, a área de conteúdo não rola, e a parte de baixo, onde fica a prova,
  some.
* **Causa provável 2, a posição.** Mesmo nos celulares novos, a ação principal do
  desafiado ficava no fim de uma página longa.
* **Correção:**
  * `100vh` como reserva antes de cada `100dvh`, na moldura, no login e nos
    diálogos;
  * no celular, a coluna da prova vem primeiro quando há algo a fazer nela (enviar
    ou votar);
  * para o próprio desafiado, o aviso "ainda não mandou a prova" sai, porque o
    formulário logo abaixo já diz o que fazer.

## O que a IA errou

* **Simulação sem prova conclusiva.** A simulação de um navegador sem `dvh` no
  navegador embutido não reproduz o gesto de rolar com o dedo, só a rolagem por
  script. A primeira causa fica como provável, não comprovada, e a correção cobre
  as duas.
* **Risco do minificador.** O minificador de CSS poderia apagar a declaração
  repetida. A IA conferiu no CSS gerado que as 7 reservas em `vh` sobreviveram.

## Como o time validou

* `tsc` e `npm run build` sem erros. No CSS gerado: `height:100vh;height:100dvh`
  quatro vezes, `min-height` duas vezes e `max-height` uma vez.
* Celular emulado (375x812), num ambiente isolado:
  * o desafiado vê **Enviar a prova** a 525 px do topo, sem rolar (antes, a 1.153 px);
  * o jurado pendente vê a prova e **Você está no júri** logo depois da linha do
    tempo.
* Computador (1440x900): as duas colunas continuam lado a lado, na mesma ordem.
* **Não testado:** um aparelho real com iOS 15.3 ou anterior, ou com Chrome do
  Android anterior à versão 108. Também não rodou o roteiro de tela, porque o Google
  Chrome não está instalado neste computador.

## Decisão final

Entra na PR da #90. O PO confirma num celular real depois do merge.
