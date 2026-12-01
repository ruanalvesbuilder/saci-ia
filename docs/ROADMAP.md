# Saci IA — Visão e roadmap

## Visão

Um assistente de IA open source feito para empresas brasileiras: fala português de verdade, conhece as ferramentas do dia a dia no Brasil (CNPJ, CEP, Pix, feriados, impostos) e roda onde a empresa quiser, com os dados sob controle dela (LGPD).

## Princípios

1. **Brasileiro de fábrica:** as ferramentas nacionais vêm embutidas, sem plugin.
2. **Dono dos dados:** roda local; nada sai da máquina sem o usuário escolher.
3. **Modelo plugável:** Ollama (gratuito/local), Claude ou OpenAI, trocando por configuração.
4. **Instalação em um comando:** Docker Compose.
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
