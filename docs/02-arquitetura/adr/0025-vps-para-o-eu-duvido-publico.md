# 0025 - VPS para o Eu Duvido! público

* **Status:** Aceita em 29/11/2026. O PO contrata a Hostinger KVM 2 a partir de dezembro de 2026
* **Data:** 2026-11-29
* **Decisores:** Octávio Augusto Arruda dos Prazeres (Product Owner), com o time
* **Issue:** [#92](https://github.com/SecreTavin/A3-banco-de-dados/issues/92)
* **Substituirá, quando aceito:** [ADR 0020](0020-demonstracao-publica-na-vm-oracle.md) como endereço principal. O [ADR 0023](0023-cloudflare-como-reserva-da-vm.md) segue como reserva

## Contexto

Depois da Banca Final, o Eu Duvido! vai ficar aberto ao público. Hoje ele roda:

* numa VM da Oracle, na conta de um integrante (ADR 0020), no plano gratuito;
* no Mac do PO, como reserva (ADR 0023), que só funciona com o computador ligado.

Nenhum dos dois serve para uso público contínuo. O plano gratuito da Oracle
**recupera instâncias ociosas**: com CPU, rede e memória abaixo de 20% por 7 dias, a
máquina é parada. É o perfil do Eu Duvido! fora dos horários de uso. Fontes de 2026
também relatam que a cota gratuita de ARM foi cortada pela metade e que contas
gratuitas foram suspensas sem aviso.

### O que o sistema precisa, medido em 29/11/2026

| Item | Medição | Pedido |
| --- | --- | --- |
| RAM em repouso | ~370 MB: API 68 MB, PostgreSQL 63 MB, MinIO 228 MB, nginx 8 MB | 2 GB para rodar; **4 GB ou mais** para compilar a API (.NET SDK) no próprio servidor |
| CPU | Perto de zero em repouso | 2 vCPU |
| Disco | Banco com 9 MB e fotos com 1 MB; imagens Docker com ~1,5 GB | 40 GB ou mais, NVMe, para as fotos crescerem |
| Arquitetura | As imagens rodam em x86 e em ARM | Qualquer uma |
| Rede | Usuários no Brasil; o login com Google exige HTTPS | Datacenter no Brasil e IPv4 público |

## Opções comparadas

Preços consultados em 29/11/2026, em fontes de terceiros e nas páginas dos
provedores. Algumas fontes divergem: **confirme o valor no checkout**. Para os planos
em moeda estrangeira, a conversão usa US$ 1 = R$ 5,20 e € 1 = R$ 6,00, mais o IOF de
3,5% das compras internacionais no cartão.

| Provedor e plano | Recursos | Datacenter | Custo mensal aproximado | Observações |
| --- | --- | --- | --- | --- |
| **Hostinger KVM 2** | 2 vCPU, **8 GB**, 100 GB NVMe | **São Paulo** (opção na contratação) | **R$ 43** na promoção; **R$ 78** na renovação | Cobrança em reais. O preço baixo exige contrato longo, de até 24 meses |
| **Magalu Cloud BV2-4-40** | 2 vCPU, 4 GB, 40 GB NVMe | **Brasil (SE1)** | **R$ 103** | Cobrança em reais, por hora, sem fidelidade |
| Vultr Regular 4 GB | 2 vCPU, 4 GB, 80 GB SSD | São Paulo | R$ 108 a R$ 161 (US$ 20 a US$ 30) | Fontes divergem se São Paulo custa 1,5 vez mais; menos tráfego incluso no Brasil |
| AWS Lightsail 4 GB | 2 vCPU, 4 GB, 80 GB SSD | São Paulo | ~R$ 129 (US$ 24) ou mais | Tráfego incluso pela metade em São Paulo |
| Hetzner CX23 / CAX11 | 2 vCPU, 4 GB, 40 GB | **Só Europa e EUA** | ~R$ 37 (€ 5,99 com IPv4) | Mais barato, mas longe do Brasil (150 a 200 ms), e a linha estava sem novas vendas em parte de 2026 |
| Oracle Always Free (atual) | ARM, até 4 OCPU e 24 GB | São Paulo | R$ 0 | Recupera máquina ociosa e tem cota instável. Não serve para uso público |

## Decisão

**Contratar a Hostinger KVM 2 no datacenter de São Paulo.** O PO decidiu em
29/11/2026 e faz a contratação a partir de dezembro de 2026. É o melhor
custo-benefício entre as opções no Brasil:

* **Mais RAM pelo menor preço:** 8 GB, o dobro do pedido, para compilar a API no
  servidor e dar folga ao PostgreSQL e ao MinIO quando o uso crescer.
* **Latência baixa:** o datacenter em São Paulo atende o público brasileiro.
* **Sem câmbio:** a cobrança é em reais, com nota fiscal brasileira.
* **Custo menor mesmo depois da promoção:** na renovação (~R$ 78), ainda custa menos
  que as alternativas com 4 GB em São Paulo.

**Alternativa, se o time não quiser fidelidade:** Magalu Cloud BV2-4-40 (~R$ 103 por
mês, cobrado por hora). Tem metade da RAM e custa mais, mas se cancela a qualquer
momento.

## Consequências

* **Custo fixo:** cerca de R$ 43 por mês no período promocional, que o time precisa
  bancar ou dividir.
* **Responsabilidade do time:** atualizações do sistema, firewall e backups deixam
  de ser da Oracle e passam a ser nossos.
* **A Oracle e o Mac do PO** viram ambiente de ensaio e reserva.

## Passos para migrar

Cada passo vira uma issue e uma PR, como no resto do projeto:

1. **Versionar a configuração de produção, sem segredos:** `docker-compose.prod.yml`,
   com as portas fechadas, e o nginx que repassa `/api/` e `/hubs/`. Hoje esses
   arquivos só existem na VM da Oracle (pendência da #65).
2. **Contratar a VPS (PO):** Ubuntu 24.04, chave SSH e firewall abrindo só a porta
   22, ou nenhuma porta com o túnel da Cloudflare.
3. **Domínio próprio (PO):** por exemplo, `euduvido.com.br`, que custa por volta de
   R$ 40 por ano no Registro.br. O endereço público entra nas origens autorizadas do
   Client ID do Google.
4. **HTTPS:** túnel nomeado da Cloudflare, como na VM atual, ou o Caddy com
   certificado automático.
5. **Migrar os dados:** `pg_dump` da VM atual, restauração na VPS e cópia do volume
   das fotos.
6. **Backup diário:** `pg_dump` e as fotos para fora da VPS (por exemplo, Cloudflare
   R2), com teste de restauração.

## Antes de abrir ao público

Fora do escopo deste ADR, mas obrigatório antes de divulgar:

* **LGPD:** política de privacidade e termos de uso. O app guarda nome, e-mail e data
  de nascimento.
* **Cota da IA:** conferir o limite gratuito da Groq. Com muitos usuários, a moderação
  pode bater no limite, e sem ela nenhum desafio é criado (RN28).

## Fontes

* Hostinger: [preço no Brasil, novembro de 2026](https://dev.to/nuvemdev/quanto-vale-o-vps-da-hostinger-na-black-friday-script-em-python-com-promo-e-renovacao-21cj), [renovação](https://kildaryoliver.com.br/quanto-custa-vps-hostinger-brasil/), [datacenter em São Paulo](https://howtohosting.guide/vps-hosting-south-america/), [página oficial](https://www.hostinger.com/vps-hosting)
* Magalu Cloud: [lista de preços oficial](https://docs.magalu.cloud/docs/finops/bss/price/price-list), [preços e cobrança](https://docs.magalu.cloud/docs/computing/virtual-machine/instance-types-and-pricing/pricing)
* Vultr: [preços 2026](https://vpsranking.com/vultr/), [datacenter de São Paulo](https://www.vultr.com.br/datacenter-sao-paulo-brasil/)
* AWS Lightsail: [preços 2026](https://hostingdive.com/aws-lightsail-real-cost/), [tráfego em São Paulo](https://bestusavps.com/vs/google-cloud-vs-aws/)
* Hetzner: [reajustes de 2026](https://northflank.com/blog/hetzner-cloud-server-price-increases), [disponibilidade](https://sideship.moritarot.com/blogs/hetzner-price-rise-2026)
* Oracle Always Free: [recuperação de instâncias ociosas](https://dev.to/yuanqiang_leng_79a0c309a2/oracle-cloud-free-tier-reclamation-sudden-account-bans-nov-2026-the-15-minute-zero-data-loss-oh), [corte da cota de ARM](https://www.mrplanb.com/datacenter/free-vps-tiers)
