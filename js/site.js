(function () {
  var nav = document.getElementById('nav');
  var hero = document.getElementById('hero');
  var blobs = document.querySelectorAll('.blob');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // nav muda ao rolar
  var inner = document.body.classList.contains('inner');
  function onScroll() { nav.classList.toggle('scrolled', inner || window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // HERO: janela circular que revela a cidade e bolhas que seguem o mouse
  if (hero && !reduce) {


    var RADIUS = 190;
    var t = { x: 0.5, y: 0.5, r: 0 };   // alvo (x e y de 0 a 1)
    var c = { x: 0.5, y: 0.5, r: 0 };   // atual, suavizado
    var inside = false;
    var start = performance.now();


    function frame(now) {
      var r = hero.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) {
        if (!inside) {
          // sem o mouse por perto, as bolhas passeiam sozinhas, no celular e no computador
          var s = (now - start) / 1000;
          t.x = 0.5 + 0.32 * Math.sin(s * 0.7);
          t.y = 0.5 + 0.25 * Math.sin(s * 0.9 + 1);
          t.r = 0;
        } else {
          t.r = inside ? RADIUS : 0;
        }
        c.x += (t.x - c.x) * 0.14;
        c.y += (t.y - c.y) * 0.14;
        c.r += (t.r - c.r) * 0.12;
        // bolhas: movimento mais forte e suave
        blobs.forEach(function (b) {
          var d = parseFloat(b.dataset.depth || 30);
          b.style.transform = 'translate(' + ((c.x - 0.5) * d * 3.2) + 'px,' + ((c.y - 0.5) * d * 3.2) + 'px)';
        });
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // aparece ao rolar
  var targets = document.querySelectorAll('.section-title, .tile, .card, .proj, .post-card, .about-big, .about-small, .contact-inner > *');
  targets.forEach(function (t) { t.classList.add('reveal'); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var i = Array.prototype.indexOf.call(en.target.parentNode.children, en.target);
          en.target.style.transitionDelay = Math.min(i * 70, 350) + 'ms';
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add('in'); });
  }

  // cookies: guarda a escolha no navegador
  var banner = document.getElementById('cookie');
  function lerEscolha() { try { return localStorage.getItem('vv_cookies'); } catch (e) { return null; } }
  function salvaEscolha(v) { try { localStorage.setItem('vv_cookies', v); } catch (e) {} }
  if (banner) {
    if (!lerEscolha()) banner.hidden = false;
    banner.querySelectorAll('[data-cookie]').forEach(function (b) {
      b.addEventListener('click', function () { salvaEscolha(b.dataset.cookie); banner.hidden = true; });
    });
    document.querySelectorAll('[data-cookie-open]').forEach(function (b) {
      b.addEventListener('click', function () { banner.hidden = false; });
    });
  }

  // blog: filtro por assunto (aceita ?categoria=slug)
  var chips = document.getElementById('chips');
  var grid = document.getElementById('post-grid');
  if (chips && grid) {
    var vazio = document.getElementById('vazio');
    var cards = grid.querySelectorAll('.post-card');
    var filtra = function (cat) {
      var n = 0;
      cards.forEach(function (c) {
        var ok = cat === 'todos' || c.dataset.cat === cat;
        c.style.display = ok ? '' : 'none';
        if (ok) n++;
      });
      chips.querySelectorAll('.chip').forEach(function (b) { b.classList.toggle('on', b.dataset.filter === cat); });
      if (vazio) vazio.hidden = n > 0;
    };
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (b) filtra(b.dataset.filter);
    });
    var inicial = new URLSearchParams(location.search).get('categoria');
    if (inicial) filtra(inicial);
  }
})();

// agenda: filtros
(function () {
  var list = document.getElementById('ev-list');
  if (!list) return;
  var evs = Array.prototype.slice.call(list.querySelectorAll('.ev'));
  var chips = document.querySelectorAll('#chips .chip');
  var bairro = document.getElementById('f-bairro');
  var quando = document.getElementById('f-quando');
  var gratis = document.getElementById('f-gratis');
  var vazio = document.getElementById('ev-vazio');
  var destaque = document.getElementById('f-destaque');
  var cat = 'todos';
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function aplica() {
    var hoje = new Date();
    var h = iso(hoje);
    var fim7 = new Date(hoje); fim7.setDate(fim7.getDate() + 7);
    var f30 = new Date(hoje); f30.setDate(f30.getDate() + 30);
    var fimMes = iso(f30);
    var n = 0;
    var am = new Date(hoje); am.setDate(am.getDate() + 1);
    var dow = hoje.getDay();
    var sexta = new Date(hoje), domingo = new Date(hoje);
    if (dow >= 1 && dow <= 4) sexta.setDate(sexta.getDate() + (5 - dow));
    else if (dow === 6) sexta = new Date(hoje);
    domingo.setDate(domingo.getDate() + ((7 - dow) % 7));
    var fsIni = iso(dow === 0 || dow >= 5 ? hoje : sexta), fsFim = iso(domingo);
    evs.forEach(function (e) {
      var d = e.dataset.date;
      var rec = !d;
      var dias = (e.dataset.days || '').split(',');
      var fim = e.dataset.end || d;
      var passou = !rec && fim < h;
      e.classList.toggle('passou', passou);
      var ok = (quando.value !== 'proximos' || !passou) &&
        (quando.value !== 'passados' || passou) &&
        (cat === 'todos' || e.dataset.cat === cat) &&
        (!bairro.value || e.dataset.bairro === bairro.value) &&
        (!gratis.checked || e.dataset.free === '1') &&
        (quando.value !== 'hoje' || (rec ? dias.indexOf(String(hoje.getDay())) !== -1 : d === h)) &&
        (quando.value !== 'amanha' || (rec ? dias.indexOf(String(am.getDay())) !== -1 : (d <= iso(am) && fim >= iso(am)))) &&
        (quando.value !== 'fimsemana' || (rec ? (dias.indexOf('5') !== -1 || dias.indexOf('6') !== -1 || dias.indexOf('0') !== -1) : (d <= fsFim && fim >= fsIni))) &&
        (!destaque || !destaque.checked || e.dataset.destaque === '1') &&
        (quando.value !== 'semana' || rec || (!passou && d <= iso(fim7))) &&
        (quando.value !== 'mes' || rec || (!passou && d <= fimMes));
      e.hidden = !ok;
      if (ok) n++;
    });
    document.querySelectorAll('.ev-group').forEach(function (g) { g.hidden = !g.querySelector('.ev:not([hidden])'); });
    vazio.hidden = n > 0;
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      chips.forEach(function (x) { x.classList.remove('on'); });
      c.classList.add('on');
      cat = c.dataset.filter;
      aplica();
    });
  });
  [bairro, quando, gratis, destaque].forEach(function (el) { if (el) el.addEventListener('change', aplica); });
  // botao Filtros: abre e fecha o painel
  var btnFiltros = document.getElementById('btn-filtros'), painelFiltros = document.getElementById('filtros-painel');
  if (btnFiltros && painelFiltros) {
    btnFiltros.addEventListener('click', function () {
      painelFiltros.hidden = !painelFiltros.hidden;
      btnFiltros.setAttribute('aria-expanded', String(!painelFiltros.hidden));
      btnFiltros.classList.toggle('on', !painelFiltros.hidden);
    });
  }
  // atalhos: Hoje, Amanha, Fim de semana, Em destaque, Gratis
  var atalhos = document.querySelectorAll('#atalhos .atalho[data-q]');
  atalhos.forEach(function (b) {
    b.addEventListener('click', function () {
      var q = b.dataset.q, ligado = b.classList.contains('on');
      atalhos.forEach(function (x) { x.classList.remove('on'); });
      quando.value = ''; gratis.checked = false; if (destaque) destaque.checked = false;
      if (!ligado) {
        b.classList.add('on');
        if (q === 'gratis') gratis.checked = true;
        else if (q === 'destaque') { if (destaque) destaque.checked = true; quando.value = 'proximos'; }
        else quando.value = q;
      }
      var lista = document.querySelector('.cal-vistas [data-v="lista"]');
      if (lista) lista.click();
      aplica();
      var alvo = document.getElementById('lista-sec'); if (alvo && alvo.scrollIntoView) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  // filtros novos: categoria (lista), contador no botao, limpar e ir para a lista quando algo e escolhido
  var selCat = document.getElementById('f-cat'), limpar = document.getElementById('f-limpar'), contador = document.getElementById('filtros-n');
  function atualizaContador() {
    var n = 0;
    if (cat !== 'todos') n++;
    if (bairro && bairro.value) n++;
    if (quando && quando.value) n++;
    if (gratis && gratis.checked) n++;
    if (destaque && destaque.checked) n++;
    if (contador) { contador.hidden = !n; contador.textContent = n; }
    if (limpar) limpar.hidden = !n;
  }
  function vaiParaLista() { var l = document.querySelector('.cal-vistas [data-v="lista"]'); if (l) l.click(); }
  if (selCat) {
    selCat.addEventListener('change', function () { var c = document.querySelector('#chips .chip[data-filter="' + selCat.value + '"]'); if (c) c.click(); });
    chips.forEach(function (c) { c.addEventListener('click', function () { selCat.value = c.dataset.filter; atualizaContador(); }); });
  }
  [bairro, quando, gratis, destaque].forEach(function (el) {
    if (el) el.addEventListener('change', function () { atualizaContador(); vaiParaLista(); });
  });
  if (limpar) limpar.addEventListener('click', function () {
    if (bairro) bairro.value = ''; if (quando) quando.value = ''; if (gratis) gratis.checked = false; if (destaque) destaque.checked = false;
    var todos = document.querySelector('#chips .chip[data-filter="todos"]'); if (todos) todos.click();
    atualizaContador(); aplica();
  });
  atualizaContador();
  // caixas de escolha com o visual do site (no lugar da lista padrao do navegador)
  var abertas = [];
  function fechaTodas() { abertas.forEach(function (f) { f(); }); }
  document.querySelectorAll('.f-campo select').forEach(function (sel) {
    if (sel.hidden) return;
    var nome = (sel.getAttribute('aria-label') || '');
    var box = document.createElement('div'); box.className = 'sel';
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sel-btn';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', nome);
    var val = document.createElement('span'); val.className = 'sel-val'; btn.appendChild(val);
    var menu = document.createElement('ul'); menu.className = 'sel-menu'; menu.setAttribute('role', 'listbox'); menu.hidden = true;
    Array.prototype.forEach.call(sel.options, function (o) {
      var li = document.createElement('li'); li.setAttribute('role', 'option'); li.tabIndex = -1;
      li.dataset.v = o.value; li.textContent = o.text; menu.appendChild(li);
    });
    sel.classList.add('sel-nativo'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    sel.parentNode.insertBefore(box, sel); box.appendChild(btn); box.appendChild(menu); box.appendChild(sel);
    function sync() {
      var o = sel.options[sel.selectedIndex]; val.textContent = o ? o.text : '';
      Array.prototype.forEach.call(menu.children, function (li) { li.setAttribute('aria-selected', li.dataset.v === sel.value ? 'true' : 'false'); });
      box.classList.toggle('mudou', sel.selectedIndex > 0);
    }
    function fecha() { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); box.classList.remove('aberta'); }
    function abre() {
      fechaTodas(); menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); box.classList.add('aberta');
      var on = menu.querySelector('[aria-selected="true"]'); if (on) { menu.scrollTop = Math.max(0, on.offsetTop - 60); }
    }
    abertas.push(fecha);
    btn.addEventListener('click', function (e) { e.stopPropagation(); if (menu.hidden) abre(); else fecha(); });
    menu.addEventListener('click', function (e) {
      var li = e.target.closest('li'); if (!li) return;
      sel.value = li.dataset.v; sync(); fecha(); sel.dispatchEvent(new Event('change', { bubbles: true })); btn.focus();
    });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); var i = sel.selectedIndex + (e.key === 'ArrowDown' ? 1 : -1);
        if (i >= 0 && i < sel.options.length) { sel.selectedIndex = i; sync(); sel.dispatchEvent(new Event('change', { bubbles: true })); }
      } else if (e.key === 'Escape') fecha();
    });
    sel.addEventListener('sync', sync); sync();
  });
  document.addEventListener('click', fechaTodas);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechaTodas(); });
  var _atual = atualizaContador;
  atualizaContador = function () { document.querySelectorAll('.f-campo select').forEach(function (x) { x.dispatchEvent(new Event('sync')); }); _atual(); };
  var pc = new URLSearchParams(location.search).get('categoria');
  if (pc) { var chip = document.querySelector('#chips .chip[data-filter="' + pc + '"]'); if (chip) chip.click(); }
  // marca os que ja aconteceram e leva para a conversa do evento
  evs.forEach(function (e) {
    var tags = e.querySelector('.ev-tags');
    if (tags && e.dataset.date && !tags.querySelector('.tag-passou')) {
      var tg = document.createElement('span'); tg.className = 'tag tag-passou'; tg.textContent = 'Já aconteceu'; tg.hidden = true; tags.appendChild(tg);
    }
    var lado = e.querySelector('.ev-side');
    if (lado && e.dataset.date && !lado.querySelector('.ev-conversa')) {
      var a = document.createElement('a'); a.className = 'ev-conversa'; a.href = '/agenda/?dia=' + e.dataset.date; a.textContent = 'Perguntas e comentários do evento';
      lado.appendChild(a);
    }
  });
  var aplicaOriginal = aplica;
  aplica = function () { aplicaOriginal(); evs.forEach(function (e) { var tg = e.querySelector('.tag-passou'); if (tg) tg.hidden = !e.classList.contains('passou'); }); };
  aplica();
})();

