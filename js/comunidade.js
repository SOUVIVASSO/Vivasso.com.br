// Comunidade do calendario: entrar com Google, "eu vou" e comentarios por evento.
// Usa o Firebase (projeto vivasso-site). Carrega so na pagina do calendario.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, FacebookAuthProvider, signOut, deleteUser, reauthenticateWithPopup,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, EmailAuthProvider, reauthenticateWithCredential,
  linkWithPopup, linkWithCredential, unlink, updatePassword, verifyBeforeUpdateEmail }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, deleteDoc, updateDoc, collection, query, where, getDocs, getCountFromServer,
  serverTimestamp, writeBatch, addDoc, limit }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const app = initializeApp({
  apiKey: 'AIzaSyDsAekfyEnN-Lrh6SM6l-bdhpqZBeZQXuY',
  authDomain: 'vivasso-site.firebaseapp.com',
  projectId: 'vivasso-site',
  storageBucket: 'vivasso-site.firebasestorage.app',
  messagingSenderId: '1032119757430',
  appId: '1:1032119757430:web:fe9fedb428adcac6cb4d57'
});
const auth = getAuth(app);
const db = getFirestore(app);

const ADMIN_EMAIL = 'souvivasso@gmail.com';
const ehAdmin = () => !!usuario && usuario.emailVerified === true && (usuario.email || '').toLowerCase() === ADMIN_EMAIL;
let usuario = null;   // conta Google
let perfil = null;    // { apelido } quando a pessoa ja criou o perfil
let pronto = false;

const $ = (s, r) => (r || document).querySelector(s);
function hojeIso() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function el(tag, attrs, ...filhos) {
  const e = document.createElement(tag);
  for (const k in (attrs || {})) {
    if (k === 'class') e.className = attrs[k];
    else if (k === 'texto') e.textContent = attrs[k];
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
    else e.setAttribute(k, attrs[k]);
  }
  filhos.forEach(f => f && e.appendChild(typeof f === 'string' ? document.createTextNode(f) : f));
  return e;
}
function msgErro(e) {
  const c = (e && e.code) || '';
  if (c.includes('permission-denied')) return 'Não deu certo. Se você acabou de comentar, espere 20 segundos e tente de novo.';
  if (c.includes('popup-closed') || c.includes('cancelled')) return '';
  if (c.includes('popup-blocked')) return 'Seu navegador bloqueou a janela do Google. Libere pop-ups para este site e tente de novo.';
  if (c.includes('network')) return 'Sem conexão. Tente de novo.';
  if (c.includes('email-already-in-use')) return 'Já existe uma conta com esse e-mail. Use a aba "Já tenho conta" (ou entre com o Google, se foi assim que você se cadastrou).';
  if (c.includes('invalid-email')) return 'Esse e-mail não parece certo. Confira e tente de novo.';
  if (c.includes('weak-password')) return 'Escolha uma senha com pelo menos 8 caracteres.';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found') || c.includes('invalid-login')) return 'E-mail ou senha incorretos.';
  if (c.includes('too-many-requests')) return 'Muitas tentativas. Espere alguns minutos e tente de novo.';
  if (c.includes('credential-already-in-use') || c.includes('email-already-in-use-link')) return 'Essa conta já está ligada a outro cadastro no site. Para juntar, entre por ela, apague esse outro cadastro em "Apagar minha conta" e depois vincule aqui.';
  if (c.includes('provider-already-linked')) return 'Esse jeito de entrar já está vinculado.';
  if (c.includes('account-exists-with-different-credential')) return 'Já existe uma conta com esse e-mail, criada de outro jeito (Google ou e-mail e senha). Entre pelo jeito que você usou antes.';
  if (c.includes('operation-not-allowed')) return 'O cadastro por e-mail ainda não está disponível. Use o Google por enquanto.';
  return 'Algo deu errado. Tente de novo em instantes.';
}

// ---------------------------------------------------------------- caixa de conta
export { auth, db };
export function sair() { return signOut(auth); }
export function ehAdministracao() { return ehAdmin(); }
export async function salvaPerfil(campos) {
  if (!usuario || !perfil) throw new Error('sem perfil');
  await updateDoc(doc(db, 'usuarios', usuario.uid), campos);
  perfil = { ...perfil, ...campos };
  guardaCache();
  desenhaConta();
}
export function temSenha() { return !!auth.currentUser && auth.currentUser.providerData.some(p => p.providerId === 'password'); }
export async function trocaSenha(atual, nova) {
  const u = auth.currentUser;
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, atual));
  await updatePassword(u, nova);
}
export async function trocaEmail(senha, novo) {
  const u = auth.currentUser;
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, senha));
  await verifyBeforeUpdateEmail(u, novo);
}
export async function lerGostos() {
  if (!usuario) return null;
  try { const s = await getDoc(doc(db, 'gostos', usuario.uid)); return s.exists() ? s.data() : null; } catch (e) { return null; }
}
export async function salvaGostos(g) {
  await setDoc(doc(db, 'gostos', usuario.uid), { ...g, uid: usuario.uid, atualizadoEm: serverTimestamp() });
  avisaGostos(g);
}
function avisaGostos(g) {
  window.__gostos = g || null;
  document.dispatchEvent(new CustomEvent('vivasso:gostos', { detail: g || null }));
}
async function carregaGostosCal() {
  if (!usuario || !perfil || perfil.tipo === 'organizadora') { if (window.__gostos) avisaGostos(null); return; }
  try { const s = await getDoc(doc(db, 'gostos', usuario.uid)); avisaGostos(s.exists() ? s.data() : null); } catch (e) { /* sem destaques */ }
}
export const erroTexto = msgErro;
export { abreMeusEventos, abreVincular, apagarConta, preencheMeusEventos, montaVincular };
export const sessao = () => ({ usuario, perfil, pronto });
function desenhaConta() {
  setTimeout(() => document.dispatchEvent(new Event('vivasso:conta')), 0);
  [['#conta-box', false], ['#conta-nav', true]].forEach(([sel, nav]) => {
    const box = $(sel);
    if (!box) return;
    // quem ja entrou neste aparelho: enquanto o login carrega, mantem o menu como esta (evita piscar "Entrar")
    if (!usuario && !pronto) { let ja = false; try { ja = localStorage.getItem('vivasso_conta') === '1'; } catch (e) {} if (ja) return; }
    const sinoVivo = nav ? box.querySelector('.notif') : null;
    box.textContent = '';
    const classeBtn = nav ? 'nav-entrar' : 'com-btn com-btn-entrar';
    if (!usuario) {
      box.appendChild(el('button', { class: classeBtn, type: 'button', texto: nav ? 'Entrar / Cadastrar-se' : 'Entrar', onclick: () => abreModal('entrar') }));
      return;
    }
    if (!perfil) {
      box.appendChild(el('button', { class: classeBtn, type: 'button', texto: 'Terminar cadastro', onclick: () => abreModal('perfil') }));
      return;
    }
    if (nav) {
      if (sinoVivo) box.appendChild(sinoVivo);
      box.appendChild(el('a', { class: classeBtn, href: '/conta/', texto: 'Minha conta' }));
      return;
    }
    box.appendChild(el('span', { class: 'com-ola', texto: 'Olá, ' + perfil.apelido }));
    box.appendChild(el('a', { class: 'com-link', href: '/conta/', texto: 'Minha conta' }));
  });
}

