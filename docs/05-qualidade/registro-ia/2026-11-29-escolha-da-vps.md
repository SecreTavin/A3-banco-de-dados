# 2026-11-29 — Escolha da VPS para o Eu Duvido! público

| Campo | Valor |
| --- | --- |
| **Data** | 2026-11-29 |
| **Responsável** | Octávio Augusto Arruda dos Prazeres |
| **Ferramenta** | Claude Code (Opus 5.5), com busca na web |
| **Artefato afetado** | ADR 0025 (novo) e o índice dos ADRs |

## O que foi pedido

Encontrar uma VPS custo-benefício para hospedar o Eu Duvido! aberto ao público
([#92](https://github.com/SecreTavin/A3-banco-de-dados/issues/92)).

## Prompt utilizado

> Precisamos encontrar uma VPS capaz de armazenar o projeto e que seja custo
> beneficio

> pode seguir para a segunda etapa, a VPS

## O que a IA produziu

* **Medição do consumo real**, com o sistema rodando: ~370 MB de RAM em repouso,
  banco com 9 MB e fotos com 1 MB. O pico é compilar a API (.NET), que pede cerca de
  2 GB.
* **Comparação de seis opções** em custo, recursos e datacenter: Hostinger, Magalu
  Cloud, Vultr, AWS Lightsail, Hetzner e o plano gratuito da Oracle.
* **Recomendação:** Hostinger KVM 2 em São Paulo (8 GB, cerca de R$ 43 por mês na
  promoção e R$ 78 na renovação). A alternativa sem fidelidade é a Magalu Cloud
  (R$ 103 por mês).
* **Passos da migração** e as pendências antes de abrir ao público: LGPD e a cota da
  IA.

## O que a IA errou

* **Fontes que divergem.** As buscas trouxeram preços diferentes para o mesmo plano.
  Para a Magalu Cloud, uma página antiga dizia R$ 413 por mês e a documentação
  oficial atual diz R$ 103. A Vultr pode ou não cobrar 1,5 vez mais em São Paulo.
  O ADR usa a fonte mais recente ou oficial e manda confirmar o valor no checkout.
* **Câmbio sem cotação do dia.** A busca não trouxe a cotação de 29/11. O ADR usa
  valores de referência (US$ 1 = R$ 5,20 e € 1 = R$ 6,00) e diz isso.

## Como o time validou

* O consumo foi medido com `docker stats` e consultas ao banco da reserva, e não
  estimado.
* Cada preço do ADR tem a fonte linkada, e as divergências estão escritas.
* **Falta:** o PO confirmar o preço e a disponibilidade de São Paulo na hora de
  contratar.

## Decisão final

O PO aceitou a recomendação em 29/11/2026, com o pedido:

> certo, documente que eu apartir do próximo mês irei adquirir a hostinger kvm 2

O ADR 0025 passou a "Aceita", com a contratação da Hostinger KVM 2 a partir de
dezembro de 2026. A migração segue em issues próprias.
