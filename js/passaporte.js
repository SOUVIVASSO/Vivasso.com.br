// Passaporte Vivasso: carimbos dos eventos em que a pessoa foi ("Eu fui" no calendario).
import { collection, query, where, getDocs, doc, getDoc, setDoc, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const { db, sessao, abrirEntrar } = await import(document.getElementById('conta-nav').dataset.modulo);

const $ = (s, r) => (r || document).querySelector(s);
const NIVEIS = [
  [0, 'Passaporte em branco'],
  [1, 'Primeiro passo'],
  [3, 'Descobrindo Fortaleza'],
  [7, 'Rotina wellness'],
  [15, 'Fortaleza em movimento'],
];
const CATN = { movimento: 'Bem-estar', mente: 'Mente e emoção', 'comer-bem': 'Gastronomia', passeios: 'Palco e Música', encontros: 'Feiras e Família' };
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

let eventos = null;
async function carregaEventos() {
  if (eventos) return eventos;
  eventos = {};
  try { (await (await fetch('/eventos.json')).json()).forEach(e => { eventos[e.i] = e; }); } catch (e) { /* sem nomes */ }
  return eventos;
}

let ultimo = null;
let meusCarimbos = [];
async function atualiza() {
  const { usuario, perfil, pronto } = sessao();
  if (!pronto) return;
  const logada = !!(usuario && perfil);
  if ($('#pass-login')) $('#pass-login').hidden = logada;
  if ($('#pass-corpo')) $('#pass-corpo').hidden = !logada;
  if ($('#pass-login-btn')) $('#pass-login-btn').textContent = !usuario ? 'Entrar' : 'Terminar cadastro';
  if (!logada || ultimo === usuario.uid) return;
  ultimo = usuario.uid;
  const mapa = await carregaEventos();
  let carimbos = [];
  try {
    const s = await getDocs(query(collection(db, 'fui'), where('uid', '==', usuario.uid)));
    carimbos = s.docs.map(d => mapa[d.data().eventoId] || { i: d.data().eventoId, t: 'Evento', d: '' });
  } catch (e) { ultimo = null; $('#pass-nivel').textContent = 'Não deu para carregar agora. Tente de novo em instantes.'; return; }
  carimbos.sort((a, b) => (b.d || '').localeCompare(a.d || ''));
  meusCarimbos = carimbos;
  await carregaGostos(usuario); desenhaSugestoes(carimbos);
  const n = carimbos.length;
  let idx = 0; NIVEIS.forEach((nv, i) => { if (n >= nv[0]) idx = i; });
  const prox = NIVEIS[idx + 1];
  const bairros = new Set(carimbos.map(e => e.b).filter(Boolean));
  const topo = $('#pass-nivel'); topo.textContent = '';
  topo.appendChild(el('p', 'pass-apelido', perfil.apelido));
  topo.appendChild(el('h2', 'pass-nome', NIVEIS[idx][1]));
  topo.appendChild(el('p', 'pass-conta', n + (n === 1 ? ' carimbo' : ' carimbos') + (bairros.size ? ' · ' + bairros.size + (bairros.size === 1 ? ' bairro' : ' bairros') : '')));
  if (prox) {
    const barra = el('div', 'pass-barra'); const fill = el('span'); fill.style.width = Math.min(100, Math.round(n / prox[0] * 100)) + '%'; barra.appendChild(fill);
    topo.appendChild(barra);
    topo.appendChild(el('p', 'pass-prox', 'Faltam ' + (prox[0] - n) + ' para "' + prox[1] + '"'));
  } else topo.appendChild(el('p', 'pass-prox', 'Você chegou ao topo. Fortaleza é sua.'));
  const grade = $('#pass-grade'); grade.textContent = '';
  $('#pass-vazio').hidden = n > 0;
  carimbos.forEach(e => {
    const c = el('a', 'pass-carimbo'); c.href = '/agenda/?dia=' + (e.d || '');
    const [a, m, d] = (e.d || '').split('-');
    c.appendChild(el('span', 'pass-dia', d ? d + ' ' + MES[+m - 1] : ''));
    c.appendChild(el('strong', null, e.t || 'Evento'));
    c.appendChild(el('small', null, [CATN[e.c], e.b].filter(Boolean).join(' · ')));
    grade.appendChild(c);
  });
}
// ---------------------------------------------------------------- recomendacoes
let gostos = null;
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const ehGratis = e => /gr[aá]tis|gratuito|free/i.test(e.p || '');
const ehFim = e => { const d = new Date(e.d + 'T12:00:00').getDay(); return d === 0 || d === 6; };
function pontua(e, g, minhasCats) {
  let p = 0, motivo = [];
  if (g.cats.includes(e.c)) { p += 3; motivo.push('você curte ' + (CATN[e.c] || '').toLowerCase()); }
  else if (minhasCats[e.c]) { p += 1.5; motivo.push('parecido com os que você já foi'); }
  if (g.dias === 'fimsemana' && ehFim(e)) { p += 1; motivo.push('é no fim de semana'); }
  if (g.dias === 'semana' && !ehFim(e)) { p += 1; motivo.push('é durante a semana'); }
  if (ehGratis(e)) { p += g.preco === 'gratis' ? 2 : 0.5; motivo.push('é grátis'); }
  if (e.h) p += 0.5;
  return { p, motivo };
}
async function desenhaSugestoes(carimbos) {
  const caixa = $('#gostos-sug'); caixa.textContent = '';
  if (!gostos) {
    if ($('#gostos-editar')) { caixa.hidden = true; return; }
    caixa.hidden = false;
    const p = el('p', 'pub-nota', 'Responda o questionário no seu perfil para receber sugestões de eventos. '); const a = el('a', null, 'Ir para o meu perfil'); a.href = '/conta/#perfil';
    p.appendChild(a); caixa.appendChild(p); return;
  }
  const mapa = await carregaEventos();
  const hoje = iso(new Date());
  const minhasCats = {}; carimbos.forEach(e => { if (e.c) minhasCats[e.c] = 1; });
  const ids = new Set(carimbos.map(e => e.i));
  const lista = Object.values(mapa).filter(e => e.d && (e.e || e.d) >= hoje && !ids.has(e.i))
    .map(e => ({ e, ...pontua(e, gostos, minhasCats) }))
    .filter(x => (gostos.preco !== 'gratis' || ehGratis(x.e)) && x.p > 0)
    .sort((a, b) => b.p - a.p || a.e.d.localeCompare(b.e.d)).slice(0, 6);
  caixa.hidden = false;
  if (!lista.length) { caixa.appendChild(el('p', 'pub-nota', 'Ainda não temos eventos que combinem com o seu jeito. Volte em breve: o Calendário cresce toda semana.')); return; }
  caixa.classList.add('rec-grade');
  lista.forEach(({ e, motivo }) => {
    const [, m, d] = e.d.split('-');
    const c = el('a', 'rec-card'); c.href = '/agenda/?dia=' + e.d;
    const foto = el('div', 'rec-foto');
    if (e.f) { const im = el('img'); im.src = e.f; im.alt = ''; im.loading = 'lazy'; foto.appendChild(im); }
    else foto.classList.add('sem');
    foto.appendChild(el('span', 'rec-cat', CATN[e.c] || 'Evento'));
    foto.appendChild(el('span', 'rec-data', d + ' ' + MES[+m - 1]));
    c.appendChild(foto);
    const corpo = el('div', 'rec-corpo');
    corpo.appendChild(el('strong', null, e.t));
    const onde = [e.l, e.b].filter(Boolean).join(' · ');
    if (onde) corpo.appendChild(el('small', 'rec-onde', onde));
    const linha = el('div', 'rec-linha');
    const preco = e.p ? e.p : (ehGratis(e) ? 'Grátis' : 'Valor no site');
    linha.appendChild(el('span', 'rec-preco' + (ehGratis(e) ? ' gratis' : ''), preco));
    if (e.q) linha.appendChild(el('span', 'rec-hora', e.q));
    corpo.appendChild(linha);
    if (motivo.length) corpo.appendChild(el('small', 'rec-pq', 'Porque ' + motivo.slice(0, 2).join(' e ')));
    c.appendChild(corpo);
    caixa.appendChild(c);
  });
}
async function carregaGostos(usuario) {
  try { const s = await getDoc(doc(db, 'gostos', usuario.uid)); gostos = s.exists() ? s.data() : null; } catch (e) { gostos = null; }
  if ($('#gostos-editar')) $('#gostos-editar').textContent = gostos ? 'Mudar minhas respostas' : 'Responder 3 perguntas rápidas';
  if (gostos && $('#gostos-intro')) $('#gostos-intro').textContent = 'Eventos que combinam com você, pelos seus gostos e pelos carimbos que você já tem.';
}
if ($('#gostos-editar')) $('#gostos-editar').addEventListener('click', () => {
  const f = $('#gostos-form'); f.hidden = !f.hidden;
  if (!f.hidden && gostos) {
    f.querySelectorAll('[name=gcat]').forEach(i => { i.checked = gostos.cats.includes(i.value); });
    f.querySelectorAll('[name=gdias]').forEach(i => { i.checked = i.value === gostos.dias; });
    f.querySelectorAll('[name=gpreco]').forEach(i => { i.checked = i.value === gostos.preco; });
  }
});
if ($('#gostos-form')) $('#gostos-form').addEventListener('submit', async ev => {
  ev.preventDefault();
  const { usuario } = sessao(); const erro = $('#gostos-erro'); erro.textContent = '';
  const f = ev.target;
  const g = { cats: [...f.querySelectorAll('[name=gcat]:checked')].map(i => i.value), dias: f.querySelector('[name=gdias]:checked').value, preco: f.querySelector('[name=gpreco]:checked').value };
  if (!g.cats.length) { erro.textContent = 'Escolha pelo menos um tipo de evento.'; return; }
  try {
    await setDoc(doc(db, 'gostos', usuario.uid), { ...g, ...(gostos && gostos.freq ? { freq: gostos.freq } : {}), uid: usuario.uid, atualizadoEm: serverTimestamp() });
    gostos = g; f.hidden = true; if ($('#gostos-editar')) $('#gostos-editar').textContent = 'Mudar minhas respostas';
    if ($('#gostos-intro')) $('#gostos-intro').textContent = 'Eventos que combinam com você, pelos seus gostos e pelos carimbos que você já tem.';
    desenhaSugestoes(meusCarimbos);
  } catch (e) { erro.textContent = 'Não deu para salvar agora. Tente de novo.'; }
});

document.addEventListener('vivasso:conta', atualiza);
if ($('#pass-login-btn')) $('#pass-login-btn').addEventListener('click', () => abrirEntrar());
atualiza();
