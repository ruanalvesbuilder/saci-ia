# Saci IA

Assistente de IA brasileiro, open source (MIT). Projeto 1 de 8 do Folclore Labs (ver `../../PROJETOS-MIT.md`).
Conta GitHub: **ruanalvesbuilder** · Repositório: **saci-ia** (público desde 24/12/2026).

## Estrutura
- `packages/ferramentas-br` — biblioteca sem dependências: CNPJ (inclusive alfanumérico), CEP (BrasilAPI) e Pix copia e cola (BR Code). Publicável no npm como `@saci-ia/ferramentas-br`.
- `apps/server` — servidor Node (sem framework) + tela de chat em `public/`. Um cliente no formato OpenAI atende Ollama, Claude e OpenAI.

## Comandos
```
npm install                 # instala tudo (workspaces)
npm run build               # compila biblioteca e servidor
npm test                    # testes (biblioteca + agente)
npm start                   # sobe o chat em http://localhost:3000 (usa .env)
docker compose up -d --build                         # stack com Ollama
docker compose exec ollama ollama pull qwen2.5:7b    # 1ª vez, com Ollama
```

## Primeira vez neste PC
1. `npm install`
2. `cp .env.example .env` e preencher provedor e dados do Pix.
3. Homologar o ciclo 3 (abaixo).

## Estado (30/11/2026)
- Ciclo 1 ✅ biblioteca `ferramentas-br` (10 testes, inclui exemplo oficial do Pix do Banco Central).
- Ciclo 2 ✅ chat com ferramentas, cartões (empresa, endereço, Pix com QR), Docker (5 testes do agente).
- Versão 1.1 ✅ kit brasileiro (branch `feat/kit-brasileiro`): CPF, feriados, dias úteis, extenso, boleto, telefone/DDD, placa, RENAVAM, PIS, título, bancos, parcelamento; biblioteca 0.2.0; 54 testes; GitHub Actions.
- Personalidade v1 + ferramentas de negócio ✅ (biblioteca 0.3.0): sócios/Simples/MEI no CNPJ, preço de venda, ponto de equilíbrio, 13º, férias, link WhatsApp, cotação PTAX, Selic/CDI/IPCA; 14 ferramentas no chat; 72 testes.
- Próximos da caixa de ferramentas (ROADMAP): Calculadora de Tributos da Receita (CBS/IBS), recibo/orçamento em PDF, QR Code de link, busca de CNAE, servidor MCP, modo consultor (RAG com fontes oficiais).
- Homologação 01/12: 6 problemas achados com IA real e corrigidos (ver `docs/HOMOLOGACAO.md`); cartões na tela para todas as ferramentas.
- 24/12 ✅ preparo para divulgar: visual próprio "talão de balcão" (`docs/DESIGN.md`), cancelamento de pedido abandonado, contexto de 8192, trava de assunto e valor no Pix, senha de admin sempre no log, prints novos. Rodada em `docs/HOMOLOGACAO.md`.
- 01/12 noite ✅ personalidade v2 (sócio esperto, estilo WhatsApp, filtro de frases de robô, insiste quando o modelo finge que chamou ferramenta e admite quando não fez), Pix sempre mostra quem recebe e só aceita chave cadastrada ou digitada pelo usuário, README e prints novos. Pesquisa de referências (OpenClaw MIT etc.) no ROADMAP.
- 01/12 tarde ✅ (PRs #4–#8): npm pronto (falta só `npm publish`), roteiro do vídeo (`docs/VIDEO.md`), logo (`docs/marca`), chat estilo Apple com barra de conversas (fixar/renomear/apagar, só no localStorage), tema claro/escuro, microfone com whisper.cpp local (serviço `voz`), tela de Configurações (senha de admin, chave só no servidor em `dados/`). 94 testes.
- Próximos combinados: roteiro de vídeo como ferramenta do chat, notícias/assuntos do momento (RSS), servidor MCP, CBS/IBS, recibo PDF, CNAE, correção pelo IPCA.
- Ciclo 3 ⏳ homologação real e lançamento:
  - [x] Rodar com Ollama local (qwen2.5:7b em CPU, 01/12) · [ ] com Claude (precisa de chave)
  - [x] Consultar CNPJ e CEP reais (BrasilAPI) — `npm run homologar`
  - [ ] Ler o QR Pix no app de um banco
  - [x] `docker compose up` do zero
  - [x] Prints da tela no README (`docs/prints`) · [ ] vídeo curto
  - [x] GitHub Actions rodando `npm test`
  - [ ] Publicar `@saci-ia/ferramentas-br` no npm
  - [x] Deixar o repositório público (24/12/2026)

## Regras
- Planejamento enxuto, poucos ciclos; gastar pouco por sessão.
- Nenhuma chave no front-end nem no repositório (só `.env`, ignorado pelo Git).
- Pix: só gera o código; nunca movimenta dinheiro.
- Escopo por versão em `docs/ROADMAP.md`; ferramenta nova entra primeiro no roadmap, com critério de pronto.
- Orçamento: cerca de 5% do limite semanal de uso do Claude para todos os projetos open source somados.
- Um commit por unidade real (ferramenta, teste, ligação no chat, doc); nada de commit vazio.
