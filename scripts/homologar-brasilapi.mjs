// Homologação com dados reais: chama a BrasilAPI de verdade (os testes automáticos usam respostas simuladas).
// Uso: npm run build && node scripts/homologar-brasilapi.mjs
import { consultarBanco, consultarCep, consultarCnpj, consultarTaxa, cotacaoMoeda, proximoDiaUtil, somarDiasUteis } from '../packages/ferramentas-br/dist/index.js';

const hoje = new Date().toISOString().slice(0, 10);
// Último dia útil antes de hoje: a PTAX do dia só sai à tarde.
const diaComCotacao = somarDiasUteis(proximoDiaUtil(hoje), -1);

const casos = [
    ['CNPJ (Banco do Brasil)', () => consultarCnpj('00.000.000/0001-91'), (r) => r.razaoSocial && r.situacao],
    ['CNPJ traz sócios', () => consultarCnpj('00.000.000/0001-91'), (r) => Array.isArray(r.socios)],
    ['CEP (Praça da Sé)', () => consultarCep('01001-000'), (r) => r.cidade === 'São Paulo' && r.uf === 'SP'],
    ['Banco 260', () => consultarBanco('260'), (r) => r.codigo === 260],
    ['Selic', () => consultarTaxa('selic'), (r) => r.valor > 0],
    ['CDI', () => consultarTaxa('cdi'), (r) => r.valor > 0],
    ['IPCA', () => consultarTaxa('ipca'), (r) => typeof r.valor === 'number'],
    [`Dólar em ${diaComCotacao}`, () => cotacaoMoeda('USD', diaComCotacao), (r) => r.venda > 0],
];

let falhas = 0;
for (const [nome, chamar, confere] of casos) {
    try {
        const r = await chamar();
        const ok = confere(r);
        if (!ok) falhas++;
        console.log(`${ok ? 'OK  ' : 'FALHOU'} ${nome}: ${JSON.stringify(r).slice(0, 140)}`);
    } catch (erro) {
        falhas++;
        console.log(`ERRO ${nome}: ${erro.message}`);
    }
}
console.log(falhas ? `\n${falhas} caso(s) com problema.` : '\nTudo certo com a BrasilAPI.');
process.exitCode = falhas ? 1 : 0;
