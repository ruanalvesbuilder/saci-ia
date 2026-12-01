const UNIDADES = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
const ESCALAS: [string, string][] = [['', ''], ['mil', 'mil'], ['milhão', 'milhões'], ['bilhão', 'bilhões']];

function ate999(n: number): string {
    if (n === 100) return 'cem';
    const partes: string[] = [];
    const c = Math.floor(n / 100);
    const r = n % 100;
    if (c) partes.push(CENTENAS[c]);
    if (r) {
        if (r < 20) partes.push(UNIDADES[r]);
        else partes.push(r % 10 ? `${DEZENAS[Math.floor(r / 10)]} e ${UNIDADES[r % 10]}` : DEZENAS[r / 10]);
    }
    return partes.join(' e ');
}

/** Escreve um número inteiro por extenso (0 a 999.999.999.999). */
export function numeroPorExtenso(n: number): string {
    if (!Number.isInteger(n) || n < 0 || n >= 1e12) throw new Error('Use um número inteiro entre 0 e 999.999.999.999.');
    if (n === 0) return 'zero';
    const grupos: number[] = [];
    for (let x = n; x > 0; x = Math.floor(x / 1000)) grupos.push(x % 1000);

    const partes: { texto: string; valor: number }[] = [];
    for (let i = grupos.length - 1; i >= 0; i--) {
        const g = grupos[i];
        if (!g) continue;
        let texto: string;
        if (i === 0) texto = ate999(g);
        else if (i === 1) texto = g === 1 ? 'mil' : `${ate999(g)} mil`;
        else texto = `${ate999(g)} ${ESCALAS[i][g === 1 ? 0 : 1]}`;
        partes.push({ texto, valor: g });
    }
    // "mil e quinhentos", "dois mil trezentos e dez": o "e" só liga a última parte quando ela é redonda ou menor que cem.
    return partes
        .map((p, j) => {
            if (j === 0) return p.texto;
            const ultima = j === partes.length - 1;
            return (ultima && (p.valor < 100 || p.valor % 100 === 0) ? ' e ' : ' ') + p.texto;
        })
        .join('');
}

/** Escreve um valor em reais por extenso, como em cheque e recibo. */
export function valorPorExtenso(valor: number): string {
    if (!Number.isFinite(valor) || valor < 0) throw new Error('Valor inválido: use um número a partir de zero.');
    const total = Math.round(valor * 100);
    const reais = Math.floor(total / 100);
    const cent = total % 100;
    const partes: string[] = [];
    if (reais) {
        const redondoMilhao = reais >= 1e6 && reais % 1e6 === 0;
        partes.push(`${numeroPorExtenso(reais)}${redondoMilhao ? ' de' : ''} ${reais === 1 ? 'real' : 'reais'}`);
    }
    if (cent) partes.push(`${numeroPorExtenso(cent)} ${cent === 1 ? 'centavo' : 'centavos'}`);
    return partes.length ? partes.join(' e ') : 'zero reais';
}