// ---------------------------------------------------------------- janela de entrar
function fechaModal() { const m = $('.com-modal'); if (m) m.remove(); document.body.classList.remove('com-aberto'); }
function abreModal(etapa, depois) {
  fechaModal();
  const caixa = el('div', { class: 'com-caixa', role: 'dialog', 'aria-modal': 'true' });
  const fundo = el('div', { class: 'com-modal' }, caixa);
  fundo.addEventListener('click', e => { if (e.target === fundo) fechaModal(); });
  const erro = el('p', { class: 'com-erro', role: 'alert' });
  const fechar = el('button', { class: 'com-x', type: 'button', 'aria-label': 'Fechar', texto: '×', onclick: fechaModal });
  caixa.appendChild(fechar);

  if (etapa === 'entrar') {
    caixa.appendChild(el('h3', { texto: 'Entrar ou criar conta' }));
    caixa.appendChild(el('p', { class: 'com-beneficios', texto: 'Com a sua conta você marca “eu vou” nos eventos, comenta e tira dúvidas, guarda os seus eventos e junta carimbos no passaporte.' }));
    caixa.appendChild(el('p', { texto: 'Entre com o Google ou o Facebook, para ser mais rápido, ou use só o seu e-mail.' }));
    const social = prov => async () => {
      erro.textContent = '';
      try {
        const r = await signInWithPopup(auth, prov());
        if (!r.user.email) { await signOut(auth); erro.textContent = 'Essa conta não compartilhou um e-mail com a gente. Use outro jeito de entrar ou libere o e-mail no Facebook.'; return; }
        await carregaPerfil();
        if (perfil) { fechaModal(); if (depois) depois(); } else abreModal('perfil', depois);
      } catch (e) { erro.textContent = msgErro(e); }
    };
    caixa.appendChild(el('button', { class: 'com-btn com-btn-google', type: 'button', texto: 'Entrar com Google', onclick: social(() => new GoogleAuthProvider()) }));
    caixa.appendChild(el('button', { class: 'com-btn com-btn-google com-btn-face', type: 'button', texto: 'Entrar com Facebook', onclick: social(() => { const f = new FacebookAuthProvider(); f.addScope('email'); return f; }) }));
    caixa.appendChild(el('p', { class: 'com-ou', texto: 'ou use seu e-mail' }));

    // abas: criar conta / ja tenho conta
    let modo = 'criar';
    const bCriar = el('button', { class: 'com-aba on', type: 'button', texto: 'Criar conta' });
    const bTenho = el('button', { class: 'com-aba', type: 'button', texto: 'Já tenho conta' });
    caixa.appendChild(el('div', { class: 'com-abas' }, bCriar, bTenho));
    const campo = (tipo, ph, auto, max) => el('input', { type: tipo, placeholder: ph, 'aria-label': ph, autocomplete: auto, maxlength: String(max || 120) });
    const fMail = campo('email', 'Seu e-mail', 'email', 120);
    const fSenha = campo('password', 'Senha (mínimo 8 caracteres)', 'new-password', 60);
    const nota = el('p', { class: 'com-nota', texto: 'No próximo passo você escolhe o apelido e conta o que curte.' });
    const esqueci = el('button', { class: 'com-link com-esqueci', type: 'button', texto: 'Esqueci minha senha', onclick: async () => {
      erro.textContent = '';
      const m = fMail.value.trim();
      if (!m) { erro.textContent = 'Digite seu e-mail acima e toque de novo.'; return; }
      try { await sendPasswordResetEmail(auth, m); erro.textContent = 'Se esse e-mail tiver conta, enviamos um link para criar uma nova senha. Olhe também o spam.'; }
      catch (e) { erro.textContent = msgErro(e); }
    } });
    const enviar = el('button', { class: 'com-btn', type: 'button', texto: 'Continuar' });
    function ajusta() {
      const criar = modo === 'criar';
      bCriar.classList.toggle('on', criar); bTenho.classList.toggle('on', !criar);
      nota.hidden = !criar; esqueci.hidden = criar;
      fSenha.setAttribute('autocomplete', criar ? 'new-password' : 'current-password');
      fSenha.setAttribute('placeholder', criar ? 'Senha (mínimo 8 caracteres)' : 'Sua senha');
      enviar.textContent = criar ? 'Continuar' : 'Entrar';
      erro.textContent = '';
    }
    bCriar.onclick = () => { modo = 'criar'; ajusta(); };
    bTenho.onclick = () => { modo = 'entrar'; ajusta(); };
    [fMail, fSenha, nota, esqueci, enviar].forEach(x => caixa.appendChild(x));
    enviar.addEventListener('click', async () => {
      erro.textContent = '';
      const mail = fMail.value.trim(), senha = fSenha.value;
      if (!mail || !senha) { erro.textContent = 'Preencha o e-mail e a senha.'; return; }
      enviar.disabled = true;
      try {
        if (modo === 'entrar') {
          await signInWithEmailAndPassword(auth, mail, senha);
          await carregaPerfil();
          if (perfil) { fechaModal(); if (depois) depois(); } else abreModal('perfil', depois);
          return;
        }
        if (senha.length < 8) { erro.textContent = 'Escolha uma senha com pelo menos 8 caracteres.'; return; }
        const cred = await createUserWithEmailAndPassword(auth, mail, senha);
        usuario = cred.user;
        abreModal('perfil', depois);
      } catch (e) { erro.textContent = msgErro(e); }
      finally { enviar.disabled = false; }
    });
    ajusta();
    caixa.appendChild(erro);
  } else {
    const sugestao = ((usuario && usuario.displayName) || '').split(' ')[0].slice(0, 40);
    const ap = el('input', { type: 'text', maxlength: '40', value: sugestao, 'aria-label': 'Apelido', placeholder: 'Seu apelido' });
    const c18 = el('input', { type: 'checkbox', id: 'com-18' });
    const cpol = el('input', { type: 'checkbox', id: 'com-pol' });
    caixa.classList.add('com-passo');
    caixa.appendChild(el('h3', { texto: 'Falta só um passo' }));
    caixa.appendChild(el('p', { texto: 'Conte um pouco sobre você. Assim a gente já mostra o que combina.' }));
    const rot = t => el('label', { class: 'com-rot', texto: t });
    const grupo = (nome, itens, tipo, marcado) => {
      const box = el('div', { class: 'com-chips' }); const ins = [];
      itens.forEach(([v, n]) => { const c = el('input', { type: tipo, name: nome, value: v }); if (v === marcado) c.checked = true; ins.push(c); box.appendChild(el('label', { class: 'com-chip' }, c, el('span', { texto: n }))); });
      return { box, ins, valor: () => (tipo === 'radio' ? ((ins.find(c => c.checked) || {}).value || '') : ins.filter(c => c.checked).map(c => c.value)) };
    };
    caixa.appendChild(rot('Apelido (aparece nos seus comentários)'));
    caixa.appendChild(ap);
    caixa.appendChild(rot('Você é'));
    const rP = el('input', { type: 'radio', name: 'com-tipo', value: 'pessoa', checked: '' });
    const rO = el('input', { type: 'radio', name: 'com-tipo', value: 'organizadora' });
    caixa.appendChild(el('div', { class: 'com-tipos' },
      el('label', { class: 'com-tipo' }, rP, el('span', null, el('b', { texto: 'Participante' }), el('small', { texto: 'Quero acompanhar os eventos que estão rolando na cidade' }))),
      el('label', { class: 'com-tipo' }, rO, el('span', null, el('b', { texto: 'Empresa' }), el('small', { texto: 'Quero divulgar meus eventos aqui na Vivasso' })))));

    // --- perguntas para participantes
    const blocoP = el('div', { class: 'com-bloco' });
    blocoP.appendChild(rot('Que tipo de evento mais chama a sua atenção? (pode marcar vários)'));
    const gCat = grupo('cats', [['movimento', 'Movimento (corrida, treino)'], ['mente', 'Mente e emoção'], ['comer-bem', 'Gastronomia'], ['passeios', 'Palco e música'], ['encontros', 'Feiras e família']], 'checkbox');
    blocoP.appendChild(gCat.box);
    blocoP.appendChild(rot('Com que frequência você vai a eventos?'));
    const gFreq = grupo('freq', [['rara', 'Poucas vezes por ano'], ['mensal', '1 ou 2 por mês'], ['semanal', 'Toda semana'], ['varias', 'Várias por semana']], 'radio');
    blocoP.appendChild(gFreq.box);
    blocoP.appendChild(rot('Você prefere eventos gratuitos ou pagos?'));
    const gPreco = grupo('preco', [['gratis', 'Mais gratuitos'], ['qualquer', 'Tanto faz'], ['pago', 'Mais pagos']], 'radio', 'qualquer');
    blocoP.appendChild(gPreco.box);
    caixa.appendChild(blocoP);

    // --- perguntas para empresas
    const blocoE = el('div', { class: 'com-bloco' }); blocoE.hidden = true;
    const campoE = (ph, max, tipo) => el('input', { type: tipo || 'text', maxlength: String(max), placeholder: ph, 'aria-label': ph });
    const eNome = campoE('Nome da empresa ou do projeto', 100);
    const eCnpj = campoE('CNPJ (opcional)', 18); eCnpj.inputMode = 'numeric';
    const eRamo = el('select', { 'aria-label': 'O que a empresa faz' });
    [['', 'O que a empresa faz?'], ['Produtora ou organizadora de eventos', 'Produtora ou organizadora de eventos'], ['Academia, estúdio ou clube esportivo', 'Academia, estúdio ou clube esportivo'], ['Gastronomia (bar, restaurante, café)', 'Gastronomia (bar, restaurante, café)'], ['Saúde e bem-estar', 'Saúde e bem-estar'], ['Marca, loja ou serviço', 'Marca, loja ou serviço'], ['Agência ou assessoria', 'Agência ou assessoria'], ['Outro', 'Outro']]
      .forEach(([v, n]) => eRamo.appendChild(el('option', { value: v, texto: n })));
    const eDesc = campoE('Conte em uma frase o que vocês fazem', 200);
    const eSite = campoE('Instagram ou site (opcional)', 120);
    const eZap = campoE('WhatsApp para a Vivasso falar com você', 40, 'tel');
    [eNome, eCnpj, eRamo, eDesc, eSite, eZap].forEach(x => blocoE.appendChild(x));
    blocoE.appendChild(el('p', { class: 'com-nota', texto: 'A Vivasso analisa o cadastro de cada empresa antes de liberar o envio de eventos. O WhatsApp e o CNPJ ficam só com a equipe.' }));
    caixa.appendChild(blocoE);
    const troca = () => { blocoP.hidden = rO.checked; blocoE.hidden = !rO.checked; };
    rP.addEventListener('change', troca); rO.addEventListener('change', troca);

    caixa.appendChild(el('label', { class: 'com-chk' }, c18, ' Tenho 18 anos ou mais.'));
    const pol = el('label', { class: 'com-chk' }, cpol, ' Li e aceito a ',
      el('a', { href: '/privacidade/', target: '_blank', rel: 'noopener', texto: 'Política de Privacidade' }), ' e os ',
      el('a', { href: '/termos/', target: '_blank', rel: 'noopener', texto: 'Termos de Uso' }), '.');
    caixa.appendChild(pol);
    caixa.appendChild(el('button', { class: 'com-btn', type: 'button', texto: 'Criar minha conta', onclick: async () => {
      erro.textContent = '';
      const nome = ap.value.trim().replace(/\s+/g, ' ');
      if (nome.length < 2 || nome.length > 40) { erro.textContent = 'O apelido precisa ter de 2 a 40 letras.'; return; }
      const ehEmp = rO.checked;
      const emp = { nome: eNome.value.trim(), cnpj: eCnpj.value.replace(/\D/g, ''), ramo: eRamo.value, desc: eDesc.value.trim(), site: eSite.value.trim(), zap: eZap.value.trim() };
      if (ehEmp) {
        if (emp.nome.length < 2) { erro.textContent = 'Digite o nome da empresa.'; return; }
        if (emp.cnpj && emp.cnpj.length !== 14) { erro.textContent = 'O CNPJ precisa ter 14 números. Se não tiver agora, deixe em branco.'; return; }
        if (!emp.ramo) { erro.textContent = 'Escolha o que a empresa faz.'; return; }
        if (emp.zap.length < 8) { erro.textContent = 'Informe um WhatsApp para a Vivasso falar com você.'; return; }
      }
      if (!c18.checked || !cpol.checked) { erro.textContent = 'Marque as duas caixas para continuar.'; return; }
      const tipo = ehEmp ? 'organizadora' : 'pessoa';
      try {
        await setDoc(doc(db, 'usuarios', usuario.uid), { apelido: nome, email: usuario.email, maior18: true, tipo, consentiuEm: serverTimestamp(), criadoEm: serverTimestamp() });
        perfil = { apelido: nome, foto: '', tipo };
        if (ehEmp) {
          try {
            await setDoc(doc(db, 'organizadores', usuario.uid), { organizacao: emp.nome, sobre: (emp.ramo + (emp.desc ? '. ' + emp.desc : '')).slice(0, 400), contatoPublico: emp.site, contatoPrivado: emp.zap, ...(emp.cnpj ? { cnpj: emp.cnpj } : {}), ramo: emp.ramo, uid: usuario.uid, email: usuario.email, status: 'pendente', criadoEm: serverTimestamp() });
          } catch (e) { /* ele pode refazer em Para organizadoras */ }
        } else {
          const cats = gCat.valor();
          if (cats.length) {
            const g = { cats, dias: 'tanto', preco: gPreco.valor() || 'qualquer', uid: usuario.uid, atualizadoEm: serverTimestamp() };
            const f = gFreq.valor(); if (f) g.freq = f;
            try { await setDoc(doc(db, 'gostos', usuario.uid), g); avisaGostos(g); } catch (e) { /* segue sem os gostos */ }
          }
        }
        try { if (!usuario.emailVerified && (usuario.providerData || []).some(p => p.providerId === 'password')) await sendEmailVerification(usuario); } catch (e) {}
        desenhaConta(); fechaModal(); atualizaTudo();
        if (ehEmp && !depois) { location.href = '/conta/#organizar'; return; }
        if (depois) depois();
      } catch (e) { erro.textContent = msgErro(e); }
    } }));
    caixa.appendChild(erro);
  }
  document.body.appendChild(fundo);
  document.body.classList.add('com-aberto');
}

