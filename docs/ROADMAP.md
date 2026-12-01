# Saci IA — Visão e roadmap

## Visão

**O jeito brasileiro de fazer uma IA barata.** Um assistente que resolve o dia a dia de quem tem negócio pequeno sem mensalidade: roda no computador da pessoa, de graça, até sem internet. Fala português de verdade, do popularzão, conhece as ferramentas do dia a dia no Brasil (CNPJ, CEP, Pix, feriados, impostos) e deixa os dados com o dono (LGPD).

**Um agente só, desenrolado.** Nada de escolher entre vários assistentes: é um Saci só, que conversa, calcula, gera Pix, lembra os vencimentos, lê e-mail e responde no WhatsApp. O que outros assistentes open source fazem de bom, a gente traz para dentro, com a cara e o jeito do Saci.

## Princípios

1. **Brasileiro de fábrica:** as ferramentas nacionais vêm embutidas, sem plugin.
2. **Dono dos dados:** roda local; nada sai da máquina sem o usuário escolher.
3. **Modelo plugável:** Ollama (gratuito/local), Claude ou OpenAI, trocando por configuração.
4. **Instalação em um comando:** Docker Compose.
5. **Custo zero de verdade:** tudo o que é essencial funciona com IA local, sem cartão, conta ou assinatura. Provedor pago é opção, nunca requisito.
5. **Pequeno e terminado:** cada versão entrega pouco, mas completo.

## Versão 1 (MVP) — escopo fechado

| Item | Critério de pronto |
|---|---|
| Chat web em português | Conversa com histórico na sessão, respostas em streaming |
| Provedor de IA plugável | Funciona com Ollama local e com uma chave de API (Claude ou OpenAI) via `.env` |
| Ferramenta: CNPJ | Pergunta com CNPJ → dados públicos da empresa (razão social, situação, endereço, CNAE) |
| Ferramenta: CEP | Pergunta com CEP → endereço completo |
| Ferramenta: Pix | Gera QR Code Pix (BR Code) a partir de chave, valor e descrição |
| Instalação Docker | `docker compose up` sobe tudo e abre no navegador |
| README com print e vídeo curto | Qualquer pessoa instala sozinha |

**Fora da versão 1:** WhatsApp, voz, leitura de nota fiscal, login multiusuário, Reforma Tributária. Entram depois, se a versão 1 for usada.

## Arquitetura proposta (a validar no planejamento)

- **Front:** React + TypeScript + Tailwind (chat simples e rápido).
- **Back:** Node.js + TypeScript, com uma camada de "ferramentas" (tool calling) que a IA aciona.
- **Ferramentas:** dados públicos via BrasilAPI (CNPJ, CEP, feriados); Pix gerado localmente (padrão BR Code do Banco Central), sem serviço externo.
- **IA:** adaptador único para Ollama, Anthropic e OpenAI.
- **Infra:** Docker Compose (app + Ollama opcional).

## Versão 1.1 — Kit brasileiro (em andamento)

Ferramentas novas na biblioteca `@saci-ia/ferramentas-br`, todas sem dependências e, quando possível, sem internet. Cada uma vira uma ferramenta que a IA aciona no chat.

| Ferramenta | Escopo | Critério de pronto |
|---|---|---|
| CPF | Validar e formatar | Dígitos verificadores corretos; rejeita sequências repetidas |
| Feriados nacionais | Calendário do ano, com Páscoa calculada | Inclui Carnaval e Corpus Christi como ponto facultativo e Consciência Negra a partir de 2024 |
| Dias úteis | Saber se é dia útil, próximo dia útil, somar e contar | Pula fins de semana e feriados nacionais |
| Valor por extenso | Reais e centavos, até bilhões | Escreve como em cheque e recibo ("um milhão de reais") |
| Boleto bancário | Ler linha digitável ou código de barras | Confere os dígitos e devolve banco, valor e vencimento (inclui o novo fator de 2025) |
| Telefone | Validar, formatar e descobrir a UF pelo DDD | Diferencia celular e fixo; gera formato internacional |
| Placa de veículo | Validar e converter antiga ⇄ Mercosul | Aceita com ou sem hífen |
| RENAVAM, PIS/PASEP e título de eleitor | Validar | Dígitos verificadores corretos; título informa a UF |
| Bancos | Consultar banco pelo código (BrasilAPI) | Nome, nome completo e ISPB |
| Parcelamento | Simular parcelas pela tabela Price | Parcela, total e juros pagos |

