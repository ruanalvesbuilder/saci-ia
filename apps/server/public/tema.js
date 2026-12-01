// Tema claro/escuro do Saci IA. Script clássico, carregado no <head> sem defer:
// aplica o tema guardado antes de o CSS pintar, para a tela não piscar.
// localStorage 'saci.tema': 'claro', 'escuro' ou ausente (segue o sistema).
(function () {
    var CHAVE = 'saci.tema';
    var CORES = { claro: '#f6f2ea', escuro: '#0b1411' };
    var raiz = document.documentElement;
    var sistema = window.matchMedia('(prefers-color-scheme: dark)');
    var escolha = ler();

    function ler() {
        try {
            var v = localStorage.getItem(CHAVE);
            return v === 'claro' || v === 'escuro' ? v : null;
        } catch (e) {
            return null;
        }
    }

    function efetivo() {
        return escolha || (sistema.matches ? 'escuro' : 'claro');
    }

    function aplicar() {
        if (escolha) raiz.dataset.tema = escolha;
        else delete raiz.dataset.tema;
        // Cor da barra do navegador: a do tema escolhido ou, sem escolha, a de cada esquema do sistema.
        var metas = document.querySelectorAll('meta[name="theme-color"]');
        for (var i = 0; i < metas.length; i++) metas[i].content = CORES[escolha || metas[i].dataset.tema] || CORES.claro;
        var botao = document.getElementById('tema');
        if (botao) {
            var rotulo = efetivo() === 'escuro' ? 'Mudar para o tema claro' : 'Mudar para o tema escuro';
            botao.setAttribute('aria-label', rotulo);
            botao.title = rotulo;
        }
    }

    function alternar() {
        escolha = efetivo() === 'escuro' ? 'claro' : 'escuro';
        try {
            localStorage.setItem(CHAVE, escolha);
        } catch (e) {
            // Sem armazenamento: o tema vale só até recarregar.
        }
        var calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (document.startViewTransition && !calmo) {
            // Se a aba estiver escondida a transição é cancelada, mas o tema já foi aplicado.
            var transicao = document.startViewTransition(aplicar);
            transicao.ready.catch(function () {});
            transicao.finished.catch(function () {});
        } else aplicar();
    }

    aplicar();

    document.addEventListener('DOMContentLoaded', function () {
        aplicar();
        var botao = document.getElementById('tema');
        if (botao) botao.addEventListener('click', alternar);
    });
    // Sistema mudou (ex.: anoiteceu) ou outra aba trocou o tema.
    sistema.addEventListener('change', aplicar);
    window.addEventListener('storage', function (e) {
        if (e.key === CHAVE || e.key === null) {
            escolha = ler();
            aplicar();
        }
    });
})();