// Guarda uma copia do perfil no aparelho (para a pagina nao piscar ao recarregar) e mantem o perfil publico do forum em dia.
function guardaCache() {
  try {
    if (!usuario || !perfil) { localStorage.removeItem('vivasso_perfil'); return; }
    const foto = perfil.foto || usuario.photoURL || '';
    const novo = JSON.stringify({ uid: usuario.uid, apelido: perfil.apelido, foto, email: usuario.email || '', tipo: perfil.tipo });
    if (foto.length <= 200000) localStorage.setItem('vivasso_perfil', novo);
    publicaPerfil(foto);
  } catch (e) { /* sem cache */ }
}
// Mantem o perfil publico (apelido e foto, que o forum mostra) igual ao perfil: confere uma vez por visita e corrige se faltar ou estiver diferente.
const jaConferiu = {};
async function publicaPerfil(foto) {
  if (!usuario || !perfil) return;
  const f = (foto || '').length <= 60000 ? (foto || '') : '';
  const chave = usuario.uid + '|' + perfil.apelido + '|' + f.length;
  if (jaConferiu[chave]) return; jaConferiu[chave] = true;
  const ref = doc(db, 'perfisPublicos', usuario.uid);
  try {
    const s = await getDoc(ref);
    if (s.exists() && s.data().apelido === perfil.apelido && (s.data().foto || '') === f) return;
  } catch (e) { /* tenta gravar mesmo assim */ }
  try { await setDoc(ref, { apelido: perfil.apelido, foto: f, atualizadoEm: serverTimestamp() }); }
  catch (e) {
    console.warn('perfil publico (com foto):', e && e.code);
    try { await setDoc(ref, { apelido: perfil.apelido, foto: '', atualizadoEm: serverTimestamp() }); } catch (e2) { console.warn('perfil publico:', e2 && e2.code); }
  }
}

