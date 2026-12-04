// Calendario da Vivasso: visoes de mes, semana, ano e lista. Mini calendario na pagina inicial.
(function () {
  var dados = document.getElementById('eventos-json');
  if (!dados) return;
  var EV = [];
  try { EV = JSON.parse(dados.textContent); } catch (e) { return; }

  var MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var DS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var DSL = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  var CATN = { movimento: 'Bem-estar', mente: 'Mente e emoção', 'comer-bem': 'Gastronomia', passeios: 'Palco e Música', encontros: 'Feiras e Família' };

  // ---- recomendados para a pessoa (com base nas respostas do questionario)
  var G = window.__gostos || null;
  var redesenha = function () {};
  function ehRec(e) {
    if (!G || !e || !e.c) return false;
    if (!((G.cats || []).indexOf(e.c) >= 0)) return false;
    if (!(e.w && e.w.length) && (e.e || e.d) < HJ) return false;
    if (G.preco === 'gratis' && !/^gr/i.test(e.p || '')) return false;
    return true;
  }
  function algumRec(lista) { for (var i = 0; i < lista.length; i++) if (ehRec(lista[i])) return true; return false; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  var hoje = new Date(); hoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  var HJ = ymd(hoje);
  var filtro = 'todos';
  var LIM = ymd(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 90));

  // filtros do painel (Gratis, Em destaque, Bairro, Quando): valem tambem para o calendario
  function passaPainel(e, s) {
    var g = document.getElementById('f-gratis'), dt = document.getElementById('f-destaque'), b = document.getElementById('f-bairro'), q = document.getElementById('f-quando');
    if (g && g.checked && !/^gr/i.test(e.p || '')) return false;
    if (dt && dt.checked && !e.h) return false;
    if (b && b.value && e.b !== b.value) return false;
    var v = q ? q.value : '';
    if (!v) return true;
    var dow = hoje.getDay();
    var mais = function (n) { return ymd(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + n)); };
    if (v === 'hoje') return s === HJ;
    if (v === 'amanha') return s === mais(1);
    if (v === 'fimsemana') { var ini = (dow === 0 || dow >= 5) ? HJ : mais(5 - dow), fim = mais((7 - dow) % 7); return s >= ini && s <= fim; }
    if (v === 'semana') return s >= HJ && s <= mais(7);
    if (v === 'mes') return s >= HJ && s <= mais(30);
    if (v === 'proximos') return s >= HJ;
    if (v === 'passados') return s < HJ;
    return true;
  }

  function noDia(d, semFiltro) {
    var s = ymd(d), w = d.getDay();
    return EV.filter(function (e) {
      if (!semFiltro && filtro !== 'todos' && e.c !== filtro) return false;
      if (!semFiltro && !passaPainel(e, s)) return false;
      if (e.w && e.w.length) return s >= HJ && s <= LIM && e.w.indexOf(w) > -1;
      if (!e.d) return false;
      return s >= e.d && s <= (e.e || e.d);
    }).sort(function (a, b) { return (a.q || '').localeCompare(b.q || ''); });
  }

  function fotoHtml(e) {
    if (!e.f) return '';
    return '<figure class="cal-foto"><img src="' + esc(e.f) + '" alt="" loading="lazy">' + (e.fc ? '<small class="ev-credito">' + esc(e.fc) + '</small>' : '') + '</figure>';
  }

  // ---------------------------------------------------------------- calendario do celular, mapa e mais informacoes
  function ehSemanal(e) { return !!(e.w && e.w.length); }
  function dataDoEvento(e) {
    if (!ehSemanal(e)) return e.d || null;
    for (var i = 0; i < 14; i++) {
      var dd = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i);
      if (e.w.indexOf(dd.getDay()) > -1) return ymd(dd);
    }
    return null;
  }
  function horas(e) {
    var r = /(\d{1,2})h(\d{2})?/g, m, out = [];
    while ((m = r.exec(e.q || '')) && out.length < 2) out.push([+m[1], +(m[2] || 0)]);
    return out;
  }
  function utc(dataIso, hh, mm) {
    var p = dataIso.split('-'), t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], hh + 3, mm));
    return t.getUTCFullYear() + pad(t.getUTCMonth() + 1) + pad(t.getUTCDate()) + 'T' + pad(t.getUTCHours()) + pad(t.getUTCMinutes()) + '00Z';
  }
  function diaSimples(dataIso, add) {
    var p = dataIso.split('-'), t = new Date(+p[0], +p[1] - 1, +p[2] + (add || 0));
    return t.getFullYear() + pad(t.getMonth() + 1) + pad(t.getDate());
  }
  function periodo(e) {
    var d = dataDoEvento(e); if (!d) return null;
    var h = horas(e);
    if (h.length) {
      var ini = utc(d, h[0][0], h[0][1]);
      var fim = h[1] ? utc(d, h[1][0], h[1][1]) : utc(d, h[0][0] + 2, h[0][1]);
      return { ini: ini, fim: fim, tudo: false };
    }
    var f = ehSemanal(e) ? d : (e.e || d);
    return { ini: diaSimples(d, 0), fim: diaSimples(f, 1), tudo: true };
  }
  function lugar(e) { return e.a ? e.a + ', Fortaleza, CE' : [e.l, e.b, 'Fortaleza, CE'].filter(Boolean).join(', '); }
  // deixa clicavel: site, e-mail, Instagram (@perfil) e telefone. Recebe texto ja escapado.
  function linkify(s) {
    return String(s).replace(/(https?:\/\/[^\s<]*[^\s<.,;)])|([\w.+-]+@[\w-]+\.[\w.-]*\w)|(^|[\s(,;])@([A-Za-z0-9_.]*[A-Za-z0-9_])|(\(\d{2}\)\s?\d{4,5}[-.]\d{4})/g, function (m, url, mail, pre, perfil, tel) {
      if (url) return '<a href="' + url + '" target="_blank" rel="noopener">' + url.replace(/^https?:\/\/(www\.)?/, '') + '</a>';
      if (mail) return '<a href="mailto:' + mail + '">' + mail + '</a>';
      if (perfil) return pre + '<a href="https://www.instagram.com/' + perfil + '" target="_blank" rel="noopener">@' + perfil + '</a>';
      if (tel) return '<a href="tel:+55' + tel.replace(/\D/g, '') + '">' + tel + '</a>';
      return m;
    });
  }
  // um botao so: iPhone e Mac abrem o app Calendario; os demais abrem o Google Agenda
  var APPLE = /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent || '');
  function detalhes(e) {
    var t = [];
    if (e.n) t.push(e.n);
    if (e.p) t.push('Valor: ' + e.p);
    if (e.u) t.push('Mais informações: ' + e.u);
    t.push('Salvo pelo calendário da Vivasso: https://vivasso.com.br/agenda/');
    return t.join('\n\n');
  }
  function linkGoogle(e) {
    var p = periodo(e); if (!p) return '';
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.t) +
      '&dates=' + p.ini + '/' + p.fim + '&details=' + encodeURIComponent(detalhes(e)) + '&location=' + encodeURIComponent(lugar(e));
  }
  function linkIcs(e) {
    var p = periodo(e); if (!p) return '';
    var esc2 = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;'); };
    var l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vivasso//Calendario//PT', 'BEGIN:VEVENT', 'UID:' + (e.i || e.t) + '@vivasso.com.br',
      'DTSTAMP:' + utc(HJ, 0, 0)];
    if (p.tudo) { l.push('DTSTART;VALUE=DATE:' + p.ini, 'DTEND;VALUE=DATE:' + p.fim); } else { l.push('DTSTART:' + p.ini, 'DTEND:' + p.fim); }
    l.push('SUMMARY:' + esc2(e.t), 'LOCATION:' + esc2(lugar(e)), 'DESCRIPTION:' + esc2(detalhes(e)), 'END:VEVENT', 'END:VCALENDAR');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(l.join('\r\n'));
  }
  function linkMapa(e) { return (e.a || e.l || e.b) ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lugar(e)) : ''; }
  function contagemOrg(e) {
    if (!e.o) return 0;
    return EV.filter(function (x) { return x.o === e.o; }).length;
  }
  var ICO = function (d) { return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var I_AGENDA = ICO('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17M12 13v5M9.5 15.5h5"/>');
  var I_PINO = ICO('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>');
  var I_ROTA = ICO('<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5"/>');
  function icone(href, extra, svg, rotulo) {
    var curto = /agenda/i.test(rotulo) ? 'Agenda' : /chegar/i.test(rotulo) ? 'Como chegar' : 'Percurso';
    return '<a class="ev-ico" href="' + esc(href) + '"' + extra + ' title="' + esc(rotulo) + '" aria-label="' + esc(rotulo) + '">' + svg + '<span class="ico-t">' + curto + '</span></a>';
  }
  function acoes(e) {
    var passou = !ehSemanal(e) && (e.e || e.d) < HJ;
    var h = '';
    if (!passou) {
      var g = linkGoogle(e), ics = linkIcs(e);
      if (APPLE && ics) h += icone(ics, ' download="' + esc((e.i || 'evento') + '.ics') + '"', I_AGENDA, 'Adicionar à minha agenda');
      else if (g) h += icone(g, ' target="_blank" rel="noopener"', I_AGENDA, 'Adicionar à minha agenda');
    }
    var m = linkMapa(e);
    if (m) h += icone(m, ' target="_blank" rel="noopener"', I_PINO, 'Como chegar');
    if (e.pc) {
      e.pc.split('|').forEach(function (p) {
        p = p.trim(); var ig = p.indexOf('=http'), rot = ig > -1 ? p.slice(0, ig).trim() : '', url = ig > -1 ? p.slice(ig + 1) : p;
        if (/^https?:/.test(url)) h += icone(url, ' target="_blank" rel="noopener"', I_ROTA, 'Percurso' + (rot ? ' ' + rot : ''));
      });
    }
    var end = e.a && !passou ? '<p class="ev-end">' + esc(e.a) + '</p>' : '';
    return h ? end + '<div class="ev-acoes">' + h + '</div>' : '';
  }
  function maisInfo(e) {
    if (!e.o && !e.k) return '';
    var n = contagemOrg(e), l = '';
    if (e.o) l += '<li><b>Organização:</b> ' + esc(e.o) + (n > 1 ? ' · ' + n + ' eventos aqui no calendário' : '') + '</li>';
    if (e.k) {
      var kt = /produtor/i.test(e.k) && e.u ? '<a href="' + esc(e.u) + '" target="_blank" rel="noopener">' + esc(e.k) + '</a>' : linkify(esc(e.k));
      l += '<li><b>Contato:</b> ' + kt + '</li>';
    }
    return '<details class="ev-mais"><summary>Mais informações</summary><ul>' + l + '</ul></details>';
  }

  function cartao(e) {
    var meta = '';
    if (e.l || e.b) meta += '<li>' + esc([e.l, e.b].filter(Boolean).join(' · ')) + '</li>';
    if (e.q) meta += '<li>' + esc(e.q) + '</li>';
    var link = e.u ? '<a class="ev-btn" href="' + esc(e.u) + '" target="_blank" rel="noopener">' + esc(e.t2 || 'Ver detalhes') + '</a>' : '';
    var passou = !(e.w && e.w.length) && (e.e || e.d) < HJ;
    var cls = /^gr/i.test(e.p || '') ? ' free' : (/esgot/i.test(e.p || '') ? ' esgotado' : '');
    var preco = e.p && !passou ? '<span class="ev-price' + cls + '">' + esc(e.p) + '</span>' : '';
    var rec = ehRec(e);
    return '<article class="cal-card c-' + esc(e.c) + (rec ? ' rec' : '') + '"' + (e.i ? ' data-evento="' + esc(e.i) + '"' : '') + (e.s ? ' data-serie="' + esc(e.s) + '"' : '') + ((e.w && e.w.length) ? '' : ' data-fim="' + esc(e.e || e.d || '') + '"') + '><div class="cal-card-corpo">' + fotoHtml(e) + (link ? link.replace('class="ev-btn"', 'class="ev-btn ev-btn-cel"') : '') +
      (rec ? '<span class="tag tag-rec">★ Recomendado para você</span> ' : '') + '<span class="tag cat-' + esc(e.c) + '">' + esc(CATN[e.c] || e.c) + '</span>' + preco + (!(e.w && e.w.length) && (e.e || e.d) < HJ ? ' <span class="tag tag-passou">Já aconteceu</span>' : '') +
      '<h3>' + esc(e.t) + '</h3>' + (meta ? '<ul class="cal-meta">' + meta + '</ul>' : '') +
      (e.n ? '<p class="cal-nota">' + linkify(esc(e.n)) + '</p>' : '') + acoes(e) + maisInfo(e) + '</div>' +
      '<div class="cal-card-lado">' + link + '</div></article>';
  }

  // cartoes da lista (feitos no build): acrescenta as acoes e as informacoes extras
  Array.prototype.forEach.call(document.querySelectorAll('#ev-list .ev[data-id]'), function (art) {
    var id = art.getAttribute('data-id'), e = null;
    for (var i = 0; i < EV.length; i++) { if (EV[i].i === id) { e = EV[i]; break; } }
    if (!e) return;
    var corpo = art.querySelector('.ev-body');
    if (corpo) corpo.insertAdjacentHTML('beforeend', acoes(e) + maisInfo(e));
    art.__ev = e;
    var nota = art.querySelector('.ev-note');
    if (nota) nota.innerHTML = linkify(esc(nota.textContent));
  });

  function marcaLista() {
    Array.prototype.forEach.call(document.querySelectorAll('#ev-list .ev[data-id]'), function (art) {
      var e = art.__ev, r = !!e && ehRec(e);
      art.classList.toggle('rec', r);
      var tag = art.querySelector('.tag-rec');
      if (r && !tag) { var corpo = art.querySelector('.ev-body'); if (corpo) corpo.insertAdjacentHTML('afterbegin', '<span class="tag tag-rec">★ Recomendado para você</span> '); }
      if (!r && tag) tag.remove();
    });
  }
  document.addEventListener('vivasso:gostos', function (ev) { G = ev.detail || null; marcaLista(); redesenha(); });
  marcaLista();

  // ---------------------------------------------------------------- pagina do calendario
  var raiz = document.getElementById('cal');
  if (raiz) {
    var vista = 'mes', cur = new Date(hoje.getFullYear(), hoje.getMonth(), 1), sel = HJ, modo = 'resto';
    var q = location.search.match(/dia=(\d{4}-\d{2}-\d{2})/);
    var qe = location.search.match(/[?&]evento=([a-z0-9-]+)/);
    if (!q && qe) { for (var ie = 0; ie < EV.length; ie++) { if (EV[ie].i === qe[1]) { q = [0, EV[ie].d ? (EV[ie].d < HJ && (EV[ie].e || EV[ie].d) >= HJ ? HJ : EV[ie].d) : HJ]; break; } } }
    if (q) { modo = 'dia'; sel = q[1]; var dq = parse(sel); cur = new Date(dq.getFullYear(), dq.getMonth(), 1); }
    if (/vista=lista/.test(location.search)) vista = 'lista';
    var listaSec = document.getElementById('lista-sec');
    var filtrosLista = document.querySelector('.agenda-filters');

    raiz.innerHTML =
      '<div class="cal-barra">' +
        '<div class="cal-vistas" role="tablist" aria-label="Tipo de visão">' +
          '<button type="button" data-v="mes">Mês</button><button type="button" data-v="semana">Semana</button>' +
          '<button type="button" data-v="ano">Ano</button><button type="button" data-v="lista">Lista</button></div>' +
        '<div class="cal-nav"><button type="button" id="cal-ant" aria-label="Anterior">‹</button>' +
          '<button type="button" id="cal-hoje">Hoje</button><button type="button" id="cal-prox" aria-label="Próximo">›</button></div>' +
        '<h2 class="cal-titulo" id="cal-titulo" aria-live="polite"></h2></div>' +
      '<div id="cal-grade"></div><div id="cal-dia" aria-live="polite"></div>';

    var grade = document.getElementById('cal-grade'), painel = document.getElementById('cal-dia'), titulo = document.getElementById('cal-titulo');

    function chips(lista, max) {
      var h = '';
      lista.slice(0, max).forEach(function (e) { var r = ehRec(e); h += '<span class="cal-chip c-' + esc(e.c) + (r ? ' rec' : '') + '">' + (r ? '<b class="estrela" aria-hidden="true">★</b> ' : '') + esc(e.t) + (r ? '<span class="sr-only"> (recomendado para você)</span>' : '') + '</span>'; });
      if (lista.length > max) h += '<span class="cal-mais">+' + (lista.length - max) + '</span>';
      return h;
    }
    function celula(d, extra) {
      var s = ymd(d), ev = noDia(d), cls = 'cal-dia';
      if (s === HJ) cls += ' hoje'; if (s < HJ) cls += ' passado'; if (s === sel && (modo === 'dia' || vista !== 'mes')) cls += ' sel'; if (ev.length) cls += ' tem'; if (algumRec(ev)) cls += ' tem-rec';
      return '<button type="button" class="' + cls + '" data-d="' + s + '"><span class="cal-num">' + d.getDate() + '</span>' + (extra ? extra(ev) : chips(ev, 3)) + '</button>';
    }

    function desenhaMes() {
      var y = cur.getFullYear(), m = cur.getMonth(), off = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate();
      titulo.textContent = cap(MES[m]) + ' de ' + y;
      var h = '<div class="cal-mes">';
      DS.forEach(function (d) { h += '<div class="cal-cab">' + d + '</div>'; });
      for (var i = 0; i < off; i++) h += '<div class="cal-vazio"></div>';
      for (var d = 1; d <= n; d++) h += celula(new Date(y, m, d));
      h += '</div>';
      grade.innerHTML = h;
    }

    function inicioSemana(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay()); }
    function desenhaSemana() {
      var ini = inicioSemana(parse(sel)), fim = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + 6);
      titulo.textContent = ini.getDate() + ' ' + MES[ini.getMonth()].slice(0, 3) + ' a ' + fim.getDate() + ' ' + MES[fim.getMonth()].slice(0, 3) + ' de ' + fim.getFullYear();
      var h = '<div class="cal-sem">';
      for (var i = 0; i < 7; i++) {
        var d = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + i), s = ymd(d), ev = noDia(d);
        var cls = 'cal-sem-dia' + (s === HJ ? ' hoje' : '') + (s === sel ? ' sel' : '') + (s < HJ ? ' passado' : '');
        h += '<button type="button" class="' + cls + '" data-d="' + s + '"><span class="cal-sem-cab">' + DS[i] + '<b>' + d.getDate() + '</b></span>';
        h += ev.length ? chips(ev, 6) : '<span class="cal-livre">Livre</span>';
        h += '</button>';
      }
      grade.innerHTML = h + '</div>';
    }

    function desenhaAno() {
      var y = cur.getFullYear();
      titulo.textContent = y;
      var h = '<div class="cal-ano">';
      for (var m = 0; m < 12; m++) {
        var off = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate();
        h += '<div class="cal-ano-mes"><button type="button" class="cal-ano-nome" data-m="' + m + '">' + cap(MES[m]) + '</button><div class="cal-mini">';
        DS.forEach(function (d) { h += '<i>' + d.charAt(0) + '</i>'; });
        for (var i = 0; i < off; i++) h += '<span></span>';
        for (var d = 1; d <= n; d++) {
          var dt = new Date(y, m, d), s = ymd(dt), ev = noDia(dt);
          h += '<button type="button" class="' + (ev.length ? 'tem ' : '') + (algumRec(ev) ? 'rec ' : '') + (s === HJ ? 'hoje' : '') + '" data-d="' + s + '" aria-label="' + d + ' de ' + MES[m] + '">' + d + '</button>';
        }
        h += '</div></div>';
      }
      grade.innerHTML = h + '</div>';
    }

    function desenhaPainel() {
      if (vista === 'ano' || vista === 'lista') { painel.innerHTML = ''; return; }
      if (vista === 'mes' && modo === 'resto') {
        var y0 = cur.getFullYear(), m0 = cur.getMonth(), n0 = new Date(y0, m0 + 1, 0).getDate();
        var ehAtual = y0 === hoje.getFullYear() && m0 === hoje.getMonth();
        var d1 = ehAtual ? hoje.getDate() : 1, visto = [], hh = '';
        hh = '<h3 class="cal-dia-titulo">' + (ehAtual ? 'A partir de ' + d1 + ' de ' + MES[m0] : 'Eventos de ' + MES[m0]) + '</h3>';
        var achou = false;
        for (var dd0 = d1; dd0 <= n0; dd0++) {
          var dia0 = new Date(y0, m0, dd0), novos = noDia(dia0).filter(function (e) { return visto.indexOf(e) < 0; });
          if (!novos.length) continue;
          novos.forEach(function (e) { visto.push(e); });
          achou = true;
          hh += '<h4 class="cal-dia-sub">' + cap(DSL[dia0.getDay()]) + ', ' + dd0 + ' de ' + MES[m0] + '</h4>' + novos.map(cartao).join('');
        }
        if (!achou) hh += '<p class="cal-vazio-msg">Nenhum evento no resto deste mês. Veja o próximo mês nas setas acima.</p>';
        painel.innerHTML = hh; return;
      }
      var d = parse(sel), ev = noDia(d);
      var h = '<h3 class="cal-dia-titulo">' + cap(DSL[d.getDay()]) + ', ' + d.getDate() + ' de ' + MES[d.getMonth()] + '</h3>';
      h += ev.length ? ev.map(cartao).join('') : '<p class="cal-vazio-msg">Nenhum evento neste dia. Toque em outro dia para ver o que está rolando.</p>';
      painel.innerHTML = h;
    }

    function desenha() {
      var el = raiz.querySelectorAll('.cal-vistas button');
      Array.prototype.forEach.call(el, function (b) { b.classList.toggle('on', b.getAttribute('data-v') === vista); });
      var lista = vista === 'lista';
      grade.hidden = lista; painel.hidden = lista;
      raiz.querySelector('.cal-nav').hidden = lista;
      titulo.hidden = lista;
      if (listaSec) listaSec.hidden = !lista;
      if (filtrosLista) filtrosLista.hidden = !lista;
      if (vista === 'mes') desenhaMes();
      else if (vista === 'semana') desenhaSemana();
      else if (vista === 'ano') desenhaAno();
      desenhaPainel();
    }

    raiz.addEventListener('click', function (e) {
      var v = e.target.closest('[data-v]'); if (v && v.parentNode.classList.contains('cal-vistas')) { vista = v.getAttribute('data-v'); if (vista === 'semana') { /* semana segue o dia selecionado */ } desenha(); return; }
      var nm = e.target.closest('.cal-ano-nome'); if (nm) { cur = new Date(cur.getFullYear(), +nm.getAttribute('data-m'), 1); sel = ymd(cur); modo = 'resto'; vista = 'mes'; desenha(); return; }
      var dia = e.target.closest('[data-d]');
      if (dia && !dia.classList.contains('cal-vistas')) {
        var novoSel = dia.getAttribute('data-d');
        if (vista === 'mes' && modo === 'dia' && novoSel === sel) modo = 'resto'; else modo = 'dia';
        sel = novoSel; var dd = parse(sel);
        if (vista === 'ano') { cur = new Date(dd.getFullYear(), dd.getMonth(), 1); vista = 'mes'; }
        else if (vista === 'mes' && (dd.getMonth() !== cur.getMonth())) cur = new Date(dd.getFullYear(), dd.getMonth(), 1);
        desenha();
        if (vista !== 'ano') painel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }
      if (e.target.id === 'cal-ant' || e.target.id === 'cal-prox') {
        var s = e.target.id === 'cal-prox' ? 1 : -1;
        if (vista === 'mes') { cur = new Date(cur.getFullYear(), cur.getMonth() + s, 1); sel = ymd(cur); modo = 'resto'; }
        else if (vista === 'semana') { var d2 = parse(sel); sel = ymd(new Date(d2.getFullYear(), d2.getMonth(), d2.getDate() + 7 * s)); cur = new Date(parse(sel).getFullYear(), parse(sel).getMonth(), 1); }
        else if (vista === 'ano') { cur = new Date(cur.getFullYear() + s, 0, 1); sel = ymd(cur); }
        desenha(); return;
      }
      if (e.target.id === 'cal-hoje') { cur = new Date(hoje.getFullYear(), hoje.getMonth(), 1); sel = HJ; modo = 'resto'; desenha(); }
    });

    Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (c) {
      c.addEventListener('click', function () {
        setTimeout(function () { var on = document.querySelector('.chip.on'); filtro = on ? on.getAttribute('data-filter') : 'todos'; desenha(); }, 0);
      });
    });
    ['f-gratis', 'f-destaque', 'f-bairro', 'f-quando', 'f-limpar'].forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      el.addEventListener(id === 'f-limpar' ? 'click' : 'change', function () { setTimeout(function () { modo = 'resto'; desenha(); }, 0); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('#atalhos .atalho[data-q]'), function (b) {
      b.addEventListener('click', function () { setTimeout(function () { modo = 'resto'; desenha(); }, 0); });
    });
    redesenha = desenha;
    desenha();
  }

  // ---------------------------------------------------------------- resumo na pagina inicial
  var home = document.getElementById('cal-home');
  if (home) {
    var y = hoje.getFullYear(), m = hoje.getMonth(), off = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate();
    var iniMes = ymd(new Date(y, m, 1)), fimMes = ymd(new Date(y, m, n));
    var sem = function (e) { return e.w && e.w.length; };
    var dataFim = function (e) { return e.e || e.d; };
    var futuro = function (e) { return sem(e) || dataFim(e) >= HJ; };
    var dMes = EV.filter(function (e) { return !sem(e) && e.d <= fimMes && dataFim(e) >= iniMes; });
    var lim7 = ymd(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 7));
    var prox7 = EV.filter(function (e) { return sem(e) || (e.d <= lim7 && dataFim(e) >= HJ); });
    var gratis = EV.filter(function (e) { return futuro(e) && /^gr/i.test(e.p || ''); });
    var barato = EV.filter(function (e) {
      if (!futuro(e)) return false;
      var mm = /R\$\s*([\d.]+)(?:,(\d+))?/.exec(e.p || ''); if (!mm) return false;
      return parseFloat(mm[1].replace(/\./g, '') + '.' + (mm[2] || '0')) <= 100;
    });
    var cards = [
      [dMes.length, dMes.length === 1 ? 'evento em ' + MES[m] : 'eventos em ' + MES[m]],
      [prox7.length, prox7.length === 1 ? 'evento nos próximos 7 dias' : 'eventos nos próximos 7 dias'],
      [gratis.length, gratis.length === 1 ? 'evento grátis' : 'eventos grátis'],
      [barato.length, barato.length === 1 ? 'evento até R$ 100' : 'eventos até R$ 100']
    ].filter(function (c) { return c[0] > 0; });
    var stats = '<div class="ch-stats">' + cards.map(function (c) { return '<div class="ch-stat"><b>' + c[0] + '</b><span>' + c[1] + '</span></div>'; }).join('') + '</div>';

    function dataRot(e) {
      if (sem(e)) return e.q || 'Toda semana';
      var d0 = parse(e.d < HJ ? HJ : e.d);
      if (e.e && e.e !== e.d) { var f = parse(e.e); return 'Até ' + f.getDate() + ' de ' + MES[f.getMonth()].slice(0, 3); }
      return d0.getDate() + ' de ' + MES[d0.getMonth()].slice(0, 3);
    }
    var porData = function (a, b) { var x = sem(a) ? HJ : (a.d < HJ ? HJ : a.d), z = sem(b) ? HJ : (b.d < HJ ? HJ : b.d); return x < z ? -1 : x > z ? 1 : 0; };
    var dest = EV.filter(function (e) { return e.h && futuro(e); });
    dest.sort(porData);
    if (dest.length < 3) {
      EV.filter(function (e) { return !e.h && !sem(e) && futuro(e); }).sort(porData).forEach(function (e) { if (dest.length < 4) dest.push(e); });
    }
    dest = dest.slice(0, 4);
    // fica na ordem das datas (o que acaba antes vem primeiro)
    dest.sort(function (a, b) { var r = porData(a, b); return r || (dataFim(a) < dataFim(b) ? -1 : dataFim(a) > dataFim(b) ? 1 : 0); });
    var dh = '';
    if (dest.length) {
      dh = '<div class="ch-bloco"><div class="ch-dest">' + dest.map(function (e, i) {
        var d0 = sem(e) ? hoje : parse(e.d < HJ ? HJ : e.d);
        var cls = /^gr/i.test(e.p || '') ? ' free' : '';
        var preco = '';
        if (e.p && !/veja/i.test(e.p)) {
          var pp = String(e.p), ap = /^a partir de\s*/i.test(pp);
          if (/^gr/i.test(pp)) preco = '<span class="ch-preco gratis"><b>Grátis</b></span>';
          else if (/esgot|adiad|cancel/i.test(pp)) preco = '<span class="ch-preco fora"><b>' + esc(pp) + '</b></span>';
          else preco = '<span class="ch-preco">' + (ap ? '<small>a partir de</small>' : '') + '<b>' + esc(pp.replace(/^a partir de\s*/i, '')) + '</b></span>';
        }
        return '<a class="ch-card c-' + esc(e.c) + (i === 0 ? ' grande' : '') + '" href="/agenda/?dia=' + ymd(d0) + '">' +
          (e.f ? '<span class="ch-foto"><img src="' + esc(e.f) + '" alt="" loading="lazy"></span>' : '') +
          '<span class="tag cat-' + esc(e.c) + '">' + esc(CATN[e.c] || e.c) + '</span>' +
          '<strong>' + esc(e.t) + '</strong>' +
          '<span class="ch-quando">' + esc(dataRot(e)) + (e.q && !sem(e) ? ' · ' + esc(e.q) : '') + '</span>' +
          (e.l ? '<span class="ch-onde">' + esc([e.l, e.b].filter(Boolean).join(' · ')) + '</span>' : '') +
          (i === 0 && e.n ? '<span class="ch-nota">' + esc(e.n) + '</span>' : '') +
          '<span class="ch-rodape"><span class="ch-ver">Ver no calendário</span>' + preco + '</span></a>';
      }).join('') + '</div></div>';
    }

    var comu = '<div class="ch-bloco"><h3 class="ch-titulo">Na comunidade</h3><div class="ch-comu" id="cal-comunidade">' +
      '<div class="ch-comu-vazio"><strong>Aqui aparecem os eventos mais animados e o que a galera está comentando.</strong>' +
      '<p>Entre com sua conta Google, marque “eu vou” nos eventos e deixe perguntas e comentários sobre eles.</p>' +
      '<a class="pill pill-vazio-escuro" href="/agenda/">Ir para o calendário</a></div></div></div>';

    var mini = '<div class="mini-cal"><p class="mini-titulo">' + cap(MES[m]) + ' de ' + y + '</p><div class="mini-grade">';
    DS.forEach(function (d) { mini += '<i>' + d + '</i>'; });
    for (var i = 0; i < off; i++) mini += '<span></span>';
    for (var d = 1; d <= n; d++) {
      var dt = new Date(y, m, d), s = ymd(dt), ev = noDia(dt, true);
      mini += '<a href="/agenda/?dia=' + s + '" class="' + (ev.length ? 'tem ' : '') + (s === HJ ? 'hoje ' : '') + (s < HJ ? 'passado' : '') + '">' + d + '</a>';
    }
    mini += '</div></div>';
    var prox = EV.filter(function (e) { return !sem(e) && e.d && dataFim(e) >= HJ; }).sort(porData).slice(0, 4);
    var lista = '<div class="prox"><p class="mini-titulo">Próximos eventos</p>';
    if (!prox.length) lista += '<p class="cal-vazio-msg">Em breve, novos eventos por aqui.</p>';
    prox.forEach(function (e) {
      var d0 = parse(e.d < HJ ? HJ : e.d);
      lista += '<a class="prox-item c-' + esc(e.c) + '" href="/agenda/?dia=' + ymd(d0) + '"><span class="prox-data"><b>' + d0.getDate() + '</b><small>' + MES[d0.getMonth()].slice(0, 3) + '</small></span>' +
        '<span class="prox-txt"><strong>' + esc(e.t) + '</strong><small>' + esc([e.l, e.b].filter(Boolean).join(' · ')) + '</small></span></a>';
    });
    lista += '</div>';
    home.innerHTML = dh;
  }
})();