// cupons: filtros e copiar codigo
(function () {
  var list = document.getElementById('cp-list');
  if (!list) return;
  var itens = Array.prototype.slice.call(list.querySelectorAll('.cp'));
  var chips = document.querySelectorAll('#chips .chip');
  var bairro = document.getElementById('f-bairro');
  var vazio = document.getElementById('cp-vazio');
  var cat = 'todos';
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function aplica() {
    var h = iso(new Date());
    var n = 0;
    itens.forEach(function (c) {
      var ok = (!c.dataset.until || c.dataset.until >= h) &&
        (cat === 'todos' || c.dataset.cat === cat) &&
        (!bairro.value || c.dataset.bairro === bairro.value);
      c.hidden = !ok;
      if (ok) n++;
    });
    vazio.hidden = n > 0;
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      chips.forEach(function (x) { x.classList.remove('on'); });
      c.classList.add('on');
      cat = c.dataset.filter;
      aplica();
    });
  });
  bairro.addEventListener('change', aplica);
  list.querySelectorAll('.cp-code').forEach(function (b) {
    b.addEventListener('click', function () {
      var label = b.querySelector('small');
      if (window.VSelos) VSelos.evento('cupom');
      function ok() { label.textContent = 'Copiado'; setTimeout(function () { label.textContent = 'Copiar código'; }, 1800); }
      try {
        navigator.clipboard.writeText(b.dataset.code).then(ok, function () { label.textContent = 'Selecione e copie'; });
      } catch (e) { label.textContent = 'Selecione e copie'; }
    });
  });
  aplica();
})();

