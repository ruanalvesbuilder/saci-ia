import { feriadosNacionais } from './feriados.js';
import { isoData, lerData, somarDias } from './util.js';

const cache = new Map<number, Set<string>>();

function feriadosQueFecham(ano: number): Set<string> {
    let s = cache.get(ano);
    if (!s) {
        s = new Set(feriadosNacionais(ano).filter((f) => f.tipo === 'nacional').map((f) => f.data));
        cache.set(ano, s);
    }
    return s;
}

function util(d: Date): boolean {
    const semana = d.getUTCDay();
    if (semana === 0 || semana === 6) return false;
    return !feriadosQueFecham(d.getUTCFullYear()).has(isoData(d));
}

/** Dia útil = segunda a sexta, fora de feriado nacional. Pontos facultativos contam como úteis. */
export function ehDiaUtil(data: string): boolean {
    return util(lerData(data));
}

/** A própria data, se for útil; senão, o próximo dia útil. */
export function proximoDiaUtil(data: string): string {
    let d = lerData(data);
    while (!util(d)) d = somarDias(d, 1);
    return isoData(d);
}

/** Soma (ou subtrai, com número negativo) dias úteis a uma data. */
export function somarDiasUteis(data: string, dias: number): string {
    if (!Number.isInteger(dias) || Math.abs(dias) > 3650) throw new Error('Quantidade de dias inválida.');
    let d = lerData(data);
    const passo = dias < 0 ? -1 : 1;
    let faltam = Math.abs(dias);
    while (faltam > 0) {
        d = somarDias(d, passo);
        if (util(d)) faltam--;
    }
    return isoData(d);
}

/** Conta os dias úteis depois de `inicio` até `fim` (inclui o fim, não inclui o início). */
export function contarDiasUteis(inicio: string, fim: string): number {
    let a = lerData(inicio);
    const b = lerData(fim);
    if (b < a) return -contarDiasUteis(fim, inicio);
    if ((b.getTime() - a.getTime()) / 86_400_000 > 3650 * 2) throw new Error('Intervalo grande demais (máximo de 20 anos).');
    let total = 0;
    while (a < b) {
        a = somarDias(a, 1);
        if (util(a)) total++;
    }
    return total;
}
