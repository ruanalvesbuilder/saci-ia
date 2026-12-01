// Chat do Saci IA. As conversas ficam só neste navegador (localStorage); nada é salvo no servidor.
import { ligarMicrofone } from './microfone.js';
import './configuracoes.js';

const conversa = document.getElementById('conversa');
const form = document.getElementById('form');
const campo = document.getElementById('texto');
const botao = document.getElementById('enviar');
const listaFixados = document.getElementById('fixados');
const listaRecentes = document.getElementById('recentes');
const busca = document.getElementById('busca');
const boasVindasModelo = conversa.querySelector('.boas-vindas').cloneNode(true);
const tituloTopo = document.getElementById('titulo-conversa');

const CHAVE = 'saci.conversas';
const MAXIMO = 60; // conversas guardadas (as fixadas nunca são descartadas)

// ---------- Conversas salvas ----------
// Conversa: { id, titulo, fixada, atualizada, mensagens: [{role, content}], itens: [{quem, texto?, cartoes?, erro?}] }
let conversas = carregar();
let atual = null; // conversa aberta (null = tela inicial)
let ocupado = false;

function carregar() {
    try {
        const dados = JSON.parse(localStorage.getItem(CHAVE) || '[]');
        return Array.isArray(dados) ? dados : [];
    } catch {
        return [];
    }
}

function salvar() {
    conversas.sort((a, b) => b.atualizada - a.atualizada);
    const fixadas = conversas.filter((c) => c.fixada);
    const outras = conversas.filter((c) => !c.fixada).slice(0, Math.max(0, MAXIMO - fixadas.length));
    conversas = [...fixadas, ...outras].sort((a, b) => b.atualizada - a.atualizada);
    try {
        localStorage.setItem(CHAVE, JSON.stringify(conversas));
    } catch {
        // Armazenamento cheio: descarta a conversa não fixada mais antiga e tenta de novo.
        const antiga = [...conversas].reverse().find((c) => !c.fixada && c !== atual);
        if (antiga) {
            conversas = conversas.filter((c) => c !== antiga);
            salvar();
        }
    }
    desenharLista();
}

function novoId() {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function tituloDe(texto) {
    const limpo = texto.replace(/\s+/g, ' ').trim();
    return limpo.length > 42 ? `${limpo.slice(0, 40)}…` : limpo;
}

// ---------- Utilidades de tela ----------
function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
}

const ICONES = {
    fixar: 'M14 4l6 6-3 1-4 4 1 4-2 1-4-4-4 4M9 11l4 4',
    apagar: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
    renomear: 'M4 20h4L19 9l-4-4L4 16v4z',
};
function icone(nome) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', ICONES[nome]);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '1.7');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    svg.append(p);
    return svg;
}

// Silhueta do Saci pulando num pé só (gorro vermelho), no lugar do "pensando". Animação no CSS.
const SACI_PULANDO = `<svg class="saci-pulando" viewBox="0 0 40 52" width="28" height="36" aria-hidden="true">
  <ellipse class="sombra" cx="20" cy="49" rx="7" ry="1.8"/>
  <g class="corpo">
    <path class="gorro" d="M16 14.6C15.5 9.6 18 6.3 22 5.5 18.4 5.2 14.6 6.5 11.6 9.4 14.8 3.6 21.8 2 25.4 6 27.6 8.4 27.6 11.6 26.6 14.6Z"/>
    <path class="aba" d="M15.2 14.8Q21 16.4 27.2 14.8"/>
    <circle class="cabeca" cx="21" cy="18" r="5"/>
    <path class="cachimbo" d="M25.6 19.6l3.6.8m0 0v-2.2h2.2v2.6c0 .9-.8 1.6-1.7 1.4"/>
    <path class="membros" d="M21 23v10.5M21 33.5l.6 10.2h3.4M21 26l-5.6 4.6M21 26l6-3.4"/>
  </g>
</svg>`;

// Frases de espera, no jeito do Saci (a 1ª aparece logo; as outras se revezam).
const ESPERA = [
    'O Saci tá pensando…',
    'Calma aí, tô desenrolando…',
    'Segura que já vai…',
    'Puxando as informações…',
    'Fazendo a conta direitinho…',
    'Nós tropica, mas não cai…',
    'Quase lá, só mais um tiquinho…',
];

// Resposta do Saci: avatar à esquerda e um bloco com cartões e texto.
function linhaSaci() {
    const linha = el('div', 'linha');
    const avatar = el('div', 'avatar');
    avatar.setAttribute('aria-hidden', 'true');
    const bloco = el('div', 'bloco');
    linha.append(avatar, bloco);
    conversa.append(linha);
    return { linha, bloco };
}

function rolar(suave = true) {
    window.scrollTo({ top: document.body.scrollHeight, behavior: suave ? 'smooth' : 'auto' });
}

// Título da conversa aberta: na aba do navegador e no topo da tela.
function titular(c) {
    document.title = c ? `${c.titulo} · Saci IA` : 'Saci IA';
    tituloTopo.textContent = c ? c.titulo : '';
}

