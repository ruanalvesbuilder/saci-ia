export interface Placa {
    placa: string;
    formato: 'antiga' | 'mercosul';
    /** Como fica no padrão Mercosul. */
    mercosul: string;
    /** Como era no padrão antigo; null quando a placa já nasceu Mercosul com letra que não tem equivalente. */
    antiga: string | null;
}

const LETRAS = 'ABCDEFGHIJ';

/** Analisa placa de veículo (antiga ABC-1234 ou Mercosul ABC1D23) e converte entre os padrões. */
export function analisarPlaca(placa: string): Placa {
    const p = String(placa ?? '').toUpperCase().replace(/[\s-]/g, '');
    if (/^[A-Z]{3}\d{4}$/.test(p)) {
        return { placa: p, formato: 'antiga', antiga: p, mercosul: p.slice(0, 4) + LETRAS[Number(p[4])] + p.slice(5) };
    }
    if (/^[A-Z]{3}\d[A-Z]\d{2}$/.test(p)) {
        const i = LETRAS.indexOf(p[4]);
        return { placa: p, formato: 'mercosul', mercosul: p, antiga: i >= 0 ? p.slice(0, 4) + i + p.slice(5) : null };
    }
    throw new Error('Placa inválida: use o padrão antigo (ABC-1234) ou Mercosul (ABC1D23).');
}

export function validarPlaca(placa: string): boolean {
    try {
        analisarPlaca(placa);
        return true;
    } catch {
        return false;
    }
}
