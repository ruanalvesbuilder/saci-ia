/** Remove tudo que não for dígito. */
export function somenteDigitos(valor: string): string {
    return String(valor ?? '').replace(/\D/g, '');
}

/** Verdadeiro quando todos os dígitos são iguais (ex.: 111.111.111-11), que passam no cálculo mas não existem. */
export function digitosRepetidos(digitos: string): boolean {
    return /^(\d)\1*$/.test(digitos);
}

/** Converte "AAAA-MM-DD" em data UTC, validando o dia. */
export function lerData(data: string): Date {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(data ?? '').trim());
    if (!m) throw new Error('Data inválida: use o formato AAAA-MM-DD.');
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    if (d.getUTCMonth() !== Number(m[2]) - 1) throw new Error('Data inválida: esse dia não existe.');
    return d;
}

/** Formata data UTC como "AAAA-MM-DD". */
export function isoData(data: Date): string {
    return data.toISOString().slice(0, 10);
}

/** Soma dias corridos a uma data UTC. */
export function somarDias(data: Date, dias: number): Date {
    return new Date(data.getTime() + dias * 86_400_000);
}

/** Arredonda para centavos. */
export function centavos(valor: number): number {
    return Math.round(valor * 100) / 100;
}
