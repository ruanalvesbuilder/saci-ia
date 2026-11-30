# Ciclo 01 — Mapeamento e planejamento da versão 1

Status: **aguardando aprovação** antes da execução.

## 1. Objetivo da versão 1

Um assistente de IA em português que conversa e usa sozinho três ferramentas brasileiras (CNPJ, CEP e Pix), instalado com `docker compose up`.

## 2. Estrutura do repositório (monorepo)

```
saci-ia/
├── apps/
│   ├── web/                 # Interface de chat (React + Vite + TypeScript + Tailwind)
│   └── server/              # API (Node + TypeScript + Hono)
├── packages/
│   └── ferramentas-br/      # Biblioteca independente: CNPJ, CEP, Pix (publicável no npm)
├── docker-compose.yml       # app + Ollama (opcional)
├── .env.example
└── docs/
```

**Por que `ferramentas-br` é um pacote separado:** qualquer dev brasileiro pode instalar só ele (`npm install @saci-ia/ferramentas-br`) sem usar o assistente. Isso gera downloads e dependentes, que é um dos critérios do programa Claude for Open Source, e espalha o nome do projeto.

## 3. Componentes

| Componente | Responsabilidade | Decisão técnica |
|---|---|---|
| `ferramentas-br` | `consultarCnpj`, `consultarCep`, `gerarPix` | CNPJ e CEP pela BrasilAPI (pública, sem chave); Pix gerado localmente no padrão BR Code (EMV + CRC16), sem serviço externo; validação de CNPJ/CEP antes de chamar a rede |
| `server` | Recebe a mensagem, conversa com o modelo, executa ferramentas, devolve a resposta em streaming | Vercel AI SDK (tool calling) com adaptadores Ollama, Anthropic e OpenAI escolhidos por `.env` |
| `web` | Chat, histórico da sessão, renderização de cartões (empresa, endereço, QR Pix) | Sem login na v1; histórico só no navegador |
| Docker | Sobe `server` (servindo o `web` já compilado) e, opcionalmente, `ollama` | Uma porta só: http://localhost:3000 |

## 4. Segurança e LGPD desde o início

- Nenhuma chave no front: as chaves de API ficam só no `.env` do servidor.
- Nada é gravado em banco na v1; as conversas ficam no navegador do usuário.
- Limite de requisições por IP na API e validação de entrada (CNPJ, CEP, valor do Pix).
- Pix: o Saci só **gera** o QR Code; não movimenta dinheiro nem guarda dados bancários.
- Aviso claro quando o provedor escolhido for externo (Claude/OpenAI): os dados saem da máquina.

## 5. Ordem de execução

1. `ferramentas-br` com testes unitários (CNPJ, CEP, Pix) → é a base e já pode ser publicada sozinha.
2. `server` com um provedor (Ollama) e as três ferramentas.
3. `web` com o chat e os cartões.
4. Adaptadores Anthropic e OpenAI.
5. Docker Compose, README com prints e vídeo curto.

## 6. Critérios de homologação (teste prático)

- [ ] "Me fala da empresa 00.000.000/0001-91" → cartão com razão social, situação e endereço
- [ ] "Qual o endereço do CEP 78700-000?" → endereço correto
- [ ] "Gera um Pix de R$ 25 para a chave X com descrição Y" → QR Code lido corretamente pelo app do banco
- [ ] Funciona com Ollama sem internet para o modelo (CNPJ/CEP precisam de internet)
- [ ] Instalação do zero com `docker compose up` em menos de 10 minutos
- [ ] Testes automatizados passando no GitHub Actions

## 7. Fora do escopo da v1

WhatsApp, voz, login, banco de dados, Reforma Tributária, leitura de nota fiscal.

## 8. Riscos

| Risco | Mitigação |
|---|---|
| BrasilAPI fora do ar ou lenta | Timeout, mensagem clara ao usuário, cache curto em memória |
| Modelo local pequeno erra o uso das ferramentas | Prompts de sistema em português testados; recomendação de modelo mínimo no README |
| QR Pix inválido | Testes com vetores oficiais do Banco Central e leitura real em app de banco na homologação |