// menu do celular
(function () {
  var nav = document.getElementById('nav'), btn = document.getElementById('nav-toggle');
  if (!nav || !btn) return;
  function fecha() {
    nav.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Abrir menu');
  }
  btn.addEventListener('click', function () {
    var abre = !nav.classList.contains('open');
    nav.classList.toggle('open', abre);
    btn.setAttribute('aria-expanded', String(abre));
    btn.setAttribute('aria-label', abre ? 'Fechar menu' : 'Abrir menu');
  });
  nav.querySelectorAll('.nav-links a').forEach(function (a) { a.addEventListener('click', fecha); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecha(); });
  document.addEventListener('click', function (e) { if (!nav.contains(e.target)) fecha(); });
  window.addEventListener('resize', function () { if (window.innerWidth > 860) fecha(); });
})();

// cupons em destaque: esconde os vencidos
(function () {
  var minis = document.querySelectorAll('.cp-mini');
  if (!minis.length) return;
  var d = new Date();
  var h = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  var vis = 0;
  minis.forEach(function (m) { var u = m.dataset.until; if (u && u < h) m.hidden = true; else vis++; });
  var sec = document.getElementById('cupons-destaque');
  if (sec && !vis) sec.hidden = true;
})();

// movimento ao rolar: blocos e palavras aparecem, numeros sobem
(function () {
  var reduz = true; // site calmo: nada aparece com efeito, numeros ja prontos
  document.querySelectorAll('[data-palavras]').forEach(function (el) {
    function quebra(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var s = document.createElement('span'); s.className = 'pal'; s.textContent = p; frag.appendChild(s);
          });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1) quebra(c);
      });
    }
    quebra(el);
    var i = 0;
    el.querySelectorAll('.pal').forEach(function (s) { s.style.transitionDelay = (i++ * 70) + 'ms'; });
  });
  var alvos = document.querySelectorAll('.rv,[data-palavras],[data-contar]');
  function conta(el) {
    var alvo = +el.dataset.contar, suf = el.dataset.sufixo || '', t0 = null, dur = 1500;
    function f(t) {
      if (!t0) t0 = t;
      var k = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(alvo * (1 - Math.pow(1 - k, 3))) + suf;
      if (k < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }
  function mostra(el) { el.classList.add('in'); if (el.dataset.contar && !reduz) conta(el); }
  if (reduz || !('IntersectionObserver' in window)) { alvos.forEach(function (a) { a.classList.add('in'); }); return; }
  document.querySelectorAll('[data-contar]').forEach(function (el) { el.textContent = '0' + (el.dataset.sufixo || ''); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { mostra(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.2 });
  alvos.forEach(function (a) { io.observe(a); });
})();

// painel do Soul: a foto troca conforme a edicao aparece
(function () {
  var pin = document.querySelector('.soul-pin');
  if (!pin || !('IntersectionObserver' in window)) return;
  var eds = pin.querySelectorAll('.soul-ed');
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) {
        pin.setAttribute('data-ed', e.target.getAttribute('data-ed'));
        eds.forEach(function (x) { x.removeAttribute('data-ativa'); });
        e.target.setAttribute('data-ativa', '1');
      }
    });
  }, { rootMargin: '-40% 0px -40% 0px' });
  eds.forEach(function (x) { io.observe(x); });
  if (eds[0]) eds[0].setAttribute('data-ativa', '1');
})();

