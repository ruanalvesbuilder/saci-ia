// Chat do Saci IA. O histórico fica só no navegador (nada é salvo no servidor).
const conversa = document.getElementById('conversa');
const form = document.getElementById('form');
const campo = document.getElementById('texto');
const botao = document.getElementById('enviar');
const historico = [];

function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
}

// Resposta do Saci: avatar à esquerda e um bloco com cartões e texto.
function linhaSaci() {
    const linha = el('div', 'linha');
    const avatar = el('div', 'avatar', 'S');
    avatar.setAttribute('aria-hidden', 'true');
    const bloco = el('div', 'bloco');
    linha.append(avatar, bloco);
    conversa.append(linha);
    return { linha, bloco };
}

function rolar() {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

function moeda(v) {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function cartaoEmpresa(d) {
    const c = el('div', 'cartao');
    const h = el('h3', '', d.nomeFantasia || d.razaoSocial);
    h.append(el('span', 'tag', d.situacao));
    c.append(h);
    if (d.nomeFantasia) c.append(el('p', '', d.razaoSocial));
    c.append(el('p', '', d.cnpj));
    if (d.atividadePrincipal) c.append(el('p', '', d.atividadePrincipal));
    if (d.endereco) c.append(el('p', '', d.endereco));
    const regime = d.mei ? 'MEI' : d.simples ? 'Simples Nacional' : d.simples === false ? 'Fora do Simples' : null;
    const extras = [d.porte, regime].filter(Boolean).join(' · ');
    if (extras) c.append(el('p', '', extras));
    if (d.socios?.length) {
        const s = el('p', 'socios');
        const primeiros = d.socios.slice(0, 5).map((x) => (x.qualificacao ? `${x.nome} (${x.qualificacao})` : x.nome));
        const resto = d.socios.length - primeiros.length;
        s.textContent = `Sócios: ${primeiros.join('; ')}${resto > 0 ? ` e mais ${resto}` : ''}`;
        c.append(s);
    }
    return c;
}

function cartaoEndereco(d) {
    const c = el('div', 'cartao');
    c.append(el('h3', '', `${d.cidade}/${d.uf}`));
    c.append(el('p', '', [d.logradouro, d.bairro].filter(Boolean).join(', ') || 'CEP geral da cidade'));
    c.append(el('p', '', `CEP ${d.cep}`));
    return c;
}

function cartaoPix(d) {
    const c = el('div', 'cartao pix');
    const img = el('img');
    img.src = d.qr;
    img.alt = 'QR Code do Pix';
    const info = el('div');
    info.append(el('h3', '', d.valor ? moeda(d.valor) : 'Valor livre'));
    if (d.descricao) info.append(el('p', '', d.descricao));
    const copiar = el('button', 'copiar', 'Copiar Pix');
    copiar.type = 'button';
    copiar.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(d.codigo);
            copiar.textContent = 'Copiado';
        } catch {
            copiar.textContent = 'Não deu para copiar';
        }
    });
    info.append(copiar);
    c.append(img, info);
    return c;
}

// Cartão genérico: título, número em destaque, linhas rótulo/valor, nota, link e QR Code.
function cartaoInfo(d) {
    const c = el('div', d.qr ? 'cartao info pix' : 'cartao info');
    if (d.qr) {
        const img = el('img');
        img.src = d.qr;
        img.alt = 'QR Code';
        c.append(img);
    }
    const corpo = el('div', 'corpo');
    corpo.append(el('h3', '', d.titulo));
    if (d.destaque) corpo.append(el('p', 'destaque', d.destaque));
    if (d.linhas?.length) {
        const dl = el('dl');
        for (const [rotulo, valor] of d.linhas) dl.append(el('dt', '', rotulo), el('dd', '', valor));
        corpo.append(dl);
    }
    if (d.nota) corpo.append(el('p', 'nota', d.nota));
    if (d.link) {
        const a = el('a', 'botao-link', d.link.texto);
        a.href = d.link.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        corpo.append(a);
    }
    c.append(corpo);
    return c;
}

const CARTOES = { empresa: cartaoEmpresa, endereco: cartaoEndereco, pix: cartaoPix, info: cartaoInfo };

async function enviar(texto) {
    conversa.querySelector('.boas-vindas')?.remove();
    conversa.append(el('div', 'msg user', texto));
    historico.push({ role: 'user', content: texto });
    const { linha: aguarde, bloco: blocoAguarde } = linhaSaci();
    const pensando = el('div', 'pensando');
    const redemoinho = el('span', 'redemoinho');
    redemoinho.append(el('i'), el('i'), el('i'));
    pensando.append(redemoinho, el('span', '', 'O Saci está pensando…'));
    blocoAguarde.append(pensando);
    rolar();
    botao.disabled = true;
    try {
        const r = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ mensagens: historico.slice(-20) }),
        });
        const dados = await r.json();
        aguarde.remove();
        if (!r.ok) throw new Error(dados.erro || 'Algo deu errado.');
        const { bloco } = linhaSaci();
        for (const cartao of dados.cartoes || []) {
            const desenhar = CARTOES[cartao.tipo];
            if (desenhar) bloco.append(desenhar(cartao.dados));
        }
        if (dados.resposta) {
            bloco.append(el('div', 'msg', dados.resposta));
            historico.push({ role: 'assistant', content: dados.resposta });
        }
    } catch (erro) {
        aguarde.remove();
        historico.pop();
        linhaSaci().bloco.append(el('div', 'msg erro', erro.message));
    } finally {
        botao.disabled = false;
        rolar();
    }
}

form.addEventListener('submit', (e) => {
    e.preventDefault();
    const texto = campo.value.trim();
    if (!texto) return;
    campo.value = '';
    ajustarAltura();
    enviar(texto);
});

// Campo cresce com o texto; Enter envia, Shift+Enter quebra linha.
function ajustarAltura() {
    campo.style.height = 'auto';
    campo.style.height = `${Math.min(campo.scrollHeight, 200)}px`;
}
campo.addEventListener('input', ajustarAltura);
campo.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (!botao.disabled) form.requestSubmit();
    }
});

conversa.addEventListener('click', (e) => {
    const s = e.target.closest('[data-sugestao]');
    if (s) enviar(s.dataset.sugestao);
});

fetch('/api/info')
    .then((r) => r.json())
    .then((info) => {
        document.getElementById('provedor').textContent = `${info.provedor} · ${info.modelo}`;
        const selo = document.getElementById('selo');
        selo.textContent = info.local ? 'Dados na sua máquina' : 'IA externa: dados saem da máquina';
        if (!info.local) selo.classList.add('externo');
    })
    .catch(() => {});
