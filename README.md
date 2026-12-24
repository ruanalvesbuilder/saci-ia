# Saci IA

**O sócio esperto do seu negócio. Brasileiro, de graça e rodando no seu computador.**

O Saci IA é um assistente de inteligência artificial feito para quem tem negócio pequeno no Brasil: loja, prestador de serviço, MEI, quem vende no WhatsApp. Ele fala como gente (nada de "Certamente! Espero ter ajudado"), já vem sabendo trabalhar no Brasil (CNPJ, Pix, boleto, feriado, 13º, preço de venda) e pensa como sócio: responde e já dá a dica prática ou faz o próximo passo por você.

> Projeto de [Ruan Alves](https://instagram.com/ruanalves.br) · *Muita gente ensina. Eu construo.*

> 🚧 **Versão de teste.** Achou um problema? Abra uma [issue](https://github.com/ruanalvesbuilder/saci-ia/issues). Os próximos passos estão no [roadmap](docs/ROADMAP.md).

![Tela inicial do Saci IA](docs/prints/01-inicio.jpg)

## Feito para quem não tem dinheiro sobrando

- **Custo zero:** com a IA local (Ollama), você não paga nada, nunca. Não precisa de cartão, conta ou assinatura.
- **Só precisa de um computador:** recomendamos 16 GB de RAM (com 8 GB ainda não testamos; só a IA ocupa mais de 5 GB). Sem placa de vídeo ele funciona, só que mais devagar: a primeira resposta depois de ligar pode passar de um minuto. Na instalação precisa de internet uma vez, para baixar cerca de 9 GB.
- **Funciona sem internet** depois de instalado. Só as consultas de fora precisam dela:

| Funciona sem internet | Precisa de internet |
|---|---|
| Conversa, dicas de negócio, Pix com QR Code, preço de venda e margem, 13º e férias, feriados e dias úteis, CPF e documentos, boleto, parcelamento, link de WhatsApp, valor por extenso, microfone | Consulta de CNPJ e CEP, bancos, cotação do dólar, Selic/CDI/IPCA (vêm da BrasilAPI e do Banco Central) |

- **Seus dados ficam com você:** conversas no seu navegador, nada vai para empresa nenhuma. Se quiser mais esperteza, dá para ligar o Claude ou a OpenAI nas Configurações (aí cobra por uso, e a tela avisa que os dados saem da máquina).

## Veja funcionando

Prints reais, com a IA local (Ollama `qwen2.5:7b`, em CPU):

| | |
|---|---|
| ![Pix com QR Code mostrando quem recebe](docs/prints/02-pix.jpg) | ![O Saci dando dica de venda e pensando na próxima resposta](docs/prints/03-socio.jpg) |
| ![Configurações: escolher a IA e o Pix da empresa](docs/prints/04-configuracoes.jpg) | ![No celular, tema escuro](docs/prints/05-celular.jpg) |

> **Sendo sincero:** o modelo local pequeno às vezes escorrega no estilo ou esquece de usar uma ferramenta. O Saci confere: se a IA disser que fez algo sem ter feito, ele admite em vez de mentir. Com o Claude o jeito de falar sai bem melhor. Como foi testado: [docs/HOMOLOGACAO.md](docs/HOMOLOGACAO.md).

## O que ele faz

- 💬 **Fala como sócio, não como robô:** curto, estilo WhatsApp, com dica prática no fim ([como pensamos a personalidade](docs/PERSONALIDADE.md))
- 💸 **Pix com QR Code** que sempre mostra **quem recebe**: só usa a conta cadastrada nas Configurações ou a chave que você digitou. A IA não consegue inventar para onde vai o dinheiro, e o Saci nunca movimenta dinheiro.
- 🏢 **Checa empresa pelo CNPJ:** situação, sócios, Simples e MEI
- 🧮 **Contas sem chute:** preço de venda, margem, imposto, ponto de equilíbrio, parcelas, 13º e férias
- 📅 **Feriados e prazos** em dias úteis
- 📲 **Link de WhatsApp** com mensagem pronta e QR Code
- 🎤 **Fala em vez de digitar:** Whisper rodando na sua máquina
- 🗂️ **Histórico de conversas** com fixar, renomear e apagar, tema claro e escuro, funciona no celular
- ⚙️ **Configurações na tela:** trocar a IA (local, Claude ou OpenAI) e o Pix da empresa, com senha de administração
- 🐳 **Instala com um comando:** `docker compose up`

### Pergunte ao Saci

| Pergunta | O que acontece |
|---|---|
| "tô com pouco movimento essa semana, o que eu faço?" | Dica prática e oferta de montar o link do WhatsApp com a promoção |
| "gera um Pix de R$ 25 para o pedido 123" | QR Code e copia e cola, mostrando para quem vai o dinheiro |
| "Meu custo é R$ 80, quanto cobro com 40% de margem e 6% de imposto?" | Preço de venda calculado pela ferramenta |
| "Quem são os sócios dessa empresa? Ela é do Simples?" | CNPJ com quadro de sócios, Simples, MEI e porte |
| "Se eu entregar em 10 dias úteis, cai quando?" | Data certa, pulando fim de semana e feriado |
| "Esse CPF é válido? 529.982.247-25" | CPF, CNPJ, PIS, título, RENAVAM, placa e telefone |
| "Lê esse boleto pra mim" | Banco, valor e vencimento, conferindo os dígitos |
| "Quanto dá o 13º de quem ganha R$ 3.000 e entrou em agosto?" | 13º e férias (valores brutos) |
| "Quanto tá o dólar? E a Selic?" | PTAX do Banco Central, Selic, CDI e IPCA |

Tudo isso vem da biblioteca [`@saci-ia/ferramentas-br`](packages/ferramentas-br/README.md), sem dependências e quase toda sem internet. Dá para usar em qualquer projeto Node.

## O que vem por aí

Atender pelo **WhatsApp e Telegram**, **memória da empresa** (seu CNPJ, regime, produtos), **lembretes** ("o DAS vence dia 20"), **modo consultor** com lei e fonte oficial, **notícias do dia** para ideias de venda e o **servidor MCP**. Detalhes e referências open source no [roadmap](docs/ROADMAP.md).

## Instalação (Docker)

```bash
git clone https://github.com/ruanalvesbuilder/saci-ia.git
cd saci-ia
cp .env.example .env          # opcional: dá para ajustar tudo depois pela tela
docker compose up -d --build
docker compose exec ollama ollama pull qwen2.5:7b   # só na primeira vez, com Ollama
```

Abra **http://localhost:3000** e converse.

**Usar Claude ou OpenAI em vez do modelo local:** abra **Configurações** (barra lateral), digite a senha de administração e escolha o provedor, o modelo e a chave. A senha é `SACI_ADMIN_SENHA` do `.env`; sem ela, o servidor gera uma e mostra no log toda vez que sobe (`docker compose logs saci`). A chave fica só no servidor (`dados/ajustes.json`) e nunca volta para o navegador. Também dá para configurar só pelo `.env` (`SACI_PROVEDOR`, `SACI_API_KEY`, `SACI_BASE_URL`). A tela avisa quando os dados saem da máquina.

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

O Saci usa e se inspira em outros projetos open source: veja [CREDITOS.md](CREDITOS.md).