// letrao do Sobre anda devagar com a rolagem
(function () {
  var el = document.querySelector('[data-letrao]');
  if (!el || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  var sec = el.closest('.about'), pend = false;
  function atualiza() {
    pend = false;
    var r = sec.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    el.style.setProperty('--lx', (-(innerHeight - r.top) * 0.35) + 'px');
  }
  addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(atualiza); } }, { passive: true });
  atualiza();
})();


// video do topo: versao em pe no celular, deitada no computador
(function () {
  var v = document.querySelector('.hero-video[data-pc]');
  if (!v) return;
  var mq = window.matchMedia('(max-width: 760px)'), atual = '';
  function escolhe() {
    var cel = mq.matches && v.getAttribute('data-cel');
    var src = cel ? v.getAttribute('data-cel') : v.getAttribute('data-pc');
    if (src === atual) return;
    atual = src;
    if (cel && v.getAttribute('data-poster-cel')) v.setAttribute('poster', v.getAttribute('data-poster-cel'));
    v.src = src;
    v.load();
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  escolhe();
  if (mq.addEventListener) mq.addEventListener('change', escolhe);
})();


// abas do Soul: cada edicao muda o clima da secao
(function () {
  var sec = document.getElementById('soul');
  if (!sec) return;
  var abas = sec.querySelectorAll('.soul-aba'), paineis = sec.querySelectorAll('.soul-painel');
  function vai(n, foco) {
    sec.setAttribute('data-ed', n);
    abas.forEach(function (a) {
      var on = a.getAttribute('data-ed') === n;
      a.classList.toggle('on', on);
      a.setAttribute('aria-selected', on ? 'true' : 'false');
      a.tabIndex = on ? 0 : -1;
      if (on && foco) a.focus();
    });
    paineis.forEach(function (p) {
      var on = p.getAttribute('data-ed') === n;
      p.classList.toggle('on', on);
      p.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
  }
  abas.forEach(function (a) {
    a.addEventListener('click', function () { vai(a.getAttribute('data-ed')); });
    a.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') vai(a.getAttribute('data-ed') === '1' ? '2' : '1', true);
    });
  });
  vai(/edicao-2/.test(location.hash) ? '2' : '1');
})();


// fotos do Soul: setas da faixa e visualizador ampliado
(function () {
  var lb = document.getElementById('lb');
  if (!lb) return;
  var img = document.getElementById('lb-img'), baixar = document.getElementById('lb-baixar');
  var lista = [], pos = 0;
  function mostra(n) {
    pos = (n + lista.length) % lista.length;
    img.src = lista[pos]; baixar.href = lista[pos];
    baixar.setAttribute('download', lista[pos].split('/').pop());
  }
  function abre(fotos, n) { lista = fotos; lb.hidden = false; document.body.style.overflow = 'hidden'; mostra(n); }
  function fecha() { lb.hidden = true; img.src = ''; document.body.style.overflow = ''; }
  document.querySelectorAll('.sp-fotos').forEach(function (faixa) {
    var botoes = [].slice.call(faixa.querySelectorAll('.sp-foto'));
    var urls = botoes.map(function (b) { return b.getAttribute('data-g'); });
    botoes.forEach(function (b, i) { b.addEventListener('click', function () { abre(urls, i); }); });
    var wrap = faixa.parentNode;
    var pontos = document.createElement('div');
    pontos.className = 'sp-pontos';
    pontos.setAttribute('aria-hidden', 'true');
    botoes.forEach(function () { pontos.appendChild(document.createElement('span')); });
    wrap.parentNode.insertBefore(pontos, wrap.nextSibling);
    var atualiza = function () {
      var passo = botoes[0].offsetWidth + 12, max = faixa.scrollWidth - faixa.clientWidth;
      var n = max > 0 && faixa.scrollLeft >= max - 4 ? botoes.length - 1 : Math.round(faixa.scrollLeft / passo);
      for (var k = 0; k < pontos.children.length; k++) pontos.children[k].className = k === n ? 'on' : '';
    };
    faixa.addEventListener('scroll', atualiza, { passive: true });
    atualiza();
    wrap.querySelector('.sp-ant').addEventListener('click', function () { faixa.scrollBy({ left: -faixa.clientWidth * 0.8, behavior: 'auto' }); });
    wrap.querySelector('.sp-prox').addEventListener('click', function () { faixa.scrollBy({ left: faixa.clientWidth * 0.8, behavior: 'auto' }); });
  });
  lb.querySelector('.lb-x').addEventListener('click', fecha);
  lb.querySelector('.lb-a').addEventListener('click', function () { mostra(pos - 1); });
  lb.querySelector('.lb-p').addEventListener('click', function () { mostra(pos + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) fecha(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') fecha();
    if (e.key === 'ArrowLeft') mostra(pos - 1);
    if (e.key === 'ArrowRight') mostra(pos + 1);
  });
})();

// idioma: bandeirinhas no topo (Brasil e Estados Unidos). Em ingles, carrega js/i18n-en.js
(function () {
  var CHAVE = 'vivasso_lang', lang = 'pt';
  try {
    var q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'pt') localStorage.setItem(CHAVE, q);
    lang = localStorage.getItem(CHAVE) === 'en' ? 'en' : 'pt';
  } catch (e) {}
  var header = document.getElementById('nav');
  var pronto = header && header.querySelector('.lang-sw');
  if (pronto) {
    // o seletor ja vem no HTML (para nao aparecer de repente); aqui so ajustamos o idioma marcado e o clique
    pronto.setAttribute('aria-label', lang === 'en' ? 'Language' : 'Idioma');
    Array.prototype.forEach.call(pronto.querySelectorAll('.lang-btn'), function (b) {
      var on = b.getAttribute('data-l') === lang; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    });
    pronto.addEventListener('click', function (e) {
      var b = e.target.closest('.lang-btn'); if (!b || b.getAttribute('data-l') === lang) return;
      try { localStorage.setItem(CHAVE, b.getAttribute('data-l')); } catch (er) {}
      var u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.toString();
    });
  }
  if (header && !pronto) {
    var br = '<svg viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" fill="#009b3a"/><path d="M14 2.6 25 10 14 17.4 3 10z" fill="#ffdf00"/><circle cx="14" cy="10" r="4.2" fill="#002776"/></svg>';
    var us = '<svg viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" fill="#fff"/>';
    for (var i = 0; i < 7; i++) us += '<rect y="' + (i * 3.077).toFixed(2) + '" width="28" height="1.54" fill="#b22234"/>';
    us += '<rect width="12" height="10.8" fill="#3c3b6e"/></svg>';
    var box = document.createElement('div');
    box.className = 'lang-sw'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', lang === 'en' ? 'Language' : 'Idioma');
    box.innerHTML = '<button type="button" class="lang-btn' + (lang === 'pt' ? ' on' : '') + '" data-l="pt" aria-label="Português" title="Português" aria-pressed="' + (lang === 'pt') + '">' + br + '</button>' +
      '<button type="button" class="lang-btn' + (lang === 'en' ? ' on' : '') + '" data-l="en" aria-label="English" title="English" aria-pressed="' + (lang === 'en') + '">' + us + '</button>';
    header.appendChild(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.lang-btn'); if (!b || b.getAttribute('data-l') === lang) return;
      try { localStorage.setItem(CHAVE, b.getAttribute('data-l')); } catch (er) {}
      var u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.toString();
    });
  }
  document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
  if (lang === 'en') {
    var me = document.currentScript, v = me && /[?&]v=([\w]+)/.exec(me.src);
    var s = document.createElement('script');
    s.src = '/js/i18n-en.js' + (v ? '?v=' + v[1] : '');
    document.head.appendChild(s);
  }
})();