async function carregaPerfil() {
  perfil = null;
  if (!usuario) return;
  try {
    const s = await getDoc(doc(db, 'usuarios', usuario.uid));
    if (s.exists()) perfil = { apelido: s.data().apelido, foto: s.data().foto || '', tipo: s.data().tipo || 'pessoa' };
  } catch (e) { /* sem perfil ainda */ }
  guardaCache();
  desenhaConta();
}

// ---------------------------------------------------------------- vincular contas
function abreVincular() {
  if (!usuario || !perfil) return;
  fechaModal();
  const caixa = el('div', { class: 'com-caixa', role: 'dialog', 'aria-modal': 'true' });
  const fundo = el('div', { class: 'com-modal' }, caixa);
  fundo.addEventListener('click', e => { if (e.target === fundo) fechaModal(); });
  montaVincular(caixa, true);
  document.body.appendChild(fundo);
  document.body.classList.add('com-aberto');
}
function montaVincular(caixa, comFechar) {
  const aviso = el('p', { class: 'com-erro', role: 'alert' });
  function desenha() {
    caixa.textContent = '';
    if (comFechar) caixa.appendChild(el('button', { class: 'com-x', type: 'button', 'aria-label': 'Fechar', texto: '×', onclick: fechaModal }));
    if (comFechar) caixa.appendChild(el('h3', { texto: 'Vincular contas' }));
    caixa.appendChild(el('p', { texto: 'Vincule outros jeitos de entrar à sua conta. Assim, se um dia você entrar por outro botão, o site sabe que é você, com os mesmos "eu vou", Passaporte e comentários.' }));
    const ligados = (auth.currentUser.providerData || []).map(p => p.providerId);
    const itens = [
      ['google.com', 'Google', () => linkWithPopup(auth.currentUser, new GoogleAuthProvider())],
      ['facebook.com', 'Facebook', () => linkWithPopup(auth.currentUser, (() => { const f = new FacebookAuthProvider(); f.addScope('email'); return f; })())],
    ];
    itens.forEach(([id, nome, liga]) => {
      const on = ligados.includes(id);
      const linha = el('div', { class: 'com-vinc' }, el('span', { texto: nome }));
      if (on) {
        linha.appendChild(el('em', { texto: 'Vinculado ✓' }));
        if (ligados.length > 1) linha.appendChild(el('button', { class: 'com-link', type: 'button', texto: 'Desvincular', onclick: async () => {
          if (!confirm('Desvincular o ' + nome + '? Você ainda poderá entrar pelos outros jeitos.')) return;
          aviso.textContent = '';
          try { await unlink(auth.currentUser, id); desenha(); } catch (e) { aviso.textContent = msgErro(e); }
        } }));
      } else {
        linha.appendChild(el('button', { class: 'com-btn com-btn-google com-btn-peq', type: 'button', texto: 'Vincular', onclick: async () => {
          aviso.textContent = '';
          try { await liga(); await auth.currentUser.reload(); usuario = auth.currentUser; desenhaConta(); desenha(); aviso.textContent = nome + ' vinculado.'; }
          catch (e) { aviso.textContent = msgErro(e); }
        } }));
      }
      caixa.appendChild(linha);
    });
    // e-mail e senha
    const tem = ligados.includes('password');
    const linhaE = el('div', { class: 'com-vinc' }, el('span', { texto: 'E-mail e senha' }));
    if (tem) {
      linhaE.appendChild(el('em', { texto: 'Vinculado ✓' }));
      if (ligados.length > 1) linhaE.appendChild(el('button', { class: 'com-link', type: 'button', texto: 'Desvincular', onclick: async () => {
        if (!confirm('Desvincular o e-mail e senha? Você ainda poderá entrar pelos outros jeitos.')) return;
        aviso.textContent = '';
        try { await unlink(auth.currentUser, 'password'); desenha(); } catch (e) { aviso.textContent = msgErro(e); }
      } }));
      caixa.appendChild(linhaE);
    } else {
      const mail = el('input', { type: 'email', placeholder: 'E-mail', 'aria-label': 'E-mail', autocomplete: 'email', value: auth.currentUser.email || '' });
      const senha = el('input', { type: 'password', placeholder: 'Crie uma senha (mínimo 8 caracteres)', 'aria-label': 'Senha', autocomplete: 'new-password', maxlength: '60' });
      const form = el('div', { class: 'com-vinc-form', hidden: '' }, mail, senha,
        el('div', { class: 'com-vinc-acoes' },
          el('button', { class: 'com-btn com-btn-peq', type: 'button', texto: 'Vincular', onclick: async () => {
            aviso.textContent = '';
            if (!mail.value.trim() || senha.value.length < 8) { aviso.textContent = 'Digite o e-mail e uma senha com pelo menos 8 caracteres.'; return; }
            try {
              await linkWithCredential(auth.currentUser, EmailAuthProvider.credential(mail.value.trim(), senha.value));
              try { await sendEmailVerification(auth.currentUser); } catch (e) {}
              await auth.currentUser.reload(); usuario = auth.currentUser; desenhaConta(); desenha();
              aviso.textContent = 'E-mail e senha vinculados. Enviamos um e-mail para confirmar o endereço.';
            } catch (e) { aviso.textContent = msgErro(e); }
          } }),
          el('button', { class: 'com-link', type: 'button', texto: 'Cancelar', onclick: () => { form.setAttribute('hidden', ''); } })));
      linhaE.appendChild(el('button', { class: 'com-btn com-btn-google com-btn-peq', type: 'button', texto: 'Vincular', onclick: () => { form.hidden = !form.hidden; if (!form.hidden) senha.focus(); } }));
      caixa.appendChild(linhaE);
      caixa.appendChild(form);
    }
    caixa.appendChild(aviso);
  }
  desenha();
}

