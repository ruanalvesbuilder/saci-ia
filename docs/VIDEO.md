# Vídeo curto de lançamento

**Título:** "Pedi um Pix para a IA e ela gerou na hora"
**Duração:** 45 a 60 s · **Formato:** tela do chat gravada (OBS ou Xbox Game Bar), vertical 9:16 para Reels/Shorts e horizontal 16:9 para o README.

## Antes de gravar
- `docker compose up -d` e chat aberto em http://localhost:3000, navegador em tela cheia, zoom 125%.
- `.env` com dados de Pix **fictícios** (nunca a chave real no vídeo).
- Rodar cada pergunta uma vez antes, para o modelo já estar carregado (a primeira resposta em CPU demora).
- Cortar a espera das respostas na edição (deixar 1 s de "pensando").

## Roteiro

| Tempo | Tela | Texto na tela / narração |
|---|---|---|
| 0–3 s | Chat vazio, logo do Saci | "Uma IA brasileira, open source, que roda no seu computador." |
| 3–15 s | Digita: "gera um pix de 25 reais para o pedido 123" → cartão com QR | "Pedi um Pix. Ela gerou na hora, com QR Code." |
| 15–27 s | Digita: "me fala dessa empresa: 00.000.000/0001-91" → cartão da empresa | "Consulta CNPJ com sócios, situação e endereço." |
| 27–39 s | Digita: "meu custo é 80 reais, quanto cobro com 40% de margem e 6% de imposto?" → R$ 148,15 | "E faz a conta do preço certo, sem chutar." |
| 39–50 s | Terminal: `docker compose up -d` | "Instala com um comando. Seus dados não saem da sua máquina." |
| 50–60 s | Página do GitHub | "Saci IA — grátis e open source. Link na bio." |

## Depois de gravar
- Exportar em MP4 (1080p), até 60 s.
- Subir o horizontal em `docs/prints/` como GIF curto (até 10 MB) ou link do YouTube no README.
- Marcar o item "vídeo curto" no `CLAUDE.md`.