// Medida do menu de cima, para a barra fixa do calendario ficar logo abaixo dele.
(function () {
  var nav = document.getElementById('nav');
  if (!nav || !document.getElementById('barra-agenda')) return;
  var poe = function () { document.documentElement.style.setProperty('--nav-h', (nav.getBoundingClientRect().height).toFixed(2) + 'px'); };
  poe(); window.addEventListener('resize', poe); window.addEventListener('load', poe);
  if (window.ResizeObserver) new ResizeObserver(poe).observe(nav);
})();


/* Marcas participantes do Soul: faixa que anda sozinha, pode ser arrastada; clicar numa marca abre todas */
(function () {
  var linhas = document.querySelectorAll('.sp-marcas-linha');
  if (!linhas.length) return;
  var modal = null;
  function abre(trilho, alvo) {
    if (!modal) {
      modal = document.createElement('div'); modal.className = 'mm-fundo'; modal.hidden = true;
      modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
      modal.innerHTML = '<div class="mm-caixa"><button type="button" class="mm-x" aria-label="Fechar">×</button><h3></h3><div class="mm-grade"></div></div>';
      document.body.appendChild(modal);
      var fecha = function () { modal.hidden = true; document.body.style.overflow = ''; };
      modal.addEventListener('click', function (e) { if (e.target === modal || e.target.className === 'mm-x') fecha(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) fecha(); });
    }
    modal.querySelector('h3').textContent = (trilho.parentNode.getAttribute('data-titulo')) || 'Marcas participantes desta edição';
    var grade = modal.querySelector('.mm-grade'); grade.innerHTML = '';
    var raiz = trilho.closest('.sr-marcas, .soul-marcas, section') || document;
    var fontes = raiz.querySelectorAll('.sp-marcas-trilho');
    if (!fontes.length) fontes = [trilho];
    Array.prototype.forEach.call(fontes, function (t) {
      t.querySelectorAll('span:not([aria-hidden])').forEach(function (s) {
        var c = document.createElement('span');
        c.appendChild(s.querySelector('img').cloneNode(true));
        var h = s.getAttribute('data-ig');
        if (h) { var a = document.createElement('a'); a.href = 'https://www.instagram.com/' + h + '/'; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = '@' + h.replace(/[^a-z0-9._]/gi, '').replace(/([_.])/g, '$1<wbr>'); c.appendChild(a); }
        grade.appendChild(c);
      });
    });
    modal.hidden = false; document.body.style.overflow = 'hidden';
  }
  function tx(el) {
    var m = getComputedStyle(el).transform.match(/matrix\(([^)]+)\)/);
    return m ? (parseFloat(m[1].split(',')[4]) || 0) : 0;
  }
  linhas.forEach(function (linha) {
    var tr = linha.firstElementChild;
    var dur = parseFloat(getComputedStyle(tr).animationDuration) || 40;
    var arrasta = false, moveu = false, x0 = 0, t0 = 0, meio = 0;
    function down(x) {
      arrasta = true; moveu = false; meio = tr.scrollWidth / 2; t0 = tx(tr); x0 = x;
      tr.style.animation = 'none'; tr.style.transform = 'translateX(' + t0 + 'px)'; tr.classList.add('dragging');
    }
    function move(x) {
      if (!arrasta) return;
      var d = x - x0; if (Math.abs(d) > 4) moveu = true;
      var n = t0 + d;
      if (meio > 0) { while (n <= -meio) n += meio; while (n > 0) n -= meio; }
      tr.style.transform = 'translateX(' + n + 'px)';
    }
    function up() {
      if (!arrasta) return; arrasta = false; tr.classList.remove('dragging');
      var inv = linha.classList.contains('inversa'), c = tx(tr), t = meio > 0 ? (inv ? dur * (c / meio + 1) : dur * (-c / meio)) : 0;
      t = ((t % dur) + dur) % dur;
      tr.style.transform = ''; tr.style.animation = ''; tr.style.animationDelay = '-' + t + 's';
    }
    tr.addEventListener('mousedown', function (e) { down(e.clientX); e.preventDefault(); });
    window.addEventListener('mousemove', function (e) { move(e.clientX); });
    window.addEventListener('mouseup', up);
    tr.addEventListener('touchstart', function (e) { down(e.touches[0].clientX); }, { passive: true });
    tr.addEventListener('touchmove', function (e) { move(e.touches[0].clientX); }, { passive: true });
    tr.addEventListener('touchend', up);
    tr.addEventListener('click', function (e) {
      if (moveu) { moveu = false; return; }
      var s = e.target.closest('span');
      abre(tr, s && s.hasAttribute('aria-hidden') ? null : s);
    });
  });
})();

