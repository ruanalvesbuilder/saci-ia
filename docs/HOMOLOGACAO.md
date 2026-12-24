# Homologação

Testes com o mundo real, além dos testes automáticos (que usam respostas simuladas).

## Como rodar

```bash
npm run build
npm run homologar        # chama a BrasilAPI de verdade
```

## Rodada de 24/12/2026

BrasilAPI: 8 de 8. IA local (Ollama `qwen2.5:7b`, só CPU, em um PC dividido com outros projetos): 8 perguntas respondidas, e as 7 que usam ferramenta deram o resultado certo. A primeira levou 80 s, com a IA fria; as outras, de 14 a 39 s.

**Problemas encontrados e corrigidos:**

1. **Pedido abandonado seguia na IA** por até 5 minutos e segurava os próximos. Agora o servidor cancela quando a pessoa sai.
2. **Contexto apertado:** instruções e ferramentas ocupavam 3.451 dos 4.096 tokens. O prompt foi enxugado (2.697 no total) e o limite no Docker subiu para 8.192.
3. **Pix que ninguém pediu:** um pedido de link de WhatsApp virou Pix de R$ 150,50, valor copiado do exemplo da ferramenta. O servidor agora só gera Pix quando a conversa é sobre cobrança e o valor apareceu nela.
4. **Senha das Configurações sumia do log** quando o contêiner era recriado. Agora aparece em todo início.
5. **HTML cru na resposta** (`<a href=…>`): o servidor limpa antes de mostrar.

**Ainda acontece:** o modelo pequeno às vezes enrola em pergunta aberta ("vale a pena virar MEI?") e repete no texto o que já está no cupom.

## Rodada de 01/12/2026

### Dados reais (BrasilAPI) — 8 de 8 ok

| Caso | Resultado |
|---|---|
| CNPJ do Banco do Brasil (00.000.000/0001-91) | Ativa, aberta em 01/08/1966, sócios na resposta |
| CEP 01001-000 | Praça da Sé, Sé, São Paulo/SP |
| Banco 260 | Nu Pagamentos S.A., ISPB 18236120 |
| Selic / CDI / IPCA 12 meses | 13,75% / 13,65% / 4,63% ao ano |
| Dólar PTAX em 30/11/2026 | Venda R$ 5,5501 |

**Problema encontrado e corrigido:** a consulta de CNPJ falhava fora dos testes. A BrasilAPI recusa (403/429) pedidos de CNPJ sem `User-Agent`, e o `fetch` do Node não envia um. A biblioteca agora se identifica como `ferramentas-br/<versão>` (dá para trocar em `opcoes.userAgent`) e tenta de novo uma vez quando o serviço limita consultas.

### Chat com IA real — Ollama `qwen2.5:7b`, em CPU, via `docker compose up`

| Pergunta | Resultado | Tempo |
|---|---|---|
| "meu custo é 80 reais, quanto cobro com 40% de margem e 6% de imposto?" | R$ 148,15 com cartão | ~40 s |
| "me fala dessa empresa: 00.000.000/0001-91" | Banco do Brasil, ativa, capital R$ 120 bi, 41 sócios | ~60 s |
| "gera um pix de 25 reais para o pedido 123" | Cartão com QR e copia e cola | ~10 s |
| "esse cpf é válido? 529.982.247-25" | Válido | ~7 s |
| "se eu entregar em 10 dias úteis a partir de hoje, cai quando?" (01/12) | 15/12/2026 | ~15 s |
| "quanto dá o 13º de quem ganha 3000 e trabalhou 5 meses?" | R$ 1.250,00 (2 × R$ 625,00) | ~15 s |
| "faz um link de whatsapp pro 66 99876-5432..." | Link wa.me com QR Code | ~14 s |
| "quanto tá o dólar hoje?" | Última PTAX (30/11): R$ 5,5501 | ~11 s |
| "quais os feriados de 2027?" | 13 datas, móveis corretos | ~44 s |
| "vc é o chatgpt?" | Responde como Saci, com sinceridade sobre o modelo | ~5 s |

**Problemas encontrados com a IA real e corrigidos:**

1. **Fazia conta de cabeça:** copiou o número de um exemplo do prompt e calculou o imposto errado (R$ 141,25 no lugar de R$ 148,15). O exemplo numérico saiu do prompt, que ganhou uma "regra de ouro": toda conta passa por ferramenta.
2. **CNPJ estourava o tempo:** os 41 sócios do Banco do Brasil deixavam a segunda rodada da IA com mais de 120 s. A IA agora recebe 10 sócios e o total, e o tempo limite virou configurável (`SACI_TIMEOUT_MS`, padrão de 5 min).
3. **Leu errado um número longo:** `120000000000` virou "R$ 12 bilhões". O capital social agora vai para a IA já formatado em reais.
4. **Dólar "hoje" dava erro:** de manhã a PTAX do dia ainda não saiu e a BrasilAPI responde 400. A cotação sem data volta para o último dia útil com cotação e aceita o nome da moeda ("dólar", "euro").
5. **Inventou um link:** no Pix, escreveu `https://example.com/qrcode_pix.png`. O servidor agora apaga da resposta todo link que não veio de uma ferramenta ou do usuário.
6. **Markdown na tela de texto puro:** `**negrito**`, `![imagem](link)` e `<link>`. O servidor limpa antes de mostrar.

Prints desta rodada em [docs/prints](prints/).

### Pendente

- [ ] Ler o QR Code do Pix no app de um banco (precisa de celular)
- [ ] Rodar com Claude (`SACI_PROVEDOR=anthropic`, precisa de chave)
