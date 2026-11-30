# @saci-ia/ferramentas-br

Ferramentas brasileiras para Node.js, **sem dependências**: valida CNPJ (inclusive o **novo CNPJ alfanumérico**), consulta CNPJ e CEP e gera **Pix copia e cola** (BR Code).

Faz parte do [Saci IA](../../README.md), o assistente de IA brasileiro open source.

```bash
npm install @saci-ia/ferramentas-br
```

## Uso

```ts
import { validarCnpj, consultarCnpj, consultarCep, gerarPix } from '@saci-ia/ferramentas-br';

validarCnpj('11.222.333/0001-81');   // true
validarCnpj('12.ABC.345/01DE-35');   // true (CNPJ alfanumérico)

const empresa = await consultarCnpj('11.222.333/0001-81');
// { razaoSocial, nomeFantasia, situacao, abertura, atividadePrincipal, endereco, ... }

const endereco = await consultarCep('78700-000');
// { cep, logradouro, bairro, cidade, uf }

const pix = gerarPix({
  chave: 'contato@exemplo.com.br',
  nome: 'Minha Loja',
  cidade: 'Rondonopolis',
  valor: 25,
  descricao: 'Pedido 123',
});
// "000201..."  → cole no app do banco ou transforme em QR Code
```

As consultas usam a [BrasilAPI](https://brasilapi.com.br) (pública, sem chave). O Pix é gerado localmente, seguindo o manual do BR Code do Banco Central: a biblioteca **não movimenta dinheiro** nem acessa banco.

## Licença

MIT © 2026 Ruan Alves