Entrega: biblioteca 0.2.0, ferramentas ligadas no chat, testes e GitHub Actions rodando `npm test`.

## Depois da versão 1.1 (ideias, sem compromisso)

- Feriados estaduais e municipais
- Boleto de arrecadação (contas de consumo e tributos)
- Inscrição estadual por UF
- Tabela FIPE e câmbio do dia (BrasilAPI)
- Simulador CBS/IBS da Reforma Tributária
- Conexão com WhatsApp
- Leitura de nota fiscal (PDF/XML)
- Memória por empresa (documentos próprios)

## Método

Ciclos EADP: mapear → planejar → executar → auditar → homologar. Cada ciclo fecha com relatório e teste prático antes do próximo.

## Caixa de ferramentas (depois da v1, uma por vez)
| Tema | Ferramentas |
|---|---|
| Empresa | Sócios (QSA), Simples Nacional sim/não, busca de CNAE por descrição |
| Dinheiro | Ler boleto (linha digitável), cotação de moedas, Selic/IPCA, correção de valores |
| Contas | Preço de venda e margem, ponto de equilíbrio, juros de parcelamento, simulador CBS/IBS (Reforma) |
| Logística | Distância entre cidades, rastreio Correios, frete |
| Trabalho | Validar CPF, férias, 13º, rescisão simples |
| Calendário | Feriados nacionais/municipais, dias úteis, prazos |
| Documentos | Ler NF (XML/PDF), gerar recibo e orçamento em PDF |
| Comunicação | Link de WhatsApp com mensagem, QR Code de link |
| Praxis | Ferramentas da biblioteca Praxis (DRE, precificação) quando o repositório for compartilhado |

## Falar com o Saci (pedido em 01/12/2026)
Botão de microfone no campo de mensagem: a pessoa fala, o texto aparece no campo e ela confere antes de enviar.

| Opção | Licença | Onde roda | Decisão |
|---|---|---|---|
| **whisper.cpp** (modelo Whisper `base`/`small` multilíngue) num contêiner do Docker Compose | MIT (código e pesos do Whisper) | Na máquina, em CPU | **Escolhida:** o áudio não sai da máquina, coerente com o selo "dados na sua máquina" |
| Web Speech API do navegador | — | Chrome manda o áudio para o Google | Não: tira o áudio da máquina sem a pessoa saber |
| Whisper no navegador (transformers.js) | Apache-2.0 | No navegador | Depois, se o servidor não tiver CPU sobrando (download de ~75 MB) |

**Status:** ✅ feito em 01/12/2026 (small-q5_1, ~2,3 s para uma frase em CPU).

**Critério de pronto:** gravar até 60 s pelo microfone, `POST /api/transcrever` devolve o texto em pt-BR em até ~5 s para 10 s de fala em CPU, o texto vai para o campo (não envia sozinho), o áudio não é gravado em disco, e o botão some quando o serviço de voz não está no ar.

## Notícias e assuntos do momento (pedido em 01/12/2026)
O Saci sabe o que está acontecendo agora, sem esperar o modelo ser atualizado.

| Ferramenta | Fonte (sem chave, via RSS) | Critério de pronto |
|---|---|---|
| `buscar_noticias` | Google Notícias em pt-BR (`news.google.com/rss`, busca por tema) e Agência Brasil | "o que saiu sobre a reforma tributária hoje?" → 5 manchetes com veículo, data e link; resumo só do que veio na fonte |
| `assuntos_do_momento` | Google Trends, em alta no Brasil (RSS diário) | "o que está bombando hoje?" → lista de assuntos com volume aproximado e uma notícia de cada |

**Regras:** sempre mostrar a fonte e a data; nunca inventar notícia nem completar o que a fonte não diz; cache de alguns minutos para não abusar do serviço; confirmar os termos de uso de cada RSS antes de lançar. **Uso no negócio:** ideias de post e de promoção ligadas ao assunto do dia (Black Friday, jogo do Brasil, feriado).

## Referências open source (pesquisa de 01/12/2026)
Licenças conferidas no arquivo LICENSE de cada projeto. Regra: copiar **ideias** à vontade; código só de projeto MIT/Apache, mantendo o aviso de copyright.