function moeda(v) {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// ---------- Cartões ----------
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
    // Para quem vai o dinheiro: sempre à vista, para a pessoa conferir antes de mandar.
    if (d.recebedor) {
        const quem = el('dl', 'recebedor');
        quem.append(el('dt', '', 'Recebe'), el('dd', '', `${d.recebedor.nome} · ${d.recebedor.cidade}`));
        quem.append(el('dt', '', 'Chave'), el('dd', '', d.recebedor.chave));
        info.append(quem);
        info.append(el('p', 'nota', d.recebedor.origem === 'informada na conversa' ? 'Chave que você informou na conversa.' : 'Conta Pix cadastrada em Configurações.'));
    }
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

// ---------- Desenho da conversa ----------
function desenharItem(item) {
    if (item.quem === 'user') {
        conversa.append(el('div', 'msg user', item.texto));
        return;
    }
    const { bloco } = linhaSaci();
    for (const cartao of item.cartoes || []) {
        const desenhar = CARTOES[cartao.tipo];
        if (desenhar) bloco.append(desenhar(cartao.dados));
    }
    if (item.texto) bloco.append(el('div', item.erro ? 'msg erro' : 'msg', item.texto));
}

function mostrarInicio() {
    conversa.replaceChildren(boasVindasModelo.cloneNode(true));
}

function abrir(c) {
    atual = c;
    if (c) {
        conversa.replaceChildren();
        c.itens.forEach(desenharItem);
        rolar(false);
    } else {
        mostrarInicio();
        window.scrollTo({ top: 0 });
    }
    titular(c);
    fecharLateralNoCelular();
    desenharLista();
    campo.focus();
}

// ---------- Barra lateral ----------
function itemLista(c) {
    const li = el('li', c === atual ? 'item ativo' : 'item');
    const abrirBtn = el('button', 'item-abrir', c.titulo);
    abrirBtn.type = 'button';
    abrirBtn.title = c.titulo;
    if (c === atual) abrirBtn.setAttribute('aria-current', 'page');
    abrirBtn.addEventListener('click', () => abrir(c));

    const acoes = el('div', 'item-acoes');
    const fixar = el('button', c.fixada ? 'acao fixada' : 'acao');
    fixar.type = 'button';
    fixar.title = c.fixada ? 'Desafixar' : 'Fixar';
    fixar.setAttribute('aria-label', `${fixar.title}: ${c.titulo}`);
    fixar.append(icone('fixar'));
    fixar.addEventListener('click', () => {
        c.fixada = !c.fixada;
        salvar();
    });

    const renomear = el('button', 'acao');
    renomear.type = 'button';
    renomear.title = 'Renomear';
    renomear.setAttribute('aria-label', `Renomear: ${c.titulo}`);
    renomear.append(icone('renomear'));
    renomear.addEventListener('click', () => {
        const novo = prompt('Novo nome da conversa:', c.titulo);
        if (novo && novo.trim()) {
            c.titulo = tituloDe(novo);
            salvar();
            if (c === atual) titular(c);
        }
    });

    const apagar = el('button', 'acao');
    apagar.type = 'button';
    apagar.title = 'Apagar';
    apagar.setAttribute('aria-label', `Apagar: ${c.titulo}`);
    apagar.append(icone('apagar'));
    apagar.addEventListener('click', () => {
        if (!confirm(`Apagar a conversa "${c.titulo}"? Não dá para desfazer.`)) return;
        conversas = conversas.filter((x) => x !== c);
        salvar();
        if (c === atual) abrir(null);
    });

    acoes.append(fixar, renomear, apagar);
    li.append(abrirBtn, acoes);
    return li;
}

function desenharLista() {
    const filtro = busca.value.trim().toLowerCase();
    const visiveis = conversas.filter((c) => !filtro || c.titulo.toLowerCase().includes(filtro));
    const fixadas = visiveis.filter((c) => c.fixada);
    const recentes = visiveis.filter((c) => !c.fixada);
    listaFixados.replaceChildren(...fixadas.map(itemLista));
    listaRecentes.replaceChildren(...recentes.map(itemLista));
    document.getElementById('secao-fixados').hidden = fixadas.length === 0;
    document.getElementById('secao-recentes').hidden = recentes.length === 0;
    document.getElementById('lista-vazia').hidden = visiveis.length > 0;
    document.getElementById('lista-vazia').textContent = filtro ? 'Nada encontrado.' : 'Suas conversas aparecem aqui.';
}

const corpo = document.body;
function fecharLateralNoCelular() {
    if (window.matchMedia('(max-width: 860px)').matches) corpo.classList.remove('lateral-aberta');
}
document.getElementById('alternar-lateral').addEventListener('click', () => {
    if (window.matchMedia('(max-width: 860px)').matches) corpo.classList.toggle('lateral-aberta');
    else corpo.classList.toggle('lateral-fechada');
});
document.getElementById('fechar-lateral').addEventListener('click', () => {
    if (window.matchMedia('(max-width: 860px)').matches) corpo.classList.remove('lateral-aberta');
    else corpo.classList.add('lateral-fechada');
});
document.getElementById('veu').addEventListener('click', () => corpo.classList.remove('lateral-aberta'));
// Esc fecha a gaveta de conversas no celular.
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') corpo.classList.remove('lateral-aberta');
});
document.getElementById('novo-chat').addEventListener('click', () => abrir(null));
busca.addEventListener('input', desenharLista);

