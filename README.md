# Saci IA

**O assistente de IA brasileiro, open source, que roda na sua empresa.**

O Saci IA não é um chatbot traduzido. Ele já vem sabendo trabalhar no Brasil: consulta CNPJ, encontra CEP, gera Pix, conhece os feriados e entende o jeito brasileiro de fazer negócio. Ele roda na sua máquina ou no seu servidor, com modelos gratuitos locais ou com o provedor de IA que você preferir, e os seus dados ficam com você.

> Projeto de [Ruan Alves](https://instagram.com/ruanalves.br) · *Muita gente ensina. Eu construo.*

> 🚧 **Versão 0.1 em teste.** Acompanhe o [roadmap](docs/ROADMAP.md).

## O que ele vai fazer (versão 1)

- 💬 **Chat em português** com personalidade brasileira
- 🏢 **Consulta de CNPJ:** "me fala dessa empresa: 12.345.678/0001-90"
- 📍 **Busca de CEP** e endereço
- 💸 **QR Code Pix** com valor e descrição
- 🔒 **Roda local** (Ollama) ou com Claude/OpenAI, conforme a escolha de cada empresa
- 🐳 **Instala com um comando:** `docker compose up`

## Instalação (Docker)

```bash
git clone https://github.com/ruanalvesbuilder/saci-ia.git
cd saci-ia
cp .env.example .env          # ajuste o provedor e os dados do seu Pix
docker compose up -d --build
docker compose exec ollama ollama pull qwen2.5:7b   # só na primeira vez, com Ollama
```

Abra **http://localhost:3000** e converse.

**Usar Claude ou OpenAI em vez do modelo local:** no `.env`, defina `SACI_PROVEDOR`, `SACI_API_KEY` e `SACI_BASE_URL` (veja os exemplos no arquivo). A tela avisa quando os dados saem da máquina.

## Sem Docker (desenvolvimento)

```bash
npm install
npm run build
npm test
SACI_PROVEDOR=ollama npm start
```

## Estrutura

| Pasta | O que é |
|---|---|
| `packages/ferramentas-br` | Biblioteca independente: CNPJ, CEP e Pix ([README](packages/ferramentas-br/README.md)) |
| `apps/server` | Servidor do chat e a tela (sem frameworks pesados) |

## Acompanhe o projeto

O Saci IA está só começando. Os bastidores, as novidades e os próximos projetos open source saem primeiro no Instagram:

📸 **[@ruanalves.br](https://www.instagram.com/ruanalves.br/)** — segue lá e dá uma força! ⭐ Deixar uma estrela aqui no GitHub também ajuda muito.

## Licença

[MIT](LICENSE) © 2026 Ruan Alves