// ---------------------------------------------------------------- apagar conta
async function apagarConta(opc) {
  opc = opc || {};
  if (!usuario || (!opc.confirmado && !confirm('Apagar sua conta? Seus "eu vou" e seus comentários serão apagados e isso não tem volta.'))) return false;
  try {
    for (const col of ['vou', 'fui', 'comentarios', 'topicos', 'posts']) {
      const s = await getDocs(query(collection(db, col), where('uid', '==', usuario.uid)));
      for (const d of s.docs) await deleteDoc(d.ref);
    }
    try { const sg = await getDocs(query(collection(db, 'seguindo'), where('seguidor', '==', usuario.uid))); for (const d of sg.docs) await deleteDoc(d.ref); } catch (e) {}
    try { const ns = await getDocs(collection(db, 'usuarios', usuario.uid, 'notificacoes')); for (const d of ns.docs) await deleteDoc(d.ref); } catch (e) {}
    try { await deleteDoc(doc(db, 'gostos', usuario.uid)); } catch (e) {}
    try { await deleteDoc(doc(db, 'perfisPublicos', usuario.uid)); } catch (e) {}
    try { localStorage.removeItem('vivasso_perfil'); } catch (e) {}
    await deleteDoc(doc(db, 'usuarios', usuario.uid));
    try { await deleteUser(auth.currentUser); }
    catch (e) {
      if (e.code === 'auth/requires-recent-login') {
        const u = auth.currentUser;
        if (u.providerData.some(p => p.providerId === 'password')) {
          const s = opc.senha || prompt('Para apagar a conta, digite sua senha:');
          if (!s) return false;
          await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, s));
        } else await reauthenticateWithPopup(u, u.providerData.some(p => p.providerId === 'facebook.com') ? new FacebookAuthProvider() : new GoogleAuthProvider());
        await deleteUser(auth.currentUser);
      } else throw e;
    }
    if (!opc.confirmado) alert('Pronto. Sua conta e seus dados foram apagados.');
    return true;
  } catch (e) {
    if (opc.confirmado) throw e;
    alert(msgErro(e) || 'Não deu para apagar agora. Tente de novo.');
    return false;
  }
}