// ---------- Envio ----------
async function enviar(texto) {
    if (ocupado) return;
    ocupado = true;
    if (!atual) {
        atual = { id: novoId(), titulo: tituloDe(texto), fixada: false, atualizada: Date.now(), mensagens: [], itens: [] };
        conversas.unshift(atual);
        conversa.replaceChildren();
        titular(atual);
    }
    const c = atual;
    const itemUser = { quem: 'user', texto };
    c.itens.push(itemUser);
    c.mensagens.push({ role: 'user', content: texto });
    c.atualizada = Date.now();
    desenharItem(itemUser);
    salvar();

    const { linha: aguarde, bloco: blocoAguarde } = linhaSaci();
    const pensando = el('div', 'pensando');
    pensando.insertAdjacentHTML('afterbegin', SACI_PULANDO);
    const frase = el('span', 'frase-espera', ESPERA[0]);
    pensando.append(frase);
    blocoAguarde.append(pensando);
    // IA local pode demorar: a frase vai mudando, no jeito do Saci.
    let n = 0;
    const trocarFrase = setInterval(() => {
        n = (n + 1) % ESPERA.length || 1;
        frase.textContent = ESPERA[n];
    }, 3500);
    rolar();
    botao.disabled = true;
    try {
        const r = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ mensagens: c.mensagens.slice(-20) }),
        });
        const dados = await r.json();
        if (!r.ok) throw new Error(dados.erro || 'Algo deu errado.');
        const item = { quem: 'saci', texto: dados.resposta || '', cartoes: dados.cartoes || [] };
        c.itens.push(item);
        if (dados.resposta) c.mensagens.push({ role: 'assistant', content: dados.resposta });
        clearInterval(trocarFrase);
        aguarde.remove();
        if (c === atual) desenharItem(item);
    } catch (erro) {
        // Pergunta sem resposta não entra no histórico enviado à IA.
        c.mensagens.pop();
        const item = { quem: 'saci', texto: erro.message, erro: true };
        c.itens.push(item);
        clearInterval(trocarFrase);
        aguarde.remove();
        if (c === atual) desenharItem(item);
    } finally {
        c.atualizada = Date.now();
        salvar();
        ocupado = false;
        botao.disabled = false;
        rolar();
    }
}

form.addEventListener('submit', (e) => {
    e.preventDefault();
    const texto = campo.value.trim();
    if (!texto || ocupado) return;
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

// Depois de salvar nas Configurações, o topo mostra o provedor novo sem recarregar.
function mostrarProvedor(info) {
    document.getElementById('provedor').textContent = `${info.provedor} · ${info.modelo}`;
    const selo = document.getElementById('selo');
    const aviso = info.local ? 'Dados na sua máquina' : 'IA externa: dados saem da máquina';
    selo.replaceChildren(el('span', 'selo-longo', aviso), el('span', 'selo-curto', info.local ? '100% local' : 'IA externa'));
    selo.title = aviso;
    selo.classList.toggle('externo', !info.local);
}
document.addEventListener('saci:config', () => {
    fetch('/api/config')
        .then((r) => r.json())
        .then(mostrarProvedor)
        .catch(() => {});
});

fetch('/api/info')
    .then((r) => r.json())
    .then((info) => {
        document.getElementById('provedor').textContent = `${info.provedor} · ${info.modelo}`;
        const selo = document.getElementById('selo');
        // Texto inteiro no computador; no celular o CSS mostra só a versão curta.
        const aviso = info.local ? 'Dados na sua máquina' : 'IA externa: dados saem da máquina';
        selo.replaceChildren(el('span', 'selo-longo', aviso), el('span', 'selo-curto', info.local ? '100% local' : 'IA externa'));
        selo.title = aviso;
        if (!info.local) selo.classList.add('externo');
        if (info.voz) {
            ligarMicrofone({
                botao: document.getElementById('microfone'),
                tempo: document.getElementById('tempo-gravacao'),
                campo,
                aoTexto: (t) => {
                    campo.value = campo.value.trim() ? `${campo.value.trim()} ${t}` : t;
                    ajustarAltura();
                    campo.focus();
                },
                aoErro: (m) => {
                    const aviso = document.getElementById('aviso');
                    aviso.textContent = m;
                    aviso.hidden = false;
                    setTimeout(() => (aviso.hidden = true), 5000);
                },
            });
        }
    })
    .catch(() => {});

desenharLista();
