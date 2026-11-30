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
    const copiar = el('button', '', 'Copiar Pix');
    copiar.type = 'button';
    copiar.style.marginTop = '10px';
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

const CARTOES = { empresa: cartaoEmpresa, endereco: cartaoEndereco, pix: cartaoPix };

async function enviar(texto) {
    conversa.querySelector('.boas-vindas')?.remove();
    conversa.append(el('div', 'msg user', texto));
    historico.push({ role: 'user', content: texto });
    const aguarde = el('div', 'digitando', 'O Saci está pensando…');
    conversa.append(aguarde);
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
        for (const cartao of dados.cartoes || []) {
            const desenhar = CARTOES[cartao.tipo];
            if (desenhar) conversa.append(desenhar(cartao.dados));
        }
        if (dados.resposta) {
            conversa.append(el('div', 'msg', dados.resposta));
            historico.push({ role: 'assistant', content: dados.resposta });
        }
    } catch (erro) {
        aguarde.remove();
        historico.pop();
        conversa.append(el('div', 'msg erro', erro.message));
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
    enviar(texto);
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
