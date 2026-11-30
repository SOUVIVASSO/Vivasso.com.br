// Botao "Entrar / Cadastrar-se" do menu do topo.
// A comunidade (Firebase) so e carregada quando a pessoa clica, ou quando ela ja entrou antes neste aparelho.
(function () {
  var caixa = document.getElementById('conta-nav');
  var botao = document.getElementById('nav-entrar-estatico');
  if (!caixa || !botao) return;
  var url = caixa.getAttribute('data-modulo');
  var carregando = null;
  function carrega() {
    if (!carregando) carregando = import(url);
    return carregando;
  }
  try {
    if (localStorage.getItem('vivasso_conta') === '1') {
      botao.style.visibility = 'hidden';
      setTimeout(function () { botao.style.visibility = ''; }, 4000);
      carrega();
    }
  } catch (e) {}
  botao.addEventListener('click', function () {
    botao.disabled = true;
    carrega().then(function (m) { botao.disabled = false; m.abrirEntrar(); })
      .catch(function () { botao.disabled = false; alert('Não deu para abrir o login agora. Tente de novo em instantes.'); });
  });
})();


// Botao flutuante de compartilhar: usa o menu do celular ou copia o link
(function () {
  var b = document.getElementById('flut-compartilhar');
  if (!b) return;
  function aviso(texto) {
    var a = document.createElement('div');
    a.className = 'aviso-flut'; a.textContent = texto; a.setAttribute('role', 'status');
    document.body.appendChild(a);
    setTimeout(function () { a.remove(); }, 2600);
  }
  b.addEventListener('click', function () {
    var dados = { title: 'Vivasso', text: 'Conheça a Vivasso, agência de marketing de wellness em Fortaleza.', url: location.href };
    if (navigator.share) { navigator.share(dados).catch(function () {}); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(location.href).then(function () { aviso('Link copiado!'); }, function () { prompt('Copie o link:', location.href); });
    } else prompt('Copie o link:', location.href);
  });
})();
