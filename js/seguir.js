// Seguir pessoas no feed: guarda quem a pessoa segue e conta seguidores.
// Cada par vira um documento "seguindo/<quem segue>__<quem e seguida>". Quem liga tudo e o feed.js ou o sininho.
import { collection, doc, getDocs, getCountFromServer, setDoc, deleteDoc, query, where, limit, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

let db = null, sessao = null, meus = null, paraUid = null, carregando = null;
const quando = new Map(); // uid -> segundos de quando comecei a seguir

export function liga(banco, sessaoFn) { db = banco; sessao = sessaoFn; }

function euMesmo() { const s = sessao ? sessao() : {}; return s.usuario && s.perfil ? s.usuario.uid : null; }

// Conjunto de uids que eu sigo (guardado em memoria; recarrega se a pessoa trocar de conta).
export async function carregaSeguindo() {
  const eu = euMesmo();
  if (!eu) { meus = new Set(); paraUid = null; return meus; }
  if (meus && paraUid === eu) return meus;
  if (carregando && paraUid === eu) return carregando;
  paraUid = eu;
  carregando = getDocs(query(collection(db, 'seguindo'), where('seguidor', '==', eu), limit(500)))
    .then(s => { meus = new Set(s.docs.map(d => d.data().seguido)); quando.clear(); s.docs.forEach(d => { const t = d.data().criadoEm; quando.set(d.data().seguido, t && t.seconds ? t.seconds : 0); }); carregando = null; return meus; })
    .catch(() => { carregando = null; meus = new Set(); return meus; });
  return carregando;
}

export const desdeQuando = uid => quando.get(uid) || 0;

export async function sigo(alvo) { return (await carregaSeguindo()).has(alvo); }

export async function seguir(alvo) {
  const eu = euMesmo(); if (!eu || !alvo || alvo === eu) throw new Error('sem conta');
  await setDoc(doc(db, 'seguindo', eu + '__' + alvo), { seguidor: eu, seguido: alvo, criadoEm: serverTimestamp() });
  (await carregaSeguindo()).add(alvo); quando.set(alvo, Math.floor(Date.now() / 1000) - 5);
  document.dispatchEvent(new CustomEvent('vivasso:seguindo', { detail: { alvo, seguindo: true } }));
}

export async function deixar(alvo) {
  const eu = euMesmo(); if (!eu || !alvo) throw new Error('sem conta');
  await deleteDoc(doc(db, 'seguindo', eu + '__' + alvo));
  (await carregaSeguindo()).delete(alvo);
  document.dispatchEvent(new CustomEvent('vivasso:seguindo', { detail: { alvo, seguindo: false } }));
}

// Quantas pessoas seguem essa pessoa e quantas ela segue.
export async function contagens(uid) {
  const [a, b] = await Promise.all([
    getCountFromServer(query(collection(db, 'seguindo'), where('seguido', '==', uid))),
    getCountFromServer(query(collection(db, 'seguindo'), where('seguidor', '==', uid)))
  ]);
  return { seguidores: a.data().count, seguindo: b.data().count };
}