// avaliacoes do Google: carrossel que se arrasta com o mouse e tem setas
(function () {
  document.querySelectorAll('.depo-carrossel').forEach(function (car) {
    var tr = car.querySelector('.depo-trilho');
    if (!tr) return;
    var baixo = false, moveu = false, x0 = 0, s0 = 0;
    tr.addEventListener('mousedown', function (e) { baixo = true; moveu = false; x0 = e.clientX; s0 = tr.scrollLeft; });
    window.addEventListener('mousemove', function (e) {
      if (!baixo) return;
      var d = e.clientX - x0;
      if (Math.abs(d) > 4) { moveu = true; tr.classList.add('arrasta'); }
      if (moveu) tr.scrollLeft = s0 - d;
    });
    window.addEventListener('mouseup', function () { baixo = false; tr.classList.remove('arrasta'); });
    tr.addEventListener('click', function (e) { if (moveu) { e.preventDefault(); e.stopPropagation(); moveu = false; } }, true);
    var passo = function () { return Math.max(tr.clientWidth * 0.8, 300); };
    var a = car.querySelector('.depo-ant'), p = car.querySelector('.depo-prox');
    if (a) a.addEventListener('click', function () { tr.scrollBy({ left: -passo(), behavior: 'smooth' }); });
    if (p) p.addEventListener('click', function () { tr.scrollBy({ left: passo(), behavior: 'smooth' }); });
  });
})();