| Projeto | Licença | O que trazer para o Saci |
|---|---|---|
| [OpenClaw](https://github.com/openclaw/openclaw) (antes Clawdbot/Moltbot) | MIT | Atender por **Telegram/WhatsApp** com o mesmo agente; **lembretes agendados** (DAS, boleto, cobrar cliente) no estilo "heartbeat"; **memória** simples da empresa em arquivo; pasta de **skills/plugins**; pareamento de quem pode falar com o bot |
| [LibreChat](https://github.com/danny-avila/LibreChat) | MIT | Presets/assistentes salvos; trocar de modelo no meio da conversa |
| [AnythingLLM](https://github.com/Mintplex-Labs/anything-llm) | MIT | "Espaços" com documentos próprios (base do modo consultor/RAG); widget para pôr o Saci no site da empresa |
| [Jan](https://github.com/janhq/jan) | Apache-2.0 | Baixar e trocar modelo local pela tela, sem terminal |
| Open WebUI | Licença própria com cláusula de marca (não é MIT) | Só inspiração (prompts salvos, RAG); não copiar código |
| Lobe Chat | LobeHub Community License (restringe derivados) | Só inspiração de UX |
| Khoj | AGPL-3.0 (incompatível com MIT) | Só a ideia de automações agendadas |

**Prioridade sugerida (valor ÷ esforço):** 1) personalidade v2 ✅ · 2) memória da empresa · 3) canal Telegram, depois WhatsApp oficial · 4) lembretes de vencimento · 5) modo consultor com documentos.

