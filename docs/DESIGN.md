# Design do Saci IA: talão de balcão

## Conceito
O Saci atende no balcão de um comércio de bairro. A tela é o talão em cima desse balcão: o **canhoto** à esquerda guarda as conversas, a **folha** à direita é a conversa de agora, e tudo que o Saci entrega (Pix, empresa, conta feita) sai em **cupom**, como o papel da maquininha. Conversa é fala; resultado é papel. O acabamento continua limpo: hierarquia, espaço e nenhum enfeite que não seja do talão.

## Elemento-assinatura: o picote
Aparece de dois jeitos, e só onde faz sentido físico:
- **Furinhos em linha** onde dois papéis se encontram: entre o canhoto e a folha, no rodapé do canhoto, entre o cabeçalho e o corpo das Configurações e debaixo do cabeçalho de cada cupom.
- **Serrilha** onde o papel já foi destacado: a borda de baixo de todo cupom, inclusive o de sugestões da tela inicial.

Do mesmo talão vêm o **pontilhado** que liga rótulo e valor (`Custo ..... R$ 80,00`), o **carimbo** levemente torto (situação da empresa, "Dados na sua máquina") e a tecla apertada do provedor nas Configurações.

## Paleta
| Papel | Claro | Escuro |
|---|---|---|
| Balcão (fundo) | creme `#f6f2ea` | verde-mata `#0b1411` |
| Cupom e ficha | `#fffdf8` | `#15221c` |
| Canhoto | `#eee8da` | `#101c17` |
| Tinta | `#1c1b18` | `#f1f4f2` |
| Gorro (único acento) | `#d62828` | `#ff635a` |
| Mata (só carimbo e "deu certo") | `#0f5c40` | `#7fdcae` |

O vermelho é do gorro: ação principal, o nome "Saci", foco e erro. Nada mais é colorido, fora o mascote.

## Tipografia
- **Fala e interface:** fonte do sistema (San Francisco, Segoe UI, Roboto). Saudação em peso 800, bem fechada.
- **Letra de maquininha:** monoespaçada do sistema (SF Mono, Cascadia Mono, Consolas, Roboto Mono) para o que é dado: valores, chaves, CNPJ, cabeçalho de cupom, modelo da IA.
- Nenhuma fonte baixada. Tamanho mínimo de 14 px; texto de conversa e campos em 16 px. Sem caixa alta.

## Grade
- Canhoto fixo de 280 px; até 860 px ele vira gaveta. Folha com coluna única de 760 px.
- Cupom de até 500 px, alinhado à esquerda com a fala do Saci; no celular o gorro sobe para cima da resposta e o cupom ocupa a largura toda.
- Alvos de toque de 44 px. Cantos: 3 px no papel, 8 a 12 px nos controles.
- Boas-vindas: saudação à esquerda, o mascote colorido chegando pulando em cima do cupom de pedidos.

## Movimento
Só `transform` e `opacity`: o papel surge subindo, o mascote chega de cima, o Saci pula enquanto pensa. Com `prefers-reduced-motion` nada se mexe.

## O que evitar
Vidro fosco, degradê e brilho de fundo, sombra, selo em pílula, botão em pílula, cartões iguais em grade, emoji como ícone, seta em botão, caixa alta, uma segunda cor de acento e picote usado como enfeite onde não há papel.