// "um mes atras", "2 meses atras"...: o tempo das avaliacoes do Google acompanha o calendario
(function () {
  document.querySelectorAll('.g-tempo[data-desde]').forEach(function (el) {
    var d = new Date(el.getAttribute('data-desde') + 'T12:00:00'), h = new Date();
    var m = (h.getFullYear() - d.getFullYear()) * 12 + (h.getMonth() - d.getMonth()) - (h.getDate() < d.getDate() ? 1 : 0);
    var pre = el.getAttribute('data-prefixo') || '', t, en = document.documentElement.lang === 'en';
    if (m < 1) t = en ? 'a few days ago' : 'há poucos dias';
    else if (m === 1) t = en ? 'a month ago' : 'um mês atrás';
    else if (m < 12) t = en ? m + ' months ago' : m + ' meses atrás';
    else { var a = Math.floor(m / 12); t = en ? (a === 1 ? 'a year ago' : a + ' years ago') : (a === 1 ? 'um ano atrás' : a + ' anos atrás'); }
    pre = pre ? (en ? 'Edited ' : 'Editado ') : '';
    el.textContent = pre + t;
  });
})();


// home: bolinhas sob a faixa de fotos do Soul (so aparecem no celular), como no carrossel do Instagram
(function () {
  var faixa = document.querySelector('.sr-fotos');
  if (!faixa) return;
  var fotos = faixa.querySelectorAll('.sr-foto');
  var pontos = document.createElement('div');
  pontos.className = 'sr-pontos';
  pontos.setAttribute('aria-hidden', 'true');
  for (var i = 0; i < fotos.length; i++) pontos.appendChild(document.createElement('span'));
  faixa.parentNode.insertBefore(pontos, faixa.nextSibling);
  var bolas = pontos.children;
  function atualiza() {
    var f = fotos[0], passo = f.offsetWidth + 12;
    var max = faixa.scrollWidth - faixa.clientWidth;
    var n = max > 0 && faixa.scrollLeft >= max - 4 ? fotos.length - 1 : Math.round(faixa.scrollLeft / passo);
    for (var k = 0; k < bolas.length; k++) bolas[k].className = k === n ? 'on' : '';
  }
  faixa.addEventListener('scroll', atualiza, { passive: true });
  atualiza();
})();

