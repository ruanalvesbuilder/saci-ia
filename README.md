# Saci IA

**O assistente de IA brasileiro, open source, que roda na sua empresa.**

O Saci IA não é um chatbot traduzido. Ele já vem sabendo trabalhar no Brasil: consulta CNPJ, encontra CEP, gera Pix, conhece os feriados e entende o jeito brasileiro de fazer negócio. Ele roda na sua máquina ou no seu servidor, com modelos gratuitos locais ou com o provedor de IA que você preferir, e os seus dados ficam com você.

> Projeto de [Ruan Alves](https://instagram.com/ruanalves.br) · *Muita gente ensina. Eu construo.*

> 🚧 **Versão 0.1 em teste.** Acompanhe o [roadmap](docs/ROADMAP.md).

## Veja funcionando

Prints reais, com IA local (Ollama `qwen2.5:7b`) e dados públicos de verdade:

| | |
|---|---|
| ![Preço de venda com margem e imposto](docs/prints/02-preco.png) | ![Consulta de CNPJ com sócios](docs/prints/03-cnpj.png) |
| ![Pix com QR Code](docs/prints/04-pix.png) | ![Link de WhatsApp com QR Code](docs/prints/06-whatsapp.png) |
| ![Dias úteis](docs/prints/05-dias-uteis.png) | ![13º salário](docs/prints/07-13o.png) |

Como foi testado e o que a homologação encontrou: [docs/HOMOLOGACAO.md](docs/HOMOLOGACAO.md).

## O que ele faz

- 💬 **Chat em português** com personalidade brasileira
- 🏢 **Consulta de CNPJ:** "me fala dessa empresa: 12.345.678/0001-90"
- 📍 **Busca de CEP** e endereço
- 💸 **QR Code Pix** com valor e descrição
- 🔒 **Roda local** (Ollama) ou com Claude/OpenAI, conforme a escolha de cada empresa
- 🐳 **Instala com um comando:** `docker compose up`

### Novo na versão 1.1: kit brasileiro

| Pergunte ao Saci | Ferramenta |
|---|---|
| "Esse CPF é válido? 529.982.247-25" | CPF, CNPJ, PIS/PASEP, título de eleitor, RENAVAM, placa e telefone |
| "Lê esse boleto pra mim" | Boleto bancário: banco, valor e vencimento, conferindo os dígitos |
| "Quais os feriados de 2027?" | Feriados nacionais e pontos facultativos |
| "Se eu entregar em 10 dias úteis, cai quando?" | Dias úteis: verificar, próximo, somar e contar |
| "Escreve R$ 1.234,56 por extenso" | Valor por extenso para recibo e contrato |
| "Quanto fica 1.000 em 12x com 2% ao mês?" | Parcelamento pela tabela Price |
| "Qual banco é o 260?" | Bancos pelo código de compensação |
| "Quem são os sócios dessa empresa? Ela é do Simples?" | CNPJ com quadro de sócios, Simples, MEI e porte |
| "Meu custo é R$ 80, quanto cobro com 40% de margem e 6% de imposto?" | Preço de venda e ponto de equilíbrio |
| "Quanto dá o 13º de quem ganha R$ 3.000 e entrou em agosto?" | 13º e férias (valores brutos) |
| "Faz um link de WhatsApp pro meu cliente pedir orçamento" | Link wa.me com mensagem pronta |
| "Quanto tá o dólar? E a Selic?" | Cotação PTAX do Banco Central, Selic, CDI e IPCA |

O jeito de falar do Saci está em [docs/PERSONALIDADE.md](docs/PERSONALIDADE.md).

Tudo isso vem da biblioteca [`@saci-ia/ferramentas-br`](packages/ferramentas-br/README.md), sem dependências e quase toda sem internet. Dá para usar em qualquer projeto Node.

## Instalação (Docker)

```bash
git clone https://github.com/ruanalvesbuilder/saci-ia.git
cd saci-ia
cp .env.example .env          # ajuste o provedor e os dados do seu Pix
docker compose up -d --build
docker compose exec ollama ollama pull qwen2.5:7b   # só na primeira vez, com Ollama
```

Abra **http://localhost:3000** e converse.

**Usar Claude ou OpenAI em vez do modelo local:** abra **Configurações** (barra lateral), digite a senha de administração e escolha o provedor, o modelo e a chave. A senha é `SACI_ADMIN_SENHA` do `.env`; sem ela, o servidor gera uma na primeira vez e mostra no log (`docker compose logs saci`). A chave fica só no servidor (`dados/ajustes.json`) e nunca volta para o navegador. Também dá para configurar só pelo `.env` (`SACI_PROVEDOR`, `SACI_API_KEY`, `SACI_BASE_URL`). A tela avisa quando os dados saem da máquina.

**Falar em vez de digitar:** o botão de microfone usa o Whisper (licença MIT) rodando no serviço `voz` do Docker Compose, na sua máquina: o áudio não sai dela. Na primeira vez o serviço baixa o modelo (~190 MB). Fale até 60 s; o texto aparece no campo para você conferir antes de enviar. Para trocar o modelo, use `SACI_VOZ_MODELO` (ex.: `base`, mais rápido, ou `medium-q5_0`, mais preciso). Fora do `localhost`, o navegador só libera o microfone com HTTPS.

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
| `packages/ferramentas-br` | Biblioteca independente com as ferramentas brasileiras ([README](packages/ferramentas-br/README.md)) |
| `apps/server` | Servidor do chat e a tela (sem frameworks pesados) |

## Acompanhe o projeto

O Saci IA está só começando. Os bastidores, as novidades e os próximos projetos open source saem primeiro no Instagram:

📸 **[@ruanalves.br](https://www.instagram.com/ruanalves.br/)** — segue lá e dá uma força! ⭐ Deixar uma estrela aqui no GitHub também ajuda muito.

## Licença

[MIT](LICENSE) © 2026 Ruan Alves
