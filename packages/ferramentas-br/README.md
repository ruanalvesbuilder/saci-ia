# @saci-ia/ferramentas-br

Ferramentas brasileiras para Node.js, **sem dependências**. Documentos, dinheiro, datas e consultas públicas do dia a dia no Brasil, num pacote só.

Faz parte do [Saci IA](https://github.com/ruanalvesbuilder/saci-ia#readme), o assistente de IA brasileiro open source.

Ainda não está publicado no npm. Por enquanto, gere o pacote a partir do repositório:

```bash
git clone https://github.com/ruanalvesbuilder/saci-ia.git
cd saci-ia
npm install
npm run build -w @saci-ia/ferramentas-br
npm pack -w @saci-ia/ferramentas-br
```

Depois, no seu projeto, aponte para o arquivo gerado:

```bash
npm install ../saci-ia/saci-ia-ferramentas-br-0.3.0.tgz
```

## O que tem

| Área | Funções | Precisa de internet? |
|---|---|---|
| CNPJ (inclusive o **novo alfanumérico**) | `validarCnpj`, `formatarCnpj`, `consultarCnpj` | só para consultar |
| CPF | `validarCpf`, `formatarCpf` | não |
| CEP | `validarCep`, `consultarCep` | só para consultar |
| Pix copia e cola (BR Code) | `gerarPix` | não |
| Boleto bancário | `lerBoleto`, `codigoBarrasParaLinha` | não |
| Feriados nacionais | `feriadosNacionais`, `feriadoNaData`, `pascoa` | não |
| Dias úteis | `ehDiaUtil`, `proximoDiaUtil`, `somarDiasUteis`, `contarDiasUteis` | não |
| Valor por extenso | `valorPorExtenso`, `numeroPorExtenso` | não |
| Telefone e DDD | `analisarTelefone`, `validarTelefone`, `ufDoDdd` | não |
| Placa de veículo | `analisarPlaca`, `validarPlaca` | não |
| RENAVAM, PIS/PASEP, título de eleitor | `validarRenavam`, `validarPis`, `analisarTituloEleitor` | não |
| Bancos | `consultarBanco` | sim |
| Parcelamento (tabela Price) | `simularParcelamento` | não |
| Preço de venda e ponto de equilíbrio | `precoDeVenda`, `pontoDeEquilibrio` | não |
| 13º salário e férias (brutos) | `decimoTerceiro`, `ferias` | não |
| Link de WhatsApp | `linkWhatsApp` | não |
| Cotação de moedas (PTAX) e Selic, CDI, IPCA | `cotacaoMoeda`, `consultarTaxa` | sim |

`consultarCnpj` também traz os **sócios (QSA)**, se a empresa é do **Simples** ou **MEI**, o porte e o capital social.

## Exemplos

```ts
import {
  validarCnpj, validarCpf, consultarCep, gerarPix, lerBoleto,
  feriadosNacionais, somarDiasUteis, valorPorExtenso, analisarTelefone,
  analisarPlaca, simularParcelamento,
} from '@saci-ia/ferramentas-br';

validarCnpj('12.ABC.345/01DE-35');        // true (CNPJ alfanumérico)
validarCpf('529.982.247-25');             // true

await consultarCep('78700-000');          // { cep, logradouro, bairro, cidade, uf }

gerarPix({ chave: 'contato@exemplo.com.br', nome: 'Minha Loja', cidade: 'Rondonopolis', valor: 25 });
// "000201..." → cole no app do banco ou transforme em QR Code

lerBoleto('00190.00009 01234.567897 01234.567178 1 11000000015050');   // boleto fictício
// { banco: '001', valor: 150.5, vencimento: '2025-06-02', ... }

feriadosNacionais(2026);                  // [{ data: '2026-01-01', nome: 'Confraternização Universal', tipo: 'nacional' }, ...]
somarDiasUteis('2026-12-23', 2);          // '2026-12-28' (pula Natal e fim de semana)

valorPorExtenso(1234.56);                 // 'mil duzentos e trinta e quatro reais e cinquenta e seis centavos'

analisarTelefone('+55 (66) 99876-5432');  // { tipo: 'celular', uf: 'MT', e164: '+5566998765432', ... }
analisarPlaca('ABC-1234').mercosul;       // 'ABC1C34'

simularParcelamento(1000, 12, 2);         // { parcela: 94.56, total: 1134.72, juros: 134.72, ... }

precoDeVenda(100, 30, 6);                 // { preco: 156.25, lucro: 46.88, imposto: 9.38, markup: 1.56, ... }
pontoDeEquilibrio(5000, 50, 30);          // { unidades: 250, faturamento: 12500, ... }
decimoTerceiro(3000, 5).bruto;            // 1250
ferias(3000, 20, 10).bruto;               // 4000 (20 dias + 1/3 + 10 dias vendidos)
linkWhatsApp('(66) 99876-5432', 'Olá!');  // 'https://wa.me/5566998765432?text=Ol%C3%A1!'
await cotacaoMoeda('USD', '2026-11-27');  // { compra, venda, horario } (PTAX de fechamento)
await consultarTaxa('selic');             // { nome: 'SELIC', valor: ... } (% ao ano)
```

As consultas usam a [BrasilAPI](https://brasilapi.com.br) (pública, sem chave). O Pix é gerado localmente, seguindo o manual do BR Code do Banco Central: a biblioteca **não movimenta dinheiro** nem acessa banco. O boleto é só lido e conferido, nunca pago.

## Licença

MIT © 2026 Ruan Alves
