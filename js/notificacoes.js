// Sininho de notificacoes: respostas no forum, eventos que combinam com a pessoa e lembretes dos "eu vou".
import { collection, query, orderBy, limit, onSnapshot, doc, updateDoc, getDoc, getDocs, setDoc, where, writeBatch, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const { liga, carregaSeguindo, desdeQuando } = await import(new URL('./seguir.js', import.meta.url).href + new URL(import.meta.url).search);
let db, sessao, itens = [], uidAtual = null, desliga = null, geradoPara = null, aba = 'todas', aberto = false;
const ICONES = {
  get comentario() { return this.resposta; },
  resposta: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  mensagem: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7.5l8.5 6 8.5-6"/></svg>',
  seguindo: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M19 8v6M16 11h6"/></svg>',
  recomendacao: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>',
  lembrete: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>',
};
const COR = { seguindo: '#d281aa', comentario: '#1079aa', resposta: '#1079aa', mensagem: '#2f9e7e', recomendacao: '#e59a10', lembrete: '#8e74c8' };
const BELL = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>';

function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function ha(ts) {
  if (!ts || !ts.seconds) return 'agora';
  const s = Math.max(0, Date.now() / 1000 - ts.seconds);
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min';
  if (s < 86400) return Math.round(s / 3600) + ' h';
  if (s < 86400 * 7) return Math.round(s / 86400) + ' d';
  if (s < 86400 * 30) return Math.round(s / 604800) + ' sem';
  return new Date(ts.seconds * 1000).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

let sino, btn, badge, painel;
// Se o site ja desenhou o sino na hora (aparelho que ja entrou antes), usa esse; assim ele nunca some ao recarregar.
sino = document.getElementById('notif-sino');
if (sino) { btn = sino.querySelector('.notif-btn'); badge = sino.querySelector('.notif-badge'); painel = sino.querySelector('.notif-painel'); }
else {
  sino = el('div', 'notif');
  btn = el('button', 'notif-btn'); btn.type = 'button'; btn.innerHTML = BELL; btn.setAttribute('aria-label', 'Notificações'); btn.setAttribute('aria-haspopup', 'true');
  badge = el('span', 'notif-badge'); badge.hidden = true; btn.appendChild(badge);
  painel = el('div', 'notif-painel'); painel.hidden = true;
  sino.append(btn, painel);
}
btn.addEventListener('click', () => { aberto = !aberto; painel.hidden = !aberto; btn.setAttribute('aria-expanded', String(aberto)); if (aberto) { desenhaPainel(); marcaVisto(); if (uidAtual) geraSeguindo(uidAtual).catch(() => {}); } });
document.addEventListener('click', e => { if (aberto && !e.target.closest('.notif')) { aberto = false; painel.hidden = true; } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && aberto) { aberto = false; painel.hidden = true; } });

function naoLidas() { return itens.filter(n => !n.lida).length; }
// O numerinho do sino conta so o que chegou depois da ultima vez que ela abriu o sino (como no Facebook).
// As notificacoes continuam com a bolinha azul ate ela clicar em cada uma.
const chaveVisto = () => 'vivasso_notif_visto_' + uidAtual;
const msDe = n => (n.criadoEm && n.criadoEm.seconds ? n.criadoEm.seconds * 1000 : Infinity);
function visto() { try { return +localStorage.getItem(chaveVisto()) || 0; } catch (e) { return 0; } }
function novas() { const v = visto(); return itens.filter(n => !n.lida && msDe(n) > v).length; }
function marcaVisto() {
  const ms = itens.map(msDe).filter(x => x !== Infinity);
  if (!ms.length) return;
  try { localStorage.setItem(chaveVisto(), String(Math.max(...ms, visto()))); } catch (e) {}
  desenhaBadge();
}
function desenhaBadge() {
  const n = uidAtual ? novas() : 0;
  badge.hidden = n === 0; badge.textContent = n > 9 ? '9+' : String(n);
  try { localStorage.setItem('vivasso_notif', String(n)); } catch (e) {}
}
function desenhaPainel() {
  painel.textContent = '';
  const topo = el('div', 'notif-topo'); topo.appendChild(el('h3', null, 'Notificações'));
  const todas = el('button', 'notif-todas', 'Marcar todas como lidas'); todas.type = 'button'; todas.hidden = naoLidas() === 0;
  todas.addEventListener('click', marcaTodas); topo.appendChild(todas);
  painel.appendChild(topo);
  const abas = el('div', 'notif-abas');
  [['todas', 'Tudo'], ['nao', 'Não lidas']].forEach(([k, t]) => { const b = el('button', aba === k ? 'on' : '', t); b.type = 'button'; b.addEventListener('click', () => { aba = k; desenhaPainel(); }); abas.appendChild(b); });
  painel.appendChild(abas);
  const lista = el('div', 'notif-lista');
  const mostra = itens.filter(n => aba === 'todas' || !n.lida);
  if (!mostra.length) lista.appendChild(el('p', 'notif-vazio', aba === 'nao' ? 'Você está em dia.' : 'Nada por aqui ainda. Quando alguém responder uma pergunta sua ou aparecer um evento a sua cara, avisamos aqui.'));
  mostra.forEach(n => {
    const a = el('a', 'notif-item' + (n.lida ? '' : ' nova')); a.href = n.link || '/';
    const av = el('span', 'notif-av'); av.style.background = COR[n.tipo] || '#8e74c8';
    if (n.foto) { const i = document.createElement('img'); i.src = n.foto; i.alt = ''; av.textContent = ''; av.appendChild(i); } else av.innerHTML = ICONES[n.tipo] || ICONES.recomendacao;
    const c = el('span', 'notif-corpo');
    c.appendChild(el('strong', null, n.titulo || ''));
    if (n.texto) c.appendChild(el('span', 'notif-texto', n.texto));
    c.appendChild(el('small', null, ha(n.criadoEm)));
    a.append(av, c); if (!n.lida) a.appendChild(el('i', 'notif-dot'));
    a.addEventListener('click', () => { if (!n.lida) updateDoc(doc(db, 'usuarios', uidAtual, 'notificacoes', n.id), { lida: true }).catch(() => {}); });
    lista.appendChild(a);
  });
  painel.appendChild(lista);
}
async function marcaTodas() {
  const b = writeBatch(db);
  itens.filter(n => !n.lida).forEach(n => b.update(doc(db, 'usuarios', uidAtual, 'notificacoes', n.id), { lida: true }));
  try { await b.commit(); } catch (e) { /* tenta de novo depois */ }
}

// ---- onde o sino fica: ao lado de "Minha conta" no computador, no topo no celular
const mq = window.matchMedia('(max-width: 860px)');
function posiciona() {
  if (!uidAtual) { if (sessao().pronto) sino.remove(); return; }
  if (mq.matches) {
    const t = document.getElementById('nav-toggle');
    if (t && sino.nextSibling !== t) t.parentNode.insertBefore(sino, t);
  } else {
    const c = document.getElementById('conta-nav');
    if (c && sino.parentNode !== c) c.insertBefore(sino, c.firstChild);
  }
}
mq.addEventListener('change', posiciona);
document.addEventListener('vivasso:conta', () => { confere(); posiciona(); });

function confere() {
  const { usuario, perfil } = sessao();
  const uid = usuario && perfil ? usuario.uid : null;
  if (!sessao().pronto) return;
  if (uid === uidAtual) return;
  if (desliga) { desliga(); desliga = null; }
  uidAtual = uid; itens = []; geradoPara = null; aberto = false; painel.hidden = true;
  desenhaBadge();
  if (!uid) { sino.remove(); try { localStorage.removeItem('vivasso_notif'); } catch (e) {} return; }
  desliga = onSnapshot(query(collection(db, 'usuarios', uid, 'notificacoes'), orderBy('criadoEm', 'desc'), limit(30)), s => {
    itens = s.docs.map(d => ({ id: d.id, ...d.data() }));
    desenhaBadge(); if (aberto) { desenhaPainel(); marcaVisto(); }
    if (geradoPara !== uid) { geradoPara = uid; gera(uid).catch(() => {}); }
  }, () => {});
  posiciona();
}

// ---- notificacoes que a propria pessoa recebe do site (eventos e lembretes)
const hojeIso = (add = 0) => { const d = new Date(Date.now() + add * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const CATN = { movimento: 'bem-estar', mente: 'mente e emoção', 'comer-bem': 'gastronomia', passeios: 'palco e música', encontros: 'feiras e família' };
const dataBr = iso => { const [, m, d] = iso.split('-'); return d + '/' + m; };
async function cria(uid, id, dados) {
  const ref = doc(db, 'usuarios', uid, 'notificacoes', id);
  try { if ((await getDoc(ref)).exists()) return; } catch (e) { return; }
  try { await setDoc(ref, { ...dados, lida: false, criadoEm: serverTimestamp() }); } catch (e) { /* sem permissao */ }
}
// Avisos de quem a pessoa segue: posts novos (depois de ela seguir, nos ultimos 14 dias) viram notificacao no sino.
async function geraSeguindo(uid) {
  const seg = [...(await carregaSeguindo())].slice(0, 90);
  if (!seg.length || uid !== uidAtual) return;
  const limite = Date.now() / 1000 - 14 * 86400;
  let posts = [];
  for (let i = 0; i < seg.length; i += 30) {
    const lote = seg.slice(i, i + 30);
    try {
      const s = await getDocs(query(collection(db, 'posts'), where('uid', 'in', lote), orderBy('criadoEm', 'desc'), limit(10)));
      posts = posts.concat(s.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      // se o indice ainda nao estiver pronto, busca pessoa por pessoa
      for (const u of lote) { try { const s = await getDocs(query(collection(db, 'posts'), where('uid', '==', u), limit(5))); posts = posts.concat(s.docs.map(d => ({ id: d.id, ...d.data() }))); } catch (e2) { /* segue */ } }
    }
  }
  posts = posts.filter(p => p.criadoEm && p.criadoEm.seconds >= Math.max(limite, desdeQuando(p.uid)) && p.uid !== uid)
    .sort((a, b) => b.criadoEm.seconds - a.criadoEm.seconds).slice(0, 12);
  for (const p of posts) {
    if (uid !== uidAtual) return;
    if (itens.some(x => x.id === 'seg_' + p.id)) continue;
    await cria(uid, 'seg_' + p.id, { tipo: 'seguindo', titulo: (p.apelido || 'Alguém') + ' publicou no feed', texto: (p.texto || '').slice(0, 150), link: '/feed/?u=' + encodeURIComponent(p.uid), de: p.uid });
  }
}
let timerSeg = null;
async function gera(uid) {
  geraSeguindo(uid).catch(() => {});
  clearInterval(timerSeg); timerSeg = setInterval(() => { if (uidAtual) geraSeguindo(uidAtual).catch(() => {}); }, 300000);
  let eventos = [];
  try { eventos = await (await fetch('/eventos.json')).json(); } catch (e) { return; }
  const hoje = hojeIso(), amanha = hojeIso(1);
  // lembretes: eventos em que ela marcou "eu vou", hoje ou amanha
  try {
    const s = await getDocs(query(collection(db, 'vou'), where('uid', '==', uid)));
    const ids = new Set(s.docs.map(d => d.data().eventoId));
    for (const e of eventos.filter(x => ids.has(x.i) && (x.d === hoje || x.d === amanha)).slice(0, 3)) {
      await cria(uid, 'lem_' + e.i + '_' + e.d, { tipo: 'lembrete', titulo: (e.d === hoje ? 'Hoje: ' : 'Amanhã: ') + e.t, texto: [e.q, e.l].filter(Boolean).join(' · ').slice(0, 190) || 'Você marcou que vai.', link: '/agenda/?dia=' + e.d, eventoId: e.i, ...(e.f && e.f.length < 300 ? { foto: e.f } : {}) });
    }
  } catch (e) { /* sem lembretes */ }
  // recomendacoes: no maximo uma checagem por dia
  const chave = 'vivasso_rec_' + uid;
  try { if (localStorage.getItem(chave) === hoje) return; } catch (e) {}
  try {
    const g = await getDoc(doc(db, 'gostos', uid));
    if (!g.exists()) return;
    const cats = g.data().cats || [], gratis = g.data().preco === 'gratis';
    const fim = hojeIso(21);
    const cand = eventos.filter(e => e.d && e.d >= hoje && e.d <= fim && cats.includes(e.c) && (!gratis || /gr[aá]tis|gratuito/i.test(e.p || '')))
      .sort((a, b) => a.d.localeCompare(b.d));
    let n = 0;
    for (const e of cand) {
      if (n >= 2) break;
      if (itens.some(x => x.id === 'rec_' + e.i)) continue;
      const antes = itens.length; await cria(uid, 'rec_' + e.i, { tipo: 'recomendacao', titulo: 'Evento a sua cara: ' + e.t, texto: dataBr(e.d) + (e.l ? ' · ' + e.l : '') + ' · combina com ' + (CATN[e.c] || 'você'), link: '/agenda/?dia=' + e.d, eventoId: e.i, ...(e.f && e.f.length < 300 ? { foto: e.f } : {}) });
      n++;
    }
    localStorage.setItem(chave, hoje);
  } catch (e) { /* sem recomendacoes */ }
}

export function inicia(ctx) {
  db = ctx.db; sessao = ctx.sessao; liga(db, sessao);
  try { const c = +localStorage.getItem('vivasso_notif'); if (c) { badge.hidden = false; badge.textContent = c > 9 ? '9+' : String(c); } } catch (e) {}
  confere(); posiciona();
}
export const aoPronto = () => { confere(); posiciona(); };
