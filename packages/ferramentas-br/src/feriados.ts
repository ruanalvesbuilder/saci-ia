import { isoData, somarDias } from './util.js';

export interface Feriado {
    data: string;
    nome: string;
    /** "nacional" fecha o comércio e os bancos; "facultativo" depende de cada lugar. */
    tipo: 'nacional' | 'facultativo';
}

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher, calendário gregoriano). */
export function pascoa(ano: number): Date {
    const a = ano % 19;
    const b = Math.floor(ano / 100);
    const c = ano % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31);
    const dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(Date.UTC(ano, mes - 1, dia));
}

/** Feriados nacionais e pontos facultativos nacionais do ano, em ordem de data. */
export function feriadosNacionais(ano: number): Feriado[] {
    if (!Number.isInteger(ano) || ano < 1900 || ano > 2200) throw new Error('Ano inválido: use um ano entre 1900 e 2200.');
    const fixo = (mes: number, dia: number, nome: string): Feriado => ({ data: isoData(new Date(Date.UTC(ano, mes - 1, dia))), nome, tipo: 'nacional' });
    const p = pascoa(ano);
    const movel = (dias: number, nome: string, tipo: Feriado['tipo']): Feriado => ({ data: isoData(somarDias(p, dias)), nome, tipo });

    const lista: Feriado[] = [
        fixo(1, 1, 'Confraternização Universal'),
        movel(-48, 'Carnaval (segunda-feira)', 'facultativo'),
        movel(-47, 'Carnaval (terça-feira)', 'facultativo'),
        movel(-2, 'Sexta-feira Santa', 'nacional'),
        fixo(4, 21, 'Tiradentes'),
        fixo(5, 1, 'Dia do Trabalho'),
        movel(60, 'Corpus Christi', 'facultativo'),
        fixo(9, 7, 'Independência do Brasil'),
        fixo(10, 12, 'Nossa Senhora Aparecida'),
        fixo(11, 2, 'Finados'),
        fixo(11, 15, 'Proclamação da República'),
        fixo(12, 25, 'Natal'),
    ];
    // Lei 14.759/2023: Dia Nacional de Zumbi e da Consciência Negra.
    if (ano >= 2024) lista.push(fixo(11, 20, 'Dia Nacional de Zumbi e da Consciência Negra'));
    return lista.sort((x, y) => x.data.localeCompare(y.data));
}

/** Devolve o feriado nacional da data (AAAA-MM-DD), se houver. */
export function feriadoNaData(data: string): Feriado | null {
    const ano = Number(data.slice(0, 4));
    return feriadosNacionais(ano).find((f) => f.data === data) ?? null;
}
