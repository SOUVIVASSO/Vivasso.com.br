// Feed da Vivasso: recados curtos sobre os eventos, com curtidas e comentarios.
import { collection, doc, getDoc, getDocs, getCountFromServer, setDoc, deleteDoc, addDoc, query, where, orderBy, limit, startAfter, writeBatch, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const { db, sessao, abrirEntrar, erroTexto } = await import(document.getElementById('conta-nav').dataset.modulo);
const { liga, carregaSeguindo, seguir, deixar, contagens } = await import(new URL('./seguir.js', import.meta.url).href + new URL(import.meta.url).search);
liga(db, sessao);

function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
const CORES = ['#1079aa', '#8e74c8', '#d281aa', '#e59a10', '#2f9e7e'];
const CORACAO = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>';
const BALAO = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
function ha(ts) {
  if (!ts || !ts.seconds) return 'agora';
  const s = Math.max(0, Date.now() / 1000 - ts.seconds);
  if (s < 60) return 'agora';
  if (s < 3600) return Math.round(s / 60) + ' min';
  if (s < 86400) return Math.round(s / 3600) + ' h';
  if (s < 86400 * 7) return Math.round(s / 86400) + ' d';
  return new Date(ts.seconds * 1000).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', timeZone: 'America/Fortaleza' });
}

const fotos = {};
function avatar(nome, uid, grande) {
  const n = (nome || '?').trim(); let h = 0; for (const ch of uid || n) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = el('span', 'forum-av' + (grande ? ' g' : ''), n.charAt(0).toUpperCase()); a.style.background = CORES[h % CORES.length]; a.dataset.uid = uid || ''; return a;
}
function pintaFotos() {
  document.querySelectorAll('.feed .forum-av[data-uid]').forEach(a => {
    const f = fotos[a.dataset.uid]; if (!f || a.querySelector('img')) return;
    const i = document.createElement('img'); i.src = f; i.alt = ''; i.referrerPolicy = 'no-referrer'; a.textContent = ''; a.appendChild(i);
  });
}
async function carregaFotos(uids) {
  const novos = [...new Set(uids)].filter(u => u && !(u in fotos));
  await Promise.all(novos.map(async u => { try { const s = await getDoc(doc(db, 'perfisPublicos', u)); fotos[u] = s.exists() ? (s.data().foto || '') : ''; } catch (e) { fotos[u] = ''; } }));
  pintaFotos();
}

// Botao "Seguir" / "Seguindo": todos os botoes da mesma pessoa mudam juntos.
const pills = {};
function pintaPill(b, ativo) { b.textContent = ativo ? 'Seguindo' : 'Seguir'; b.classList.toggle('on', ativo); b.title = ativo ? 'Deixar de seguir' : 'Seguir esta pessoa'; }
function criaPill(uid, extra) {
  const b = el('button', 'feed-seguir' + (extra ? ' ' + extra : ''), 'Seguir'); b.type = 'button';
  (pills[uid] = pills[uid] || []).push(b);
  carregaSeguindo().then(set => pintaPill(b, set.has(uid)));
  b.addEventListener('click', async ev => {
    ev.preventDefault(); ev.stopPropagation();
    const s = sessao(); if (!s.usuario || !s.perfil) return abrirEntrar();
    b.disabled = true;
    try { if (b.classList.contains('on')) await deixar(uid); else await seguir(uid); } catch (e) { alert(erroTexto(e)); }
    b.disabled = false;
  });
  return b;
}
document.addEventListener('vivasso:seguindo', ev => { (pills[ev.detail.alvo] || []).forEach(b => pintaPill(b, ev.detail.seguindo)); });
const perfilHref = uid => '/feed/?u=' + encodeURIComponent(uid);

// Cabecalho do perfil de uma pessoa (foto, nome, seguidores, botao de seguir).
async function desenhaPerfil(host, uid) {
  const cx = el('div', 'feed-perfil'); host.appendChild(cx);
  const voltar = el('a', 'feed-perfil-voltar', '← Voltar ao feed'); voltar.href = '/feed/';
  let pub = null;
  try { const s = await getDoc(doc(db, 'perfisPublicos', uid)); if (s.exists()) pub = s.data(); } catch (e) { /* sem perfil */ }
  if (!pub) { cx.append(voltar, el('p', 'feed-perfil-vazio', 'Não encontramos essa pessoa.')); return false; }
  fotos[uid] = pub.foto || '';
  const topo = el('div', 'feed-perfil-topo'); topo.appendChild(avatar(pub.apelido, uid, true));
  const info = el('div', 'feed-perfil-info'); info.appendChild(el('h2', null, pub.apelido || 'Alguém'));
  const nums = el('p', 'feed-perfil-nums'); const nSeg = el('span', null, '–'), nSegue = el('span', null, '–');
  const a1 = el('span'); a1.append(el('b', null, ''), ' seguidores'); const a2 = el('span'); a2.append(el('b', null, ''), ' seguindo');
  nums.append(a1, a2); info.appendChild(nums);
  topo.appendChild(info);
  const s = sessao(); const eu = s.usuario && s.perfil ? s.usuario.uid : null;
  if (eu === uid) topo.appendChild(el('span', 'feed-perfil-eu', 'Este é o seu perfil'));
  else topo.appendChild(criaPill(uid, 'grande'));
  cx.append(voltar, topo);
  const conta = async () => { try { const c = await contagens(uid); a1.firstChild.textContent = String(c.seguidores); a2.firstChild.textContent = String(c.seguindo); } catch (e) { a1.firstChild.textContent = '0'; a2.firstChild.textContent = '0'; } };
  conta();
  document.addEventListener('vivasso:seguindo', ev => { if (ev.detail.alvo === uid) conta(); });
  pintaFotos();
  return true;
}

let eventos = {};
try { (await (await fetch('/eventos.json')).json()).forEach(e => { eventos[e.i] = e; }); } catch (e) { /* sem eventos */ }
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const dataCurta = e => { if (!e || !e.d) return ''; const [, m, d] = e.d.split('-'); return d + ' ' + MES[+m - 1]; };
const isoDia = add => { const d = new Date(Date.now() + add * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

function montaFeed(raiz) {
  const lim = +raiz.dataset.limite || 15, compacto = raiz.dataset.compacto === '1';
  const alvoUid = raiz.id === 'feed-raiz' ? new URLSearchParams(location.search).get('u') : null;
  raiz.textContent = '';
  const compoe = el('div', 'feed-compoe'), lista = el('div', 'feed-lista'), mais = el('div', 'feed-mais'), painel = el('div', 'feed-painel');
  if (alvoUid) { painel.append(lista); const hp = el('div', 'feed-perfil-host'); raiz.append(hp, painel, mais); desenhaPerfil(hp, alvoUid); }
  else { painel.append(compoe, lista); raiz.append(painel, mais); }
  let ultimo = null, acabou = false, carregando = false;

  function desenhaCompositor() {
    compoe.textContent = '';
    if (alvoUid) return;
    const s = sessao();
    if (!s.usuario || !s.perfil) {
      const c = el('button', 'feed-convite', s.usuario ? 'Termine seu cadastro para publicar' : 'Entre para contar como foi, perguntar ou ajudar'); c.type = 'button';
      c.addEventListener('click', () => abrirEntrar()); compoe.appendChild(c); return;
    }
    const linha = el('div', 'feed-c-linha'); linha.appendChild(avatar(s.perfil.apelido, s.usuario.uid, true));
    const ta = el('textarea'); ta.rows = 2; ta.maxLength = 400; ta.placeholder = 'Conte como foi, faça uma pergunta ou ajude alguém'; ta.setAttribute('aria-label', 'Seu recado');
    linha.appendChild(ta); compoe.appendChild(linha);
    const sel = el('select'); sel.setAttribute('aria-label', 'Qual evento?');
    sel.appendChild(Object.assign(el('option', null, 'Sobre qual evento? (opcional)'), { value: '' }));
    const de = isoDia(-90), ate = isoDia(7);
    Object.values(eventos).filter(e => e.d && e.d >= de && e.d <= ate).sort((a, b) => b.d.localeCompare(a.d)).forEach(e => { const o = el('option', null, dataCurta(e) + ' · ' + e.t); o.value = e.i; sel.appendChild(o); });
    const rod = el('div', 'feed-c-rod');
    const cont = el('small', 'feed-cont', '400'); const bt = el('button', 'com-btn', 'Publicar'); bt.type = 'button'; bt.disabled = true;
    ta.addEventListener('input', () => { const n = 400 - ta.value.length; cont.textContent = String(n); cont.classList.toggle('baixo', n < 40); bt.disabled = !ta.value.trim(); });
    const erro = el('p', 'pub-erro'); erro.setAttribute('role', 'alert');
    bt.addEventListener('click', async () => {
      const texto = ta.value.trim(); if (!texto) return; bt.disabled = true; erro.textContent = '';
      try {
        const b = writeBatch(db); const ref = doc(collection(db, 'posts'));
        b.update(doc(db, 'usuarios', s.usuario.uid), { apelido: s.perfil.apelido, ultimoComentario: serverTimestamp() });
        const dados = { uid: s.usuario.uid, apelido: s.perfil.apelido, texto, criadoEm: serverTimestamp() };
        if (sel.value && eventos[sel.value]) { dados.eventoId = sel.value; dados.eventoNome = eventos[sel.value].t.slice(0, 140); }
        b.set(ref, dados); await b.commit();
        recarrega();
      } catch (e) { erro.textContent = erroTexto(e); bt.disabled = false; }
    });
    const pre = new URLSearchParams(location.search).get('evento');
    if (pre && eventos[pre]) {
      if (![...sel.options].some(o => o.value === pre)) { const o = el('option', null, dataCurta(eventos[pre]) + ' · ' + eventos[pre].t); o.value = pre; sel.appendChild(o); }
      sel.value = pre; ta.placeholder = 'Sua pergunta ou comentário sobre ' + eventos[pre].t;
      setTimeout(() => { ta.focus(); compoe.scrollIntoView({ block: 'center' }); }, 400);
    }
    rod.append(sel, cont, bt); compoe.append(rod, erro);
  }

  function cartao(p) {
    const s = sessao(); const eu = s.usuario && s.perfil ? s.usuario.uid : null;
    const c = el('article', 'feed-post');
    const avL = el('a', 'feed-av-link'); avL.href = perfilHref(p.uid); avL.setAttribute('aria-label', 'Ver o perfil de ' + (p.apelido || 'esta pessoa')); avL.appendChild(avatar(p.apelido, p.uid, true)); c.appendChild(avL);
    const m = el('div', 'feed-corpo');
    const topo = el('div', 'feed-topo'); const nomeL = el('a', 'feed-nome'); nomeL.href = perfilHref(p.uid); nomeL.appendChild(el('strong', null, p.apelido || 'Alguém')); topo.appendChild(nomeL); topo.appendChild(el('small', null, '· ' + ha(p.criadoEm)));
    if (p.uid !== eu && !alvoUid) topo.appendChild(criaPill(p.uid));
    const menuBt = el('button', 'feed-menu-bt', '···'); menuBt.type = 'button'; menuBt.setAttribute('aria-label', 'Mais opções'); topo.appendChild(menuBt);
    const menu = el('div', 'feed-menu'); menu.hidden = true; topo.appendChild(menu);
    menuBt.addEventListener('click', ev => { ev.stopPropagation(); const abre = menu.hidden; document.querySelectorAll('.feed-menu').forEach(x => { x.hidden = true; }); menu.hidden = !abre; });
    m.appendChild(topo);
    m.appendChild(el('p', 'feed-texto', p.texto));
    if (p.eventoId) {
      const ev = eventos[p.eventoId]; const a = el('a', 'feed-evento'); a.href = '/agenda/?dia=' + (ev ? ev.d : '');
      if (ev && ev.f) { const im = document.createElement('img'); im.src = ev.f; im.alt = ''; im.loading = 'lazy'; a.classList.add('com-foto'); a.appendChild(im); }
      const tx = el('span', 'feed-evento-tx'); tx.appendChild(el('small', 'feed-evento-ro', 'Evento'));
      tx.appendChild(el('strong', null, ev ? ev.t : (p.eventoNome || 'Evento')));
      if (ev) tx.appendChild(el('small', null, dataCurta(ev) + (ev.l ? ' · ' + ev.l : '')));
      a.appendChild(tx); m.appendChild(a);
    }
    const barra = el('div', 'feed-barra');
    const bc = el('button', 'feed-acao feed-acao-c'); bc.type = 'button'; bc.innerHTML = BALAO; const nc = el('span', null, '0'); bc.appendChild(nc); bc.setAttribute('aria-label', 'Comentários');
    const bl = el('button', 'feed-acao feed-acao-l'); bl.type = 'button'; bl.innerHTML = CORACAO; const nl = el('span', null, '0'); bl.appendChild(nl); bl.setAttribute('aria-label', 'Curtir');
    barra.append(bc, bl);
    if (eu && p.uid === eu) {
      const ap = el('button', null, 'Apagar recado'); ap.type = 'button';
      ap.addEventListener('click', async () => { menu.hidden = true; if (!confirm('Apagar este recado? Não dá para desfazer.')) return; try { await deleteDoc(doc(db, 'posts', p.id)); c.remove(); } catch (e) { alert(erroTexto(e)); } });
      menu.appendChild(ap);
    } else {
      const mp = el('button', null, 'Enviar mensagem'); mp.type = 'button';
      mp.addEventListener('click', async () => {
        menu.hidden = true;
        const s2 = sessao(); if (!s2.usuario || !s2.perfil) return abrirEntrar();
        const { abrirMensagem } = await import(new URL('./mensagens.js', import.meta.url).href + new URL(import.meta.url).search);
        abrirMensagem(p.uid, p.apelido);
      });
      menu.appendChild(mp);
      const dn = el('button', null, 'Denunciar'); dn.type = 'button';
      dn.addEventListener('click', async () => {
        menu.hidden = true;
        const s2 = sessao(); if (!s2.usuario || !s2.perfil) return abrirEntrar();
        try { await addDoc(collection(db, 'denuncias'), { comentarioId: 'p:' + p.id, uid: s2.usuario.uid, motivo: '', criadoEm: serverTimestamp() }); alert('Obrigado. A equipe da Vivasso vai olhar.'); } catch (e) { alert(erroTexto(e)); }
      });
      menu.appendChild(dn);
    }
    m.appendChild(barra);
    const caixa = el('div', 'feed-coment'); caixa.hidden = true; m.appendChild(caixa);
    c.appendChild(m);

    // curtidas: contagem + se eu curti
    let curti = false, nLikes = 0, nComs = 0;
    const pintaLike = () => { bl.classList.toggle('on', curti); nl.textContent = String(nLikes); };
    getCountFromServer(collection(db, 'posts', p.id, 'curtidas')).then(r => { nLikes = r.data().count; pintaLike(); }).catch(() => {});
    getCountFromServer(collection(db, 'posts', p.id, 'comentarios')).then(r => { nComs = r.data().count; nc.textContent = String(nComs); }).catch(() => {});
    if (eu) getDoc(doc(db, 'posts', p.id, 'curtidas', eu)).then(r => { curti = r.exists(); pintaLike(); }).catch(() => {});
    bl.addEventListener('click', async () => {
      const s2 = sessao(); if (!s2.usuario || !s2.perfil) return abrirEntrar();
      const ref = doc(db, 'posts', p.id, 'curtidas', s2.usuario.uid);
      curti = !curti; nLikes += curti ? 1 : -1; pintaLike();
      try { if (curti) await setDoc(ref, { uid: s2.usuario.uid, criadoEm: serverTimestamp() }); else await deleteDoc(ref); }
      catch (e) { curti = !curti; nLikes += curti ? 1 : -1; pintaLike(); }
    });

    // comentarios
    let aberto = false;
    async function desenhaComentarios() {
      caixa.textContent = ''; caixa.appendChild(el('p', 'com-carregando', 'Carregando...'));
      let docs = [];
      try { docs = (await getDocs(query(collection(db, 'posts', p.id, 'comentarios'), orderBy('criadoEm', 'asc'), limit(100)))).docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { caixa.textContent = 'Não deu para carregar os comentários.'; return; }
      caixa.textContent = ''; nComs = docs.length; nc.textContent = String(nComs);
      docs.forEach(k => {
        const it = el('div', 'feed-k'); it.appendChild(avatar(k.apelido, k.uid, false));
        const cc = el('div', 'feed-k-c'); const t2 = el('div', 'feed-topo'); t2.appendChild(el('strong', null, k.apelido || 'Alguém')); t2.appendChild(el('small', null, ha(k.criadoEm)));
        cc.appendChild(t2); cc.appendChild(el('p', 'feed-texto', k.texto));
        const s2 = sessao();
        if (s2.usuario && k.uid === s2.usuario.uid) {
          const ap = el('button', 'com-link', 'Apagar'); ap.type = 'button';
          ap.addEventListener('click', async () => { if (!confirm('Apagar este comentário?')) return; try { await deleteDoc(doc(db, 'posts', p.id, 'comentarios', k.id)); desenhaComentarios(); } catch (e) { alert(erroTexto(e)); } });
          cc.appendChild(ap);
        } else {
          const mk = el('button', 'com-link', 'Enviar mensagem'); mk.type = 'button';
          mk.addEventListener('click', async () => {
            if (!s2.usuario || !s2.perfil) return abrirEntrar();
            const { abrirMensagem } = await import(new URL('./mensagens.js', import.meta.url).href + new URL(import.meta.url).search);
            abrirMensagem(k.uid, k.apelido);
          });
          cc.appendChild(mk);
          const dn = el('button', 'com-link', 'Denunciar'); dn.type = 'button';
          dn.addEventListener('click', async () => { if (!s2.usuario || !s2.perfil) return abrirEntrar(); try { await addDoc(collection(db, 'denuncias'), { comentarioId: 'p:' + p.id + '/' + k.id, uid: s2.usuario.uid, motivo: '', criadoEm: serverTimestamp() }); alert('Obrigado. A equipe da Vivasso vai olhar.'); } catch (e) { alert(erroTexto(e)); } });
          cc.appendChild(dn);
        }
        it.appendChild(cc); caixa.appendChild(it);
      });
      pintaFotos(); carregaFotos(docs.map(k => k.uid));
      const f = el('div', 'feed-k-form'); const ta = el('input'); ta.type = 'text'; ta.maxLength = 400; ta.placeholder = 'Responda ou comente'; ta.setAttribute('aria-label', 'Comentário');
      const bt = el('button', 'com-btn', 'Enviar'); bt.type = 'button'; const erro = el('p', 'pub-erro'); erro.setAttribute('role', 'alert');
      const envia = async () => {
        const texto = ta.value.trim(); if (!texto) return;
        const s2 = sessao(); if (!s2.usuario || !s2.perfil) return abrirEntrar();
        bt.disabled = true; erro.textContent = '';
        try {
          const b = writeBatch(db); const ref = doc(collection(db, 'posts', p.id, 'comentarios'));
          b.update(doc(db, 'usuarios', s2.usuario.uid), { apelido: s2.perfil.apelido, ultimoComentario: serverTimestamp() });
          b.set(ref, { uid: s2.usuario.uid, apelido: s2.perfil.apelido, texto, criadoEm: serverTimestamp() });
          if (p.uid !== s2.usuario.uid) b.set(doc(db, 'usuarios', p.uid, 'notificacoes', 'k_' + ref.id), { tipo: 'comentario', titulo: s2.perfil.apelido + ' comentou o seu recado', texto: texto.slice(0, 150), link: '/feed/', de: s2.usuario.uid, topicoId: p.id, respId: ref.id, lida: false, criadoEm: serverTimestamp() });
          await b.commit(); desenhaComentarios();
        } catch (e) { erro.textContent = erroTexto(e); }
        bt.disabled = false;
      };
      bt.addEventListener('click', envia); ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); envia(); } });
      f.append(ta, bt); caixa.append(f, erro);
    }
    bc.addEventListener('click', () => { aberto = !aberto; caixa.hidden = !aberto; if (aberto) desenhaComentarios(); });
    return c;
  }

  async function carrega() {
    if (carregando || acabou) return; carregando = true;
    if (!ultimo) { lista.textContent = ''; lista.appendChild(el('p', 'com-carregando', 'Carregando o feed...')); }
    if (alvoUid) {
      try {
        const s = await getDocs(query(collection(db, 'posts'), where('uid', '==', alvoUid), limit(60)));
        const docs = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => ((b.criadoEm && b.criadoEm.seconds) || 0) - ((a.criadoEm && a.criadoEm.seconds) || 0));
        lista.textContent = ''; docs.forEach(d => lista.appendChild(cartao(d)));
        if (!docs.length) { const v = el('div', 'forum-vazio'); v.appendChild(el('strong', null, 'Ainda não publicou nada')); v.appendChild(el('p', null, 'Quando essa pessoa publicar, os posts aparecem aqui.')); lista.appendChild(v); }
        carregaFotos(docs.map(d => d.uid));
      } catch (e) { lista.textContent = ''; lista.appendChild(el('p', 'com-vazio', 'Não deu para carregar os posts agora. Tente de novo em instantes.')); }
      carregando = false; acabou = true; mais.textContent = ''; return;
    }
    try {
      const q = ultimo ? query(collection(db, 'posts'), orderBy('criadoEm', 'desc'), startAfter(ultimo), limit(lim)) : query(collection(db, 'posts'), orderBy('criadoEm', 'desc'), limit(lim));
      const s = await getDocs(q);
      if (!ultimo) lista.textContent = '';
      s.docs.forEach(d => lista.appendChild(cartao({ id: d.id, ...d.data() })));
      if (s.docs.length) ultimo = s.docs[s.docs.length - 1];
      if (s.docs.length < lim) acabou = true;
      if (!lista.children.length) { const v = el('div', 'forum-vazio'); v.appendChild(el('strong', null, 'Ainda não há publicações')); v.appendChild(el('p', null, 'Foi a algum evento ou tem uma dúvida? Seja a primeira pessoa a publicar.')); lista.appendChild(v); }
      carregaFotos(s.docs.map(d => d.data().uid));
    } catch (e) { if (!ultimo) { lista.textContent = ''; lista.appendChild(el('p', 'com-vazio', 'Não deu para carregar o feed agora. Tente de novo em instantes.')); } }
    carregando = false;
    mais.textContent = '';
    if (!acabou && !compacto) { const b = el('button', 'com-btn com-btn-claro', 'Ver mais recados'); b.type = 'button'; b.addEventListener('click', carrega); mais.appendChild(b); }
  }
  function recarrega() { ultimo = null; acabou = false; carregando = false; desenhaCompositor(); carrega(); }
  desenhaCompositor(); carrega();
  let ult = null;
  document.addEventListener('vivasso:conta', () => { const s = sessao(); const k = s.usuario && s.perfil ? s.usuario.uid : ''; if (k !== ult) { const antes = ult; ult = k; if (antes !== null) { recarrega(); } else desenhaCompositor(); } });
}

document.addEventListener('click', () => document.querySelectorAll('.feed-menu').forEach(x => { x.hidden = true; }));
['feed-raiz', 'feed-home-raiz'].forEach(id => { const r = document.getElementById(id); if (r) montaFeed(r); });