// sem zoom: nem com os dedos (celular) nem com Ctrl + rolagem ou Ctrl + / - (computador)
(function () {
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) {
    document.addEventListener(n, function (e) { e.preventDefault(); });
  });
  document.addEventListener('wheel', function (e) { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '-' || e.key === '=' || e.key === '0' || e.key === '_')) e.preventDefault();
  });
})();

// atalho "Cadastre-se" do topo da home: abre o mesmo cadastro do menu
(function () {
  var a = document.querySelector('[data-abre-entrar]');
  if (!a) return;
  a.addEventListener('click', function (e) {
    var b = document.querySelector('#conta-nav .nav-entrar');
    if (!b) return;
    e.preventDefault(); b.click();
  });
})();

// home: foto do Soul abre grande, com o link para a edicao dentro dela
(function () {
  var lb = document.getElementById('lb-home');
  if (!lb) return;
  var img = document.getElementById('lbh-img'), ver = document.getElementById('lbh-ver');
  var fotos = [].slice.call(document.querySelectorAll('.sr-foto')), pos = 0;
  function mostra(n) {
    pos = (n + fotos.length) % fotos.length;
    img.src = fotos[pos].getAttribute('data-g');
    ver.href = '/soul/#edicao-' + fotos[pos].getAttribute('data-ed');
  }
  function fecha() { lb.hidden = true; img.src = ''; document.body.style.overflow = ''; }
  fotos.forEach(function (f, i) { f.addEventListener('click', function () { lb.hidden = false; document.body.style.overflow = 'hidden'; mostra(i); }); });
  lb.querySelector('.lb-x').addEventListener('click', fecha);
  lb.querySelector('.lb-a').addEventListener('click', function () { mostra(pos - 1); });
  lb.querySelector('.lb-p').addEventListener('click', function () { mostra(pos + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) fecha(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') fecha();
    if (e.key === 'ArrowLeft') mostra(pos - 1);
    if (e.key === 'ArrowRight') mostra(pos + 1);
  });
})();


// avaliacoes do Google: bolinhas embaixo mostram que da para passar para o lado
(function () {
  var car = document.querySelector('.depo-carrossel'), tr = car && car.querySelector('.depo-trilho');
  if (!tr) return;
  var cards = tr.querySelectorAll('.depo-card');
  if (cards.length < 2) return;
  var pontos = document.createElement('div');
  pontos.className = 'depo-pontos'; pontos.setAttribute('aria-hidden', 'true');
  for (var i = 0; i < cards.length; i++) pontos.appendChild(document.createElement('span'));
  car.parentNode.insertBefore(pontos, car.nextSibling);
  var bolas = pontos.children;
  function atualiza() {
    var max = tr.scrollWidth - tr.clientWidth;
    pontos.style.display = max > 8 ? '' : 'none';
    var n = 0, melhor = 1e9;
    for (var k = 0; k < cards.length; k++) {
      var d = Math.abs(cards[k].offsetLeft - tr.offsetLeft - tr.scrollLeft - parseFloat(getComputedStyle(tr).paddingLeft || 0));
      if (d < melhor) { melhor = d; n = k; }
    }
    if (max > 0 && tr.scrollLeft >= max - 4) n = cards.length - 1;
    for (var j = 0; j < bolas.length; j++) bolas[j].className = j === n ? 'on' : '';
  }
  tr.addEventListener('scroll', atualiza, { passive: true });
  window.addEventListener('resize', atualiza);
  window.addEventListener('load', atualiza);
  atualiza();
})();