// ---------------------------------------------------------------- meus eventos
async function abreMeusEventos() {
  if (!usuario || !perfil) return abreModal(usuario ? 'perfil' : 'entrar');
  fechaModal();
  const caixa = el('div', { class: 'com-caixa com-larga', role: 'dialog', 'aria-modal': 'true' });
  const fundo = el('div', { class: 'com-modal' }, caixa);
  fundo.addEventListener('click', e => { if (e.target === fundo) fechaModal(); });
  caixa.appendChild(el('button', { class: 'com-x', type: 'button', 'aria-label': 'Fechar', texto: '×', onclick: fechaModal }));
  caixa.appendChild(el('h3', { texto: 'Meus eventos' }));
  const corpo = el('div', { class: 'meus' }, el('p', { class: 'com-carregando', texto: 'Carregando...' }));
  caixa.appendChild(corpo);
  document.body.appendChild(fundo);
  document.body.classList.add('com-aberto');
  preencheMeusEventos(corpo);
}
async function preencheMeusEventos(corpo) {
  corpo.textContent = '';
  corpo.appendChild(el('p', { class: 'com-carregando', texto: 'Carregando...' }));
  const mapa = {};
  let todos = [];
  try { const r = await fetch('/eventos.json'); todos = await r.json(); todos.forEach(e => { mapa[e.i] = e; }); } catch (e) { /* sem nomes, mostra o codigo */ }
  let vou = [], com = [], inter = [];
  try {
    const [a, b, c2] = await Promise.all([
      getDocs(query(collection(db, 'vou'), where('uid', '==', usuario.uid))),
      getDocs(query(collection(db, 'comentarios'), where('uid', '==', usuario.uid), limit(100))),
      getDocs(query(collection(db, 'interesses'), where('uid', '==', usuario.uid)))
    ]);
    vou = a.docs.map(d => d.data());
    com = b.docs.map(d => ({ id: d.id, ...d.data() }));
    inter = c2.docs.map(d => d.data());
  } catch (e) {
    corpo.textContent = '';
    corpo.appendChild(el('p', { class: 'com-erro', texto: 'Não deu para carregar agora. Tente de novo em instantes.' }));
    return;
  }
  corpo.textContent = '';
  const hoje = hojeIso();
  const dataDe = id => (mapa[id] && mapa[id].d) || '';
  const fimDe = id => (mapa[id] && (mapa[id].e || mapa[id].d)) || '';
  const nomeDe = id => (mapa[id] && mapa[id].t) || 'Evento';
  const quandoDe = id => { const d = dataDe(id); if (!d) return 'Toda semana'; const p = d.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  const linha = (id, extra) => {
    const passou = fimDe(id) && fimDe(id) < hoje;
    return el('div', { class: 'meus-item' },
      el('div', { class: 'meus-topo' }, el('strong', { texto: nomeDe(id) }), el('small', { texto: quandoDe(id) + (passou ? ' · já aconteceu' : '') })),
      extra || null,
      el('a', { class: 'com-link', href: '/agenda/?dia=' + (dataDe(id) || hoje), texto: 'Ver no calendário' }));
  };
  corpo.appendChild(el('h4', { texto: 'Eventos em que eu vou' }));
  if (!vou.length) corpo.appendChild(el('p', { class: 'com-vazio', texto: 'Você ainda não marcou "eu vou" em nenhum evento.' }));
  vou.sort((x, y) => dataDe(x.eventoId).localeCompare(dataDe(y.eventoId))).forEach(v => corpo.appendChild(linha(v.eventoId)));
  corpo.appendChild(el('h4', { texto: 'Eventos que me interessam' }));
  if (!inter.length) corpo.appendChild(el('p', { class: 'com-vazio', texto: 'Quando um evento já tiver passado, marque "Tenho interesse". Se ele acontecer de novo, aparece aqui.' }));
  inter.forEach(it => {
    const da = todos.filter(e => e.s === it.serie && e.d).sort((x, y) => (y.e || y.d).localeCompare(x.e || x.d));
    const novo = da.filter(e => (e.e || e.d) >= hoje).sort((x, y) => x.d.localeCompare(y.d))[0];
    const base = da[0];
    if (novo) {
      corpo.appendChild(linha(novo.i, el('p', { class: 'meus-novo', texto: 'Tem nova data! Esse evento vai acontecer de novo.' })));
    } else if (base) {
      corpo.appendChild(linha(base.i, el('p', { class: 'meus-texto', texto: 'Ainda sem nova data. Quando acontecer de novo, aparece aqui.' })));
    }
  });
  corpo.appendChild(el('h4', { texto: 'Eventos em que eu comentei' }));
  if (!com.length) corpo.appendChild(el('p', { class: 'com-vazio', texto: 'Você ainda não comentou em nenhum evento.' }));
  com.sort((x, y) => ((y.criadoEm && y.criadoEm.seconds) || 0) - ((x.criadoEm && x.criadoEm.seconds) || 0))
    .forEach(c => corpo.appendChild(linha(c.eventoId, el('p', { class: 'meus-texto', texto: '“' + (c.texto || '') + '”' }))));
}

// ---------------------------------------------------------------- por evento
function quando(ts) {
  try { return ts.toDate().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
}

async function contaVou(evento) {
  const s = await getCountFromServer(query(collection(db, 'vou'), where('eventoId', '==', evento)));
  return s.data().count;
}

// Icones no estilo das redes sociais (so contorno; o coracao e o "eu vou" se preenchem quando marcados).
const icone = d => '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const IC = {
  coracao: icone('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>'),
  balao: icone('<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z"/>'),
  vou: icone('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'),
  aviao: icone('<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>'),
  carimbo: icone('<circle cx="12" cy="9" r="6"/><path d="M8.5 14.5L7 21l5-3 5 3-1.5-6.5"/>'),
  sino: icone('<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>')
};
function botaoIcone(cls, svg, rotulo, texto) {
  const b = el('button', { class: 'ico ' + cls, type: 'button', 'aria-label': rotulo, title: rotulo });
  b.innerHTML = svg + (texto ? '<span class="ico-t">' + texto + '</span>' : '');
  const n = el('span', { class: 'ico-n' });
  b.appendChild(n);
  return { b, n, rotulo: r => { b.setAttribute('aria-label', r); b.title = r; } };
}
function aviso(msg) {
  let t = document.getElementById('aviso-flut');
  if (!t) { t = el('div', { id: 'aviso-flut', class: 'aviso-flut aviso-evento', role: 'status' }); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(aviso._t); aviso._t = setTimeout(() => t.classList.remove('on'), 2200);
}

// ---- comentarios no estilo do Instagram: foto, nome, tempo, curtir, responder
const fotosCom = {};
const CORES_COM = ['#1079aa', '#8e74c8', '#d281aa', '#e59a10', '#2f9e7e'];
async function carregaFotosCom(uids) {
  const novos = [...new Set(uids)].filter(u => u && !(u in fotosCom));
  await Promise.all(novos.map(async u => { try { const sn = await getDoc(doc(db, 'perfisPublicos', u)); fotosCom[u] = sn.exists() ? (sn.data().foto || '') : ''; } catch (e) { fotosCom[u] = ''; } }));
}
function avatarCom(nome, uid, pequeno) {
  const n = (nome || '?').trim(); let h = 0; for (const ch of (uid || n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = el('span', { class: 'com-av' + (pequeno ? ' p' : ''), 'aria-hidden': 'true' });
  a.style.background = CORES_COM[h % CORES_COM.length];
  const f = fotosCom[uid];
  if (f) { const i = document.createElement('img'); i.src = f; i.alt = ''; i.referrerPolicy = 'no-referrer'; a.appendChild(i); } else a.textContent = n.charAt(0).toUpperCase();
  return a;
}
function haCom(ts) {
  if (!ts || !ts.seconds) return 'agora';
  const sg = Math.max(0, Date.now() / 1000 - ts.seconds);
  if (sg < 60) return 'agora';
  if (sg < 3600) return 'há ' + Math.round(sg / 60) + ' min';
  if (sg < 86400) return 'há ' + Math.round(sg / 3600) + ' h';
  if (sg < 86400 * 7) { const d = Math.round(sg / 86400); return 'há ' + d + (d === 1 ? ' dia' : ' dias'); }
  if (sg < 86400 * 30) return 'há ' + Math.round(sg / 604800) + ' sem';
  return new Date(ts.seconds * 1000).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}
const CORACAO_PEQ = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>';
document.addEventListener('click', () => document.querySelectorAll('.com-menu').forEach(m => { m.hidden = true; }));

function hidrata(card) {
  if (!card || card.dataset.com === '1') return;
  const evento = card.getAttribute('data-evento');
  if (!evento) return;
  card.dataset.com = '1';
  const fim = card.getAttribute('data-fim') || '';
  const passou = !!fim && fim < hojeIso();
  const serie = card.getAttribute('data-serie') || '';
  const titulo = (card.querySelector('h3') || {}).textContent || 'Evento';
  const gate = faz => { if (!usuario) return abreModal('entrar', faz); if (!perfil) return abreModal('perfil', faz); faz(); };

  // ---- barra de icones (esquerda: curtir, comentar, eu vou, compartilhar; direita: agenda, como chegar, percurso)
  const L = botaoIcone('ico-curtir', IC.coracao, 'Curtir este evento', 'Curtir');
  const C = botaoIcone('ico-com', IC.balao, 'Comentar', 'Comentar');
  const V = botaoIcone('ico-vou', IC.vou, 'Eu vou', 'Eu vou');
  const S = botaoIcone('ico-comp', IC.aviao, 'Compartilhar', 'Compartilhar');
  const esq = el('div', { class: 'com-esq' }, L.b, C.b);
  if (!passou) esq.appendChild(V.b);
  esq.appendChild(S.b);
  const dir = el('div', { class: 'com-dir' });
  const ac = card.querySelector('.ev-acoes');
  if (ac) { Array.from(ac.children).forEach(a => dir.appendChild(a)); ac.remove(); }
  const resumo = el('p', { class: 'com-resumo', hidden: '' });
  const lista = el('div', { class: 'com-lista' });
  const placeholder = passou ? 'Como foi? Deixe seu comentário' : 'Deixe sua pergunta ou comentário';
  const ta = el('textarea', { maxlength: '500', rows: '1', placeholder, 'aria-label': 'Seu comentário' });
  const erro = el('p', { class: 'com-erro', role: 'alert' });
  const enviar = el('button', { class: 'com-btn com-enviar', type: 'button', texto: 'Enviar' });
  enviar.hidden = true;
  const form = el('div', { class: 'com-form' }, ta, el('div', { class: 'com-form-linha' }, erro, enviar));
  const mostraEnviar = () => { enviar.hidden = !ta.value.trim(); ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 78) + 'px'; };
  ta.addEventListener('input', mostraEnviar);
  ta.addEventListener('change', mostraEnviar);
  const bloco = el('div', { class: 'com' }, el('div', { class: 'com-barra' }, esq, dir), resumo, lista, form);
  card.appendChild(bloco);

  // ---- resumo: "12 pessoas curtiram · 8 vão"
  let nCurt = 0, nVouN = 0;
  function pintaResumo() {
    const partes = [];
    if (nCurt) partes.push(nCurt === 1 ? '1 pessoa curtiu' : nCurt + ' pessoas curtiram');
    if (nVouN && !passou) partes.push(nVouN === 1 ? '1 pessoa vai' : nVouN + ' pessoas vão');
    resumo.textContent = partes.join(' · ');
    if (partes.length) resumo.removeAttribute('hidden'); else resumo.setAttribute('hidden', '');
  }

  // ---- curtir
  let curti = false;
  const idCurt = () => evento + '__' + usuario.uid;
  function pintaCurtir() {
    L.b.classList.toggle('on', curti);
    L.n.textContent = nCurt ? String(nCurt) : '';
    L.b.querySelector('svg').setAttribute('fill', curti ? 'currentColor' : 'none');
    L.rotulo(curti ? 'Descurtir este evento' : 'Curtir este evento');
    pintaResumo();
  }
  async function atualizaCurtir() {
    try {
      nCurt = (await getCountFromServer(query(collection(db, 'curtidasEvento'), where('eventoId', '==', evento)))).data().count;
      curti = !!(usuario && perfil) && (await getDoc(doc(db, 'curtidasEvento', idCurt()))).exists();
    } catch (e) { /* mantem o que tinha */ }
    pintaCurtir();
  }
  L.b.addEventListener('click', () => gate(async () => {
    const antes = curti;
    curti = !curti; nCurt = Math.max(0, nCurt + (curti ? 1 : -1)); pintaCurtir();
    try {
      if (curti) await setDoc(doc(db, 'curtidasEvento', idCurt()), { eventoId: evento, uid: usuario.uid, criadoEm: serverTimestamp() });
      else await deleteDoc(doc(db, 'curtidasEvento', idCurt()));
    } catch (e) { curti = antes; nCurt = Math.max(0, nCurt + (curti ? 1 : -1)); pintaCurtir(); alert(msgErro(e)); }
  }));

  // ---- compartilhar (abre o evento pelo endereco)
  S.b.addEventListener('click', async () => {
    const url = location.origin + '/agenda/?evento=' + encodeURIComponent(evento);
    try {
      if (navigator.share) { await navigator.share({ title: titulo, text: 'Olha esse evento em Fortaleza: ' + titulo, url }); return; }
      await navigator.clipboard.writeText(url); aviso('Link copiado');
    } catch (e) { if (e && e.name !== 'AbortError') { try { await navigator.clipboard.writeText(url); aviso('Link copiado'); } catch (e2) { aviso(url); } } }
  });

  // ---- comentar: o icone leva para a caixa
  C.b.addEventListener('click', () => { ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => ta.focus({ preventScroll: true }), 350); });

  // ---- eu vou
  let vou = false;
  const idVou = () => evento + '__' + usuario.uid;
  async function atualizaVou() {
    try {
      nVouN = await contaVou(evento);
      V.n.textContent = nVouN ? String(nVouN) : '';
      if (usuario && perfil) { const s = await getDoc(doc(db, 'vou', idVou())); vou = s.exists(); } else vou = false;
    } catch (e) { /* mantem */ }
    V.b.classList.toggle('on', vou);
    V.rotulo(vou ? 'Eu vou (clique para desmarcar)' : 'Eu vou');
    pintaResumo();
  }
  V.b.addEventListener('click', () => gate(async () => {
    try {
      if (vou) await deleteDoc(doc(db, 'vou', idVou()));
      else await setDoc(doc(db, 'vou', idVou()), { eventoId: evento, uid: usuario.uid, criadoEm: serverTimestamp() });
      await atualizaVou();
    } catch (e) { alert(msgErro(e)); }
  }));

  // ---- evento que ja passou: "eu fui" (carimbo no passaporte) e "tenho interesse" na proxima edicao
  let tenhoInt = false, bInt = null;
  const idInt = () => serie + '__' + usuario.uid;
  async function atualizaInt() {
    if (!bInt) return;
    try {
      tenhoInt = !!(usuario && perfil) && (await getDoc(doc(db, 'interesses', idInt()))).exists();
      bInt.b.classList.toggle('on', tenhoInt);
      bInt.rotulo(tenhoInt ? 'Interesse marcado (clique para desmarcar)' : 'Tenho interesse numa próxima edição');
    } catch (e) { /* sem estado */ }
  }
  if (passou && serie) {
    bInt = botaoIcone('ico-int', IC.sino, 'Tenho interesse numa próxima edição');
    esq.appendChild(bInt.b);
    bInt.b.addEventListener('click', () => gate(async () => {
      try {
        if (tenhoInt) await deleteDoc(doc(db, 'interesses', idInt()));
        else await setDoc(doc(db, 'interesses', idInt()), { serie, uid: usuario.uid, criadoEm: serverTimestamp() });
        await atualizaInt();
        if (tenhoInt) alert('Combinado! Quando esse evento acontecer de novo, ele aparece em "Meus eventos".');
      } catch (e) { alert(msgErro(e)); }
    }));
    atualizaInt();
  }
  if (passou) {
    let fui = false;
    const F = botaoIcone('ico-fui', IC.carimbo, 'Eu fui (carimbo no passaporte)');
    esq.insertBefore(F.b, S.b);
    const idFui = () => evento + '__' + usuario.uid;
    const atualizaFui = async () => {
      try {
        fui = !!(usuario && perfil) && (await getDoc(doc(db, 'fui', idFui()))).exists();
        F.b.classList.toggle('on', fui);
        F.rotulo(fui ? 'Carimbo no passaporte (clique para desmarcar)' : 'Eu fui (carimbo no passaporte)');
      } catch (e) { /* sem estado */ }
    };
    card._fui = atualizaFui;
    atualizaFui();
    F.b.addEventListener('click', () => gate(async () => {
      try {
        if (fui) { await deleteDoc(doc(db, 'fui', idFui())); await atualizaFui(); return; }
        await setDoc(doc(db, 'fui', idFui()), { eventoId: evento, uid: usuario.uid, criadoEm: serverTimestamp() });
        await atualizaFui();
        if (confirm('Carimbo guardado no seu Passaporte Vivasso! Quer ver o passaporte agora?')) location.href = '/passaporte/';
      } catch (e) { alert(msgErro(e)); }
    }));
  }

  // ---- comentarios: ja aparecem (os 3 mais recentes) com foto, curtir, responder e menu
  let todos = false, respondendo = null;
  const avisoResp = el('div', { class: 'com-resp-aviso', hidden: '' });
  form.insertBefore(avisoResp, ta);
  function paraResposta(pai, nome) {
    respondendo = { id: pai, nome };
    avisoResp.textContent = '';
    avisoResp.appendChild(document.createTextNode('Respondendo a ' + nome + ' · '));
    avisoResp.appendChild(el('button', { class: 'com-link', type: 'button', texto: 'cancelar', onclick: () => { respondendo = null; avisoResp.setAttribute('hidden', ''); ta.placeholder = placeholder; } }));
    avisoResp.removeAttribute('hidden');
    ta.placeholder = 'Escreva sua resposta';
    if (!ta.value.trim()) ta.value = '@' + nome + ' ';
    ta.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setTimeout(() => { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }, 350);
  }
  async function desenhaLista() {
    let docs = [], likes = [];
    try {
      const [s1, s2] = await Promise.all([
        getDocs(query(collection(db, 'comentarios'), where('eventoId', '==', evento), limit(200))),
        getDocs(query(collection(db, 'curtidasComentario'), where('eventoId', '==', evento), limit(1000))).catch(() => ({ docs: [] }))
      ]);
      docs = s1.docs.map(d => ({ id: d.id, ...d.data() })); likes = s2.docs.map(d => d.data());
    } catch (e) { return; }
    await carregaFotosCom(docs.map(d => d.uid));
    const cont = {}, meus = new Set();
    likes.forEach(l => { cont[l.comentarioId] = (cont[l.comentarioId] || 0) + 1; if (usuario && l.uid === usuario.uid) meus.add(l.comentarioId); });
    const ids = new Set(docs.map(d => d.id)), filhas = {}, raiz = [];
    docs.forEach(d => { if (d.respondeA && ids.has(d.respondeA)) (filhas[d.respondeA] = filhas[d.respondeA] || []).push(d); else raiz.push(d); });
    const seg = t => (t && t.seconds) || 0;
    raiz.sort((a, b) => seg(b.criadoEm) - seg(a.criadoEm));
    Object.values(filhas).forEach(l => l.sort((a, b) => seg(a.criadoEm) - seg(b.criadoEm)));
    C.n.textContent = docs.length ? String(docs.length) : '';

    const linha = (c, resposta) => {
      const meu = usuario && c.uid === usuario.uid;
      const nL = cont[c.id] || 0, curtiu = meus.has(c.id);
      const meta = el('div', { class: 'com-item-meta' }, el('span', { texto: haCom(c.criadoEm) }));
      if (nL) meta.appendChild(el('span', { class: 'com-curtidas', texto: nL === 1 ? '1 curtida' : nL + ' curtidas' }));
      meta.appendChild(el('button', { class: 'com-resp', type: 'button', texto: 'Responder', onclick: () => paraResposta(resposta ? c.respondeA : c.id, c.apelido || 'Alguém') }));
      const menu = el('div', { class: 'com-menu', hidden: '' });
      const mb = el('button', { class: 'com-mais', type: 'button', 'aria-label': 'Mais opções', texto: '···' });
      mb.addEventListener('click', ev => { ev.stopPropagation(); const abre = menu.hasAttribute('hidden'); document.querySelectorAll('.com-menu').forEach(m => { m.hidden = true; }); if (abre) menu.removeAttribute('hidden'); });
      menu.appendChild(meu
        ? el('button', { type: 'button', texto: 'Apagar', onclick: async () => { menu.hidden = true; if (!confirm('Apagar este comentário?')) return; try { await deleteDoc(doc(db, 'comentarios', c.id)); desenhaLista(); } catch (e) { alert(msgErro(e)); } } })
        : el('button', { type: 'button', texto: 'Denunciar', onclick: async () => {
            menu.hidden = true;
            if (!usuario || !perfil) return abreModal(usuario ? 'perfil' : 'entrar');
            try { await addDoc(collection(db, 'denuncias'), { comentarioId: c.id, uid: usuario.uid, motivo: '', criadoEm: serverTimestamp() }); alert('Obrigado. A equipe da Vivasso vai olhar.'); } catch (e) { alert(msgErro(e)); }
          } }));
      meta.append(mb, menu);
      const cor = el('button', { class: 'com-c-curtir' + (curtiu ? ' on' : ''), type: 'button', 'aria-label': curtiu ? 'Descurtir comentário' : 'Curtir comentário', title: curtiu ? 'Descurtir' : 'Curtir' });
      cor.innerHTML = CORACAO_PEQ; if (curtiu) cor.firstChild.setAttribute('fill', 'currentColor');
      cor.addEventListener('click', () => gate(async () => {
        const ref = doc(db, 'curtidasComentario', c.id + '__' + usuario.uid);
        cor.disabled = true;
        try {
          if (curtiu) await deleteDoc(ref);
          else await setDoc(ref, { comentarioId: c.id, eventoId: evento, uid: usuario.uid, criadoEm: serverTimestamp() });
          await desenhaLista();
        } catch (e) { cor.disabled = false; alert(msgErro(e)); }
      }));
      return el('div', { class: 'com-item' + (resposta ? ' resp' : '') },
        avatarCom(c.apelido, c.uid, resposta),
        el('div', { class: 'com-corpo' }, el('p', { class: 'com-item-texto' }, el('strong', { texto: c.apelido || 'Alguém' }), ' ' + (c.texto || '')), meta),
        cor);
    };

    lista.textContent = '';
    if (raiz.length > 3 && !todos) {
      lista.appendChild(el('button', { class: 'com-link com-todos', type: 'button', texto: 'Ver todos os ' + raiz.length + ' comentários', onclick: () => { todos = true; desenhaLista(); } }));
    }
    (todos ? raiz : raiz.slice(0, 3)).forEach(c => { lista.appendChild(linha(c, false)); (filhas[c.id] || []).forEach(r => lista.appendChild(linha(r, true))); });
  }

  enviar.addEventListener('click', () => {
    const texto = ta.value.trim();
    if (!texto) return;
    gate(async () => {
      erro.textContent = ''; enviar.disabled = true;
      try {
        const b = writeBatch(db);
        b.update(doc(db, 'usuarios', usuario.uid), { apelido: perfil.apelido, ultimoComentario: serverTimestamp() });
        const dados = { eventoId: evento, uid: usuario.uid, apelido: perfil.apelido, texto, criadoEm: serverTimestamp() };
        if (respondendo) dados.respondeA = respondendo.id;
        b.set(doc(collection(db, 'comentarios')), dados);
        await b.commit();
        ta.value = ''; mostraEnviar(); respondendo = null; avisoResp.setAttribute('hidden', ''); ta.placeholder = placeholder;
        await desenhaLista();
      } catch (e) { erro.textContent = msgErro(e); }
      enviar.disabled = false;
    });
  });

  card._atualiza = () => { atualizaCurtir(); atualizaVou(); atualizaInt(); desenhaLista(); if (card._fui) card._fui(); };
  atualizaCurtir(); atualizaVou(); desenhaLista();
}

function hidrataTudo() { document.querySelectorAll('#cal-dia .cal-card[data-evento]').forEach(hidrata); }
function atualizaTudo() { document.querySelectorAll('#cal-dia .cal-card[data-evento]').forEach(c => c._atualiza && c._atualiza()); }

// ---------------------------------------------------------------- inicio
const painel = document.getElementById('cal-dia');
if (painel) new MutationObserver(hidrataTudo).observe(painel, { childList: true });
let liberaPronto;
const prontoP = new Promise(r => { liberaPronto = r; });
import(new URL('./notificacoes.js', import.meta.url).href + new URL(import.meta.url).search).then(m => m.inicia({ db, sessao })).catch(() => {});
onAuthStateChanged(auth, async u => {
  usuario = u;
  try { if (u) localStorage.setItem('vivasso_conta', '1'); else localStorage.removeItem('vivasso_conta'); } catch (e) {}
  await carregaPerfil(); pronto = true; desenhaConta(); atualizaTudo(); liberaPronto(); carregaGostosCal();
});
export async function abrirEntrar() {
  await prontoP;
  if (!usuario) abreModal('entrar');
  else if (!perfil) abreModal('perfil');
  else { const b = $('#conta-nav .nav-entrar'); if (b) b.click(); }
}
document.addEventListener('click', e => {
  const m = $('#conta-nav .conta-menu');
  if (m && !m.hasAttribute('hidden') && !e.target.closest('#conta-nav')) m.setAttribute('hidden', '');
});
desenhaConta();
hidrataTudo();
