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
  try { if (localStorage.getItem('vivasso_conta') === '1') carrega(); } catch (e) {}
  botao.addEventListener('click', function () {
    botao.disabled = true;
    carrega().then(function (m) { botao.disabled = false; m.abrirEntrar(); })
      .catch(function () { botao.disabled = false; alert('Não deu para abrir o login agora. Tente de novo em instantes.'); });
  });
})();
