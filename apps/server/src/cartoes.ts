// Cartões de resumo que a tela desenha junto com a resposta da IA.
import type { Boleto, DecimoTerceiro, Feriado, Ferias, Parcelamento, PontoDeEquilibrio, PrecoDeVenda } from '@saci-ia/ferramentas-br';

export interface Info {
    titulo: string;
    /** Número grande em evidência (ex.: o preço de venda). */
    destaque?: string;
    linhas: [string, string][];
    nota?: string;
    link?: { texto: string; url: string };
    /** QR Code em data URL (PNG). */
    qr?: string;
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const reais = (v: number) => brl.format(v);
export const dataBr = (iso: string) => iso.split('-').reverse().join('/');
const pct = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

export function infoBoleto(b: Boleto): Info {
    return {
        titulo: `Boleto do banco ${b.banco}`,
        destaque: b.valor === null ? 'Valor em aberto' : reais(b.valor),
        linhas: [
            ['Vencimento', b.vencimento ? dataBr(b.vencimento) : 'sem vencimento'],
            ['Linha digitável', b.linhaDigitavel],
        ],
        nota: 'Dígitos conferidos. O Saci só lê o boleto, não paga.',
    };
}

export function infoPreco(p: PrecoDeVenda): Info {
    return {
        titulo: 'Preço de venda',
        destaque: reais(p.preco),
        linhas: [
            ['Custo', reais(p.custo)],
            [`Lucro (${pct(p.margemPercentual)})`, reais(p.lucro)],
            [`Imposto (${pct(p.impostoPercentual)})`, reais(p.imposto)],
            ['Markup', `${p.markup.toLocaleString('pt-BR')}×`],
        ],
    };
}

export function infoEquilibrio(p: PontoDeEquilibrio): Info {
    return {
        titulo: 'Ponto de equilíbrio',
        destaque: `${p.unidades.toLocaleString('pt-BR')} unidades`,
        linhas: [
            ['Faturamento mínimo', reais(p.faturamento)],
            ['Sobra por unidade', reais(p.margemContribuicao)],
        ],
    };
}

export function infoParcelamento(p: Parcelamento): Info {
    return {
        titulo: `Parcelamento em ${p.parcelas}×`,
        destaque: `${p.parcelas}× de ${reais(p.parcela)}`,
        linhas: [
            ['Total pago', reais(p.total)],
            ['Juros', reais(p.juros)],
            ['Taxa', `${pct(p.taxaMensal)} ao mês`],
        ],
    };
}

export function infoDecimo(d: DecimoTerceiro): Info {
    return {
        titulo: `13º salário (${d.meses}/12)`,
        destaque: reais(d.bruto),
        linhas: [
            ['1ª parcela (até 30/11)', reais(d.primeiraParcela)],
            ['2ª parcela bruta (até 20/12)', reais(d.segundaParcelaBruta)],
        ],
        nota: 'Valores brutos: INSS e IR saem da 2ª parcela. Confirme com o contador.',
    };
}

export function infoFerias(f: Ferias): Info {
    const linhas: [string, string][] = [
        [`${f.dias} dias de férias`, reais(f.valorDias)],
        ['1/3 constitucional', reais(f.tercoConstitucional)],
    ];
    if (f.abono) linhas.push(['Abono (dias vendidos)', reais(f.abono)]);
    return { titulo: 'Férias', destaque: reais(f.bruto), linhas, nota: 'Valores brutos, sem INSS, IR e médias de horas extras.' };
}

export function infoFeriados(ano: number, lista: Feriado[]): Info {
    const semana = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'short', timeZone: 'UTC' });
    return {
        titulo: `Feriados nacionais de ${ano}`,
        linhas: lista.map((f) => [`${dataBr(f.data)} (${semana(f.data)})`, f.tipo === 'facultativo' ? `${f.nome} · facultativo` : f.nome]),
    };
}

export function infoLinhas(titulo: string, linhas: [string, string][], destaque?: string, nota?: string): Info {
    return { titulo, destaque, linhas, nota };
}