### Mais assistentes e bibliotecas para trazer (licença conferida no GitHub em 01/12/2026)
| Projeto | Licença | Para o Saci | Esforço |
|---|---|---|---|
| [grammY](https://github.com/grammyjs/grammY) | MIT | Canal **Telegram** em TypeScript enxuto | Pequeno |
| [Nodemailer](https://github.com/nodemailer/nodemailer) | MIT | **E-mail**: mandar orçamento e recibo | Pequeno |
| [Baileys](https://github.com/WhiskeySockets/Baileys) | MIT | **WhatsApp** sem API paga (não oficial: risco de bloqueio do número, deixar opcional e avisar) | Médio |
| [whatsapp-web.js](https://github.com/wwebjs/whatsapp-web.js) | Apache-2.0 | Alternativa ao Baileys, mais pesada (precisa de Chromium) | Médio |
| [Leon](https://github.com/leon-ai/leon) | MIT | Assistente pessoal em Node/TS: estrutura de **skills** e roteamento por intenção | Médio |
| [Mem0](https://github.com/mem0ai/mem0) | Apache-2.0 | Padrão de **memória** de fatos do usuário (fazer versão simples, local, em arquivo/SQLite) | Médio |
| [OpenAI Agents JS](https://github.com/openai/openai-agents-js) | MIT | Guardrails e handoff (Pix seguro, modo consultor) | Pequeno |
| [Nanobot](https://github.com/HKUDS/nanobot) | MIT | Agente pessoal leve com canais e memória (Python: ideias) | Médio |
| [Letta](https://github.com/letta-ai/letta), [Graphiti](https://github.com/getzep/graphiti) | Apache-2.0 | Memória em camadas e em grafo (ideias para o modo consultor) | Grande |
| [Goose](https://github.com/aaif-goose/goose), [smolagents](https://github.com/huggingface/smolagents), [Agent Zero](https://github.com/agent0ai/agent-zero) | Apache-2.0 / MIT | Ideias de extensões via MCP e de agente que cria ferramentas | Médio a grande |
| [Botpress](https://github.com/botpress/botpress), [OpenHands](https://github.com/OpenHands/OpenHands), [HF chat-ui](https://github.com/huggingface/chat-ui) | MIT / Apache-2.0 | Referência de fluxos, execução segura e UI de chat (bases grandes) | Grande |

**Fora (licença não permissiva pura):** n8n (Sustainable Use), Chatwoot (MIT com pasta enterprise proprietária), Evolution API (Apache-2.0 com cláusulas extras de aviso e logo), Mastra (partes com licença própria). Só ideias.

**Ordem sugerida:** 1) Telegram (grammY) · 2) e-mail (Nodemailer) · 3) WhatsApp opcional (Baileys) · 4) skills no estilo Leon · 5) memória simples no estilo Mem0 · 6) guardrails no estilo OpenAI Agents.

## Saci animado: a cara do projeto (pedido em 01/12/2026)
Assistentes como o OpenClaw têm uma identidade viva, animada; o Saci também precisa, para não ficar com cara de robô.

| Item | Critério de pronto |
|---|---|
| **Silhueta do Saci pulando** no lugar do "pensando" | ✅ provisória (01/12): desenho simples em SVG pulando num pé só; **a arte final vem do Ruan** e substitui o desenho em `SACI_PULANDO` (app.js). Parado com `prefers-reduced-motion` |
| Frases de espera no jeito do Saci | ✅ "Calma aí, tô desenrolando…", "Segura que já vai…", "Nós tropica, mas não cai…" se revezando enquanto a IA pensa |
| Estados por ferramenta | "Consultando a Receita…", "Fazendo a conta…" conforme a ferramenta chamada (precisa de streaming do servidor) |
| Pequenas reações | Saci dá um giro quando o Pix fica pronto; some com um redemoinho ao apagar conversa |

## Ler imagem, PDF e arquivos (pedido em 01/12/2026)
A pessoa manda uma foto ou um arquivo e o Saci entende: nota fiscal, boleto, orçamento do fornecedor, contrato, print de conversa, extrato.

| Item | Como | Critério de pronto |
|---|---|---|
| Botão de anexar (clipe) e arrastar arquivo para o chat | Tela | Aceita JPG, PNG, WebP e PDF até ~10 MB; mostra miniatura antes de enviar |
| Ler PDF com texto | Extrair o texto no servidor (biblioteca MIT, ex.: pdf.js) | Resume e responde sobre o conteúdo; funciona sem internet |
| Ler imagem e PDF escaneado | Modelo com visão: local (ex.: Qwen2.5-VL ou LLaVA no Ollama) ou Claude/OpenAI | "o que diz essa nota?" devolve emitente, valor e vencimento |
| Boleto e nota fiscal por foto | Ler o código de barras / chave de acesso da imagem e passar pelas ferramentas que já existem | Valor e vencimento conferidos pelos dígitos, não chutados |
| Privacidade | Arquivo só na memória do servidor durante a resposta | Nada gravado em disco; aviso quando o modelo é externo |

## E-mail e outras conexões
| Item | Como | Critério de pronto |
|---|---|---|
| Mandar orçamento e recibo por e-mail | Nodemailer (MIT), SMTP configurado em Configurações → Canais | "manda esse orçamento pro cliente@x.com" com confirmação antes de enviar |
| Ler a caixa de entrada | IMAP (biblioteca MIT) | "tem e-mail de fornecedor hoje?" resume os novos; nunca apaga nem responde sem confirmar |
| Agenda | Arquivo .ics / CalDAV | Lembretes de vencimento viram eventos |

**Regra de ouro das conexões:** o Saci sempre pede confirmação antes de mandar qualquer coisa em nome da pessoa (e-mail, WhatsApp, Pix) e mostra o que vai sair.

## Configurações v2 (inspirada no OpenClaw)
A tela atual funciona (IA, chave, Pix), mas vai crescer: virar um painel com seções na lateral, no estilo dos painéis de controle do OpenClaw.

| Seção | O que tem |
|---|---|
| Inteligência | Provedor, modelo, testar conexão, baixar/trocar modelo local sem terminal (ideia do Jan) |
| Minha empresa | Nome, CNPJ, regime (MEI/Simples), cidade, produtos e preços: vira a **memória** que o Saci usa nas respostas |
| Pix e recebimentos | Conta Pix, nome, cidade |
| Canais | WhatsApp, Telegram, e-mail: conectar e quem pode falar com o Saci (pareamento) |
| Lembretes | Vencimentos (DAS, boletos, 13º) e rotinas ("toda segunda me manda…") |
| Voz e aparência | Microfone, modelo do Whisper, tema, modo regional do tom |
| Privacidade | O que sai da máquina, apagar tudo, exportar conversas |

## Reaproveitar código open source (com crédito)
Decisão (01/12/2026): para acelerar, o Saci pode **trazer código** de projetos com licença **MIT** ou **Apache-2.0**, melhorando e adaptando ao jeito dele. A regra é simples e obrigatória:

1. Só MIT ou Apache-2.0, conferido no arquivo LICENSE do projeto na data da cópia. AGPL/GPL, "Community License" e licenças com cláusula de marca: só ideias, nunca código.
2. Todo trecho trazido ganha uma linha em [CREDITOS.md](../CREDITOS.md): projeto, link, licença, o que veio e o que mudamos.
3. O arquivo copiado (ou adaptado de perto) mantém no topo o aviso de copyright original. Em Apache-2.0, o NOTICE do projeto também vai junto.
4. Nunca usar nome ou marca do outro projeto como se fosse do Saci.

## Outras formas do Saci
- **Servidor MCP:** as ferramentas dentro do Claude Desktop, Cursor e outros agentes
- **WhatsApp:** o mesmo chat atendendo pelo WhatsApp da empresa (integração Waxis)

## Ferramentas oficiais do governo (prioridade, pesquisado em 30/11/2026)
| Ferramenta | O que o Saci faz com ela | Fonte |
|---|---|---|
| **Calculadora de Tributos da Receita** (CBS, IBS, IS) — código aberto (MIT) no GitHub desde nov/2026, roda local em Docker | "Quanto de CBS/IBS vai no meu produto de R$ 1.000?" com o cálculo oficial | gov.br/receitafederal + GitHub da Receita |
| **NFS-e Nacional** (API do Emissor Nacional) | "Emite a nota do serviço de R$ 500 para a empresa X" (via projeto Lobisomem) | gov.br/nfse |
| **Compras.gov.br — API de dados abertos** + PNCP | Radar de licitações: "tem licitação de limpeza em MT esta semana?" | gov.br/compras |
| **ObrasGov.br — API pública** | Obras da região (cruza com o Boiúna) | api-publica.obrasgov.gestao.gov.br |
| **Dados abertos do Pix (Banco Central)** | Estatísticas do Pix para conteúdo e análise de mercado | dadosabertos.bcb.gov.br |
| **Pix Automático** (desde jun/2025) | Explicar e, depois, criar cobranças recorrentes via banco/PSP parceiro | Banco Central (integração exige PSP) |

## Visão de negócio (o Saci como sócio esperto)
- **Precificação com imposto:** custo + margem + imposto do regime (MEI/Simples) + CBS/IBS
- **Radar de licitações:** vender para o governo no seu ramo e região, com alerta semanal
- **Checar fornecedor/cliente** antes de fechar: CNPJ ativo, tempo de empresa, atividade
- **Calendário fiscal:** DAS, 13º, férias, feriados e datas de venda (Dia das Mães, Black Friday)
- **Documentos:** orçamento, recibo e contrato simples em PDF
- **Rotinas:** "toda segunda me manda licitações novas e meu resumo de caixa"
- **Memória da empresa:** dados do negócio (CNPJ, regime, produtos, preços) guardados localmente para respostas sob medida

## Modo consultor: o Saci que entende de lei e de negócio (prioridade depois da v1)
Decisão (30/11/2026): sem prospecção e sem gestão de caixa. O foco é responder perguntas difíceis de quem quer empreender no Brasil, **dentro da lei e com fonte**.

**Exemplos de pergunta**
- "Como ganho dinheiro importando do Paraguai? Como pago menos imposto, dentro da lei?"
- "Vale mais a pena ser MEI, Simples ou Lucro Presumido para o meu caso?"
- "Posso vender na internet para outro estado? Que imposto pago?"
- "O que muda para mim com a CBS em 2027?"
- "Preciso de alvará para trabalhar em casa?"
- "Como contratar alguém sem risco trabalhista?"

**Como responde**
1. Resposta direta em português simples
2. **O caminho legal** (regimes, enquadramentos, benefícios previstos em lei) e **os riscos**
3. **Fonte oficial** com link e artigo (lei, instrução normativa, resolução) e a data da consulta
4. "Confirme com seu contador/advogado antes de agir" quando houver decisão de dinheiro

**Como funciona por dentro**
- **Base de conhecimento oficial (RAG):** leis e normas baixadas de fontes oficiais (Planalto, Receita Federal, Simples Nacional, CGSN, Siscomex, Sebrae para guias práticos), quebradas em trechos e consultadas a cada pergunta
- **Busca na web restrita a sites oficiais** (gov.br) para o que mudou depois da base
- **Calculadora de Tributos da Receita** para contas de CBS/IBS
- **Simuladores próprios:** comparação MEI × Simples × Presumido; custo de importação (produto + frete + impostos)

**Regras (no prompt e nos testes)**
- Planejamento tributário **legal** (elisão) sim; sonegação, contrabando, descaminho, "nota fria", laranja: **não**, e explica o risco
- Nunca inventar lei ou número: sem fonte, diz que não encontrou
- Mostrar a data da norma (lei muda)

**Primeiro tema sugerido:** importação do Paraguai para pequenas empresas — existe um regime específico para isso (o Regime de Tributação Unificada, RTU — confirmar regras e limites atuais na base oficial antes de publicar).
