#!/usr/bin/env python3
"""Gera o site estático da Vivasso.

Lê os textos em content/ e escreve as páginas em HTML:
  content/posts/*.md   -> /blog/<slug>/index.html e /blog/index.html
  content/pages/*.md   -> /<slug>/index.html (privacidade, cookies, termos)
  templates/home.html  -> /index.html

Uso: python build.py
Sem dependências externas.
"""
import html
import json
import os
import re
import time
from datetime import date
from pathlib import Path

ROOT = Path(__file__).parent
SITE_URL = "https://vivasso.com.br"
VERSAO = str(int(time.time()))
# O e-mail de contato nao fica escrito aqui: vem da variavel de ambiente VIVASSO_EMAIL do computador.
# Para definir (uma vez, no PowerShell):  setx VIVASSO_EMAIL "o-email-de-contato"   (depois feche e abra o terminal)
EMAIL = os.environ.get("VIVASSO_EMAIL", "").strip()
if not EMAIL:
    raise SystemExit("Falta definir VIVASSO_EMAIL (e-mail de contato do site). Veja o comentario no inicio do build.py.")
INSTAGRAM = "https://instagram.com/souvivasso"
# Para voltar com o video no topo: troque para True e rode build.py (os arquivos estao em assets/video).
HERO_VIDEO_ATIVO = False
WHATSAPP = "https://wa.me/558597712114?text=Oi!%20Estou%20no%20site%20da%20Vivasso%20e%20preciso%20falar%20com%20uma%20atendente."
# Para voltar com Revista, Jogos e Serviços no menu e no Google: troque para True e rode build.py.
MENU_COMPLETO = False
PAGINAS_SECUNDARIAS = {"/revista/", "/jogos/", "/jogos/respira/", "/servicos/", "/parceiros/"}
PAGINAS_OCULTAS = {"/cupons/", "/selos/", "/admin/", "/conta/"} | (set() if MENU_COMPLETO else PAGINAS_SECUNDARIAS)
PAGINAS_COM_SELOS = {"/agenda/", "/cupons/", "/selos/", "/jogos/", "/jogos/respira/"}

CATEGORIAS = [
    ("movimento", "Bem-estar"),
    ("mente", "Mente e emoção"),
    ("comer-bem", "Gastronomia"),
    ("passeios", "Palco e Música"),
    ("encontros", "Feiras e Família"),
    ("cupons", "Cupons"),
]
CAT_NOME = dict(CATEGORIAS)
MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
         "agosto", "setembro", "outubro", "novembro", "dezembro"]


# ---------- utilidades ----------

def esc(s):
    return html.escape(s or "", quote=True)


def data_extenso(iso):
    y, m, d = (int(x) for x in iso.split("-"))
    return f"{d} de {MESES[m - 1]} de {y}"


def front_matter(texto):
    m = re.match(r"^---\n(.*?)\n---\n?(.*)$", texto, re.S)
    if not m:
        return {}, texto
    meta = {}
    for linha in m.group(1).splitlines():
        if ":" in linha:
            k, v = linha.split(":", 1)
            meta[k.strip()] = v.strip()
    return meta, m.group(2)


def inline(t):
    t = esc(t)
    t = re.sub(r"!\[([^\]]*)\]\(([^)]+)\)", r'<img src="\2" alt="\1" loading="lazy">', t)
    t = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', t)
    t = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", t)
    return t


def markdown(texto):
    """Conversor mínimo: títulos, listas, citações, imagens e parágrafos."""
    saida, lista = [], []

    def fecha_lista():
        if lista:
            saida.append("<ul>" + "".join(f"<li>{inline(i)}</li>" for i in lista) + "</ul>")
            lista.clear()

    for bloco in re.split(r"\n\s*\n", texto.strip()):
        linhas = [l for l in bloco.splitlines() if l.strip()]
        if not linhas:
            continue
        if all(l.lstrip().startswith("- ") for l in linhas):
            lista.extend(l.lstrip()[2:] for l in linhas)
            fecha_lista()
        elif linhas[0].startswith("### "):
            saida.append(f"<h3>{inline(linhas[0][4:])}</h3>")
        elif linhas[0].startswith("## ") or linhas[0].startswith("# "):
            saida.append(f"<h2>{inline(linhas[0].lstrip('# '))}</h2>")
        elif linhas[0].startswith("> "):
            saida.append("<blockquote>" + inline(" ".join(l[2:] for l in linhas)) + "</blockquote>")
        else:
            saida.append(f"<p>{inline(' '.join(linhas))}</p>")
    return "\n".join(saida)


# ---------- layout comum ----------

# Fontes hospedadas no proprio site (sem piscar ao carregar): o texto so aparece quando a fonte ja esta pronta.
_FD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "fonts")
FONTES_HEAD = "".join('<link rel="preload" href="/assets/fonts/%s" as="font" type="font/woff2" crossorigin>\n' % n for n in open(os.path.join(_FD, "preload.txt")).read().split()) + "<style>" + open(os.path.join(_FD, "fonts.css.txt"), encoding="utf-8").read() + "</style>"

BANDEIRA_BR = '<svg viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" fill="#009b3a"/><path d="M14 2.6 25 10 14 17.4 3 10z" fill="#ffdf00"/><circle cx="14" cy="10" r="4.2" fill="#002776"/></svg>'
BANDEIRA_US = '<svg viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" fill="#fff"/>' + "".join('<rect y="%.2f" width="28" height="1.54" fill="#b22234"/>' % (i * 3.077) for i in range(7)) + '<rect width="12" height="10.8" fill="#3c3b6e"/></svg>'
LANG_SW = ('<div class="lang-sw" role="group" aria-label="Idioma"><button type="button" class="lang-btn on" data-l="pt" aria-label="Português" title="Português" aria-pressed="true">' + BANDEIRA_BR
           + '</button><button type="button" class="lang-btn" data-l="en" aria-label="English" title="English" aria-pressed="false">' + BANDEIRA_US + '</button></div>')


def header(home):
    prefixo = "" if home else "/"
    return f"""<header class="nav" id="nav">
  <a class="logo" href="/" aria-label="Vivasso, página inicial">
    <img class="logo-on-dark" src="/assets/marca-branco.png" alt="Vivasso">
    <img class="logo-on-light" src="/assets/marca-preto.png" alt="">
  </a>
  <button class="nav-toggle" id="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-links" aria-label="Abrir menu"><span></span><span></span><span></span></button>
  <nav class="nav-links" id="nav-links" aria-label="Principal">
    <a href="/">Início</a>
    <a href="/soul/">Soul Experience</a>
    {"" if not MENU_COMPLETO else '<a href="/revista/">Revista</a>'}
    <a href="/agenda/">Calendário</a>
    <a href="/sobre/">Sobre nós</a>
    {"" if not MENU_COMPLETO else '<a href="/jogos/">Jogos</a><a href="/servicos/">Serviços</a>'}
    <span id="conta-nav" class="conta-nav" data-modulo="/js/comunidade.js?v={VERSAO}"><button type="button" class="nav-entrar" id="nav-entrar-estatico">Entrar / Cadastrar-se</button></span><script>try{{if(localStorage.getItem('vivasso_conta')==='1'){{var b=document.getElementById('nav-entrar-estatico');if(b){{var a=document.createElement('a');a.className='nav-entrar';a.href='/conta/';a.textContent='Minha conta';b.parentNode.replaceChild(a,b);var n=+localStorage.getItem('vivasso_notif')||0,s=document.createElement('div');s.className='notif';s.id='notif-sino';s.innerHTML='<button type="button" class="notif-btn" aria-label="Notificações" aria-haspopup="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg><span class="notif-badge"'+(n?'':' hidden')+'>'+(n>9?'9+':n)+'</span></button><div class="notif-painel" hidden></div>';if(window.innerWidth<=860){{var t=document.getElementById('nav-toggle');t.parentNode.insertBefore(s,t)}}else{{a.parentNode.insertBefore(s,a)}}}}}}}}catch(e){{}}</script>
  </nav>
  {LANG_SW}
</header>"""


def footer(home):
    curva = """<svg class="curve curve-top" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0,0 L1440,0 L1440,40 C1180,110 820,60 520,90 C300,110 120,70 0,40 Z" fill="var(--paper)"/>
    </svg>"""
    return f"""<footer class="site-footer">
  {curva}
  <div class="wrap footer-grid">
    <div class="footer-brand">
      <img class="logo-footer" src="/assets/logo-branco.png" alt="Vivasso, viva sua marca viva">
      <p>Agência e produtora de eventos de wellness. Bem-estar para o corpo, a mente e a cidade.</p>
    </div>
    <nav aria-label="Navegue">
      <h4>Navegue</h4>
      <a href="/soul/">Soul Experience</a>
      {"" if not MENU_COMPLETO else '<a href="/revista/">Revista</a>'}
      <a href="/agenda/">Calendário</a>
      <a href="/sobre/">Sobre nós</a>
      <a href="/publique/">Publique seu evento</a>
      <a href="/passaporte/">Passaporte Vivasso</a>
      {"" if not MENU_COMPLETO else '<a href="/jogos/">Jogos</a><a href="/servicos/">Serviços</a>'}
      <a href="/#contato">Contato</a>
    </nav>
    <nav aria-label="Informações legais">
      <h4>Legal</h4>
      <a href="/privacidade/">Política de Privacidade</a>
      <a href="/termos/">Termos de Uso</a>
      <a href="/cookies/">Política de Cookies</a>
      <button type="button" class="linklike" data-cookie-open>Gerenciar cookies</button>
    </nav>
    <nav aria-label="Contato" id="contato">
      <h4>Fale com a gente</h4>
      <a href="mailto:{EMAIL}">{EMAIL}</a>
      <a href="{INSTAGRAM}" target="_blank" rel="noopener">@souvivasso</a>
      <a href="{WHATSAPP}" target="_blank" rel="noopener">WhatsApp (85) 99771-2114</a>
    </nav>
  </div>
  <div class="wrap footer-bottom">
    <small>© {date.today().year} Vivasso. CNPJ 67.631.274/0001-50. Todos os direitos reservados.</small>
    <small>Marcas e imagens de terceiros pertencem aos seus respectivos titulares.</small>
  </div>
</footer>"""


FLUTUANTES = f"""<div class="flutuantes" aria-label="Compartilhar e falar com a Vivasso">
  <button type="button" class="flut flut-compartilhar" id="flut-compartilhar" aria-label="Compartilhar o site" title="Compartilhar"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg></button>
  <a class="flut flut-instagram" href="{INSTAGRAM}" target="_blank" rel="noopener" aria-label="Instagram da Vivasso" title="Instagram"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg></a>
  <a class="flut flut-whatsapp" href="{WHATSAPP}" target="_blank" rel="noopener" aria-label="Chamar a Vivasso no WhatsApp" title="WhatsApp"><svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg></a>
</div>"""

COOKIE_BANNER = """<div class="cookie" id="cookie" role="dialog" aria-live="polite" aria-label="Aviso de cookies" hidden>
  <p><strong>Cookies, rapidinho.</strong> Usamos cookies essenciais para o site funcionar e, se você deixar, cookies de estatísticas para melhorar o conteúdo. Saiba mais na <a href="/cookies/">Política de Cookies</a>.</p>
  <div class="cookie-actions">
    <button type="button" class="pill pill-sm pill-dark" data-cookie="all">Aceitar tudo</button>
    <button type="button" class="pill pill-sm pill-outline" data-cookie="essential">Só os essenciais</button>
  </div>
</div>"""


def pagina(titulo, descricao, corpo, caminho, home=False, extra_head="", body_class=""):
    url = SITE_URL + caminho
    oculta = caminho in PAGINAS_OCULTAS or (not MENU_COMPLETO and caminho.startswith("/revista/"))
    if oculta:
        extra_head += '<meta name="robots" content="noindex">'
    selos = f'<script src="/js/selos.js?v={VERSAO}"></script>\n' if caminho in PAGINAS_COM_SELOS else ""
    titulo_completo = "Vivasso | viva sua marca viva" if home else f"{titulo} | Vivasso"
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<title>{esc(titulo_completo)}</title>
<meta name="description" content="{esc(descricao)}">
<link rel="canonical" href="{url}">
<link rel="icon" type="image/png" href="/assets/favicon.png">
<meta property="og:type" content="website">
<meta property="og:title" content="{esc(titulo_completo)}">
<meta property="og:description" content="{esc(descricao)}">
<meta property="og:url" content="{url}">
<meta property="og:locale" content="pt_BR">
<meta property="og:image" content="{SITE_URL}/assets/og-image.png">
<meta name="twitter:card" content="summary_large_image">
{FONTES_HEAD}
<script>document.documentElement.classList.add('js');
try{{var n=performance.getEntriesByType('navigation')[0];if(n&&n.type==='reload')document.documentElement.classList.add('recarga');if(n&&n.type==='reload'&&!location.hash&&'scrollRestoration' in history){{history.scrollRestoration='manual';addEventListener('load',function(){{scrollTo({{top:0,behavior:'instant'}})}});scrollTo({{top:0,behavior:'instant'}});}}}}catch(e){{}}</script>
<link rel="stylesheet" href="/css/site.css?v={VERSAO}">
{extra_head}
</head>
<body class="{body_class}">
{header(home)}
<main id="top">
{corpo}
</main>
{footer(home)}
{FLUTUANTES}
{COOKIE_BANNER}
{selos}<script src="/js/entrar.js?v={VERSAO}"></script>
<script src="/js/site.js?v={VERSAO}"></script>
</body>
</html>
"""


# ---------- conteúdo ----------

def carrega_posts():
    posts = []
    for arq in sorted((ROOT / "content" / "posts").glob("*.md")):
        meta, corpo = front_matter(arq.read_text(encoding="utf-8"))
        meta["slug"] = arq.stem
        meta["html"] = markdown(corpo)
        meta.setdefault("category", "movimento")
        meta.setdefault("date", date.today().isoformat())
        posts.append(meta)
    posts.sort(key=lambda p: p["date"], reverse=True)
    return posts


def imagem_cat(slug):
    """Usa assets/categorias/<slug>.jpg se existir; senão, o degradê da categoria."""
    for ext in ("jpg", "jpeg", "png", "webp", "svg"):
        if (ROOT / "assets" / "categorias" / f"{slug}.{ext}").exists():
            return f"/assets/categorias/{slug}.{ext}"
    return None


def estilo_img(url):
    return f' style="background-image:url({esc(url)})"' if url else ""


def cartao_home(cat, posts_cat, indice):
    nome = CAT_NOME[cat]
    classes = f"card g{indice + 1} cat-{cat}"
    if posts_cat:
        p = posts_cat[0]
        capa = p.get("cover") or imagem_cat(cat)
        rotulo = f"{nome} · {p['series']}" if p.get("series") else nome
        return f"""        <a class="{classes}" href="/blog/{p['slug']}/"{estilo_img(capa)}>
          <span class="tag">{esc(rotulo)}</span>
          <h3>{esc(p['title'])}</h3>
          <i class="arrow">→</i>
        </a>"""
    return f"""        <a class="{classes} empty" href="/blog/?categoria={cat}"{estilo_img(imagem_cat(cat))}>
          <span class="tag">{esc(nome)}</span>
          <h3>Em breve por aqui</h3>
          <i class="arrow">→</i>
        </a>"""


def carrega_destaque():
    """Destaque do topo da capa. Se o arquivo nao existir, usa a materia mais nova."""
    arq = ROOT / "content" / "destaque.md"
    if not arq.exists():
        return None
    meta, _ = front_matter(arq.read_text(encoding="utf-8"))
    return meta if meta.get("title") and meta.get("link") else None


MARCAS = [
    ("aquaclara", "Aquaclara"), ("peso-carnes", "Pesō Carnes Especiais"), ("ts-health", "TS Health Center"),
    ("artcenic", "Artcenic Eventos"), ("doterra", "doTERRA"), ("subli-midia", "Subli Mídia"),
    ("hits-producoes", "Hits Produções"), ("s4-solucoes", "S4 Soluções Visuais"), ("supplements", "Supplements Sports Nutrition"),
    ("imua-ceara", "Imua Ceará Vaca"), ("leloyn", "Le'Loyn"), ("awe", "awe"), ("love-nuts", "LoveNuts"),
    ("rowa-rose", "Rowa"), ("bodytech", "Bodytech"), ("breno-diniz", "Breno Diniz Imóveis"),
    ("cherry-glow", "Cherry Glow"), ("curc-colflex", "Curc Creatina e Colflex Whey"), ("jatoba", "Jatobá Estofados"),
    ("jd-cirurgia", "JD Cirurgia Plástica"), ("madnutz", "MadNutz"), ("moura-dubeux", "Moura Dubeux"),
    ("naturalle-iceup", "Naturalle Iceup"), ("qvino", "Qvino"), ("saladex", "Saladex"), ("shake2go", "Shake2Go"),
]


def html_marcas():
    itens = "".join(f'<span><img src="/assets/marcas/{f}.webp" alt="{esc(n)}" loading="lazy"></span>' for f, n in MARCAS)
    return f'<div class="marcas-grade">{itens}</div>'


def html_mural():
    fotos = [("foto-1", "Convidada na primeira edição do Soul Experience"), ("foto-3", "Kit dos participantes da Pérola Tropical"),
             ("foto-5", "Palestra no Soul Experience"), ("foto-6", "Convidada diante do backdrop do evento"),
             ("foto-4", "Convite da Pérola Tropical"), ("foto-8", "Convidada na noite da Pérola Tropical"),
             ("foto-2", "Cena do Soul Experience")]
    def faixa(lista, sentido):
        a = "".join(f'<img src="/assets/soul/{f}.webp" alt="{esc(n)}" loading="lazy">' for f, n in lista)
        b = "".join(f'<img src="/assets/soul/{f}.webp" alt="" aria-hidden="true" loading="lazy">' for f, n in lista)
        return f'<div class="mural-linha {sentido}"><div class="mural-trilho">{a}{b}</div></div>'
    return f'<div class="mural">{faixa(fotos, "esq")}{faixa(list(reversed(fotos)), "dir")}</div>'


def monta_home(posts):
    hero_card = ""
    destaque = carrega_destaque()
    if destaque:
        externo = destaque["link"].startswith("http")
        alvo = ' target="_blank" rel="noopener"' if externo else ""
        hero_card = f"""<div class="hero-destaque">
      <p class="hero-destaque-titulo">Eventos em destaque</p>
      <a class="hero-card" href="{esc(destaque['link'])}"{alvo}>
        <span class="tag">{esc(destaque.get('label', 'Destaque'))}</span>
        <strong>{esc(destaque['title'])}</strong>
        <small>{esc(destaque.get('subtitle', ''))}</small>
        <i class="arrow">→</i>
      </a>
    </div>"""

    eds = carrega_revista()
    leque = ""
    if eds:
        capas = "".join(
            f'<a class="leque-capa" href="/revista/edicao-{e["num"]}/" aria-label="Abrir a edição {int(e["num"])}">'
            f'<img src="/assets/revista/{e["num"]}/capa.webp" alt="Capa da edição {int(e["num"])} da Viva Vivasso" loading="lazy" '
            f'width="{e["capa_largura"]}" height="{e["capa_altura"]}"></a>' for e in eds[:7])
        leque = (f'<div class="leque">{capas}</div>'
                 f'<p class="leque-dica">{len(eds)} edições publicadas. Passe o mouse ou deslize para ver as capas.</p>')

    HERO_V, HERO_C = "", ""
    if HERO_VIDEO_ATIVO and (ROOT / "assets" / "video" / "hero.mp4").exists():
        v = "?v=" + VERSAO
        tem_cel = (ROOT / "assets" / "video" / "hero-cel.mp4").exists()
        dados = ' data-pc="/assets/video/hero.mp4' + v + '"'
        if tem_cel:
            dados += ' data-cel="/assets/video/hero-cel.mp4' + v + '" data-poster-cel="/assets/video/hero-cel.jpg' + v + '"'
        poster = ' poster="/assets/video/hero.jpg' + v + '"' if (ROOT / "assets" / "video" / "hero.jpg").exists() else ""
        HERO_V = ('<video class="hero-video" autoplay muted loop playsinline preload="metadata"' + poster + dados +
                  ' aria-hidden="true"></video><div class="hero-veu" aria-hidden="true"></div>')
        HERO_C = " com-video"
    corpo = (ROOT / "templates" / "home.html").read_text(encoding="utf-8")
    corpo = corpo.replace("{{HERO_CARD}}", hero_card).replace("{{REVISTA}}", leque).replace("{{CAL_SCRIPTS}}", eventos_json()).replace("{{HERO_VIDEO}}", HERO_V).replace("{{HERO_CLASSE}}", HERO_C).replace("{{MURAL}}", html_mural()).replace("{{MARCAS}}", html_marcas()).replace("{{SOUL_RESUMO}}", html_soul_resumo()).replace("{{VERSAO}}", VERSAO).replace("{{EMAIL}}", EMAIL)
    return pagina(
        "Vivasso",
        "A Vivasso é uma agência e produtora de eventos de wellness em Fortaleza. Criamos o Soul Experience e mostramos o calendário de eventos de bem-estar da cidade.",
        corpo, "/", home=True)


def monta_servicos():
    corpo = f"""  <section class="blog-head">
    <div class="wrap">
      <p class="eyebrow">Serviços</p>
      <h1>Além dos projetos, <span class="hl-serif">trabalhamos com você</span></h1>
      <p>A Vivasso é agência e produtora de eventos, e também atua com marcas, criadores e organizadores de eventos de bem-estar em Fortaleza.</p>
    </div>
  </section>
  <section class="par-ganha">
    <div class="wrap">
      <div class="par-grade serv-pagina">
        <div class="par-item rv"><span>01</span><h3>Captação de patrocínio</h3><p>Montamos propostas e levamos marcas para dentro de eventos de bem-estar, com formato e presença combinados.</p></div>
        <div class="par-item rv"><span>02</span><h3>Agenciamento de influenciadores</h3><p>Conectamos marcas e eventos a criadores de conteúdo do universo wellness em Fortaleza.</p></div>
        <div class="par-item rv"><span>03</span><h3>Direção e produção de eventos</h3><p>Planejamos e conduzimos eventos de bem-estar, da ideia ao dia, como fazemos no Soul Experience.</p></div>
        <div class="par-item rv"><span>04</span><h3>Divulgação na Viva Vivasso</h3><p>Uma edição da revista dedicada ao seu evento ou à sua marca, com curadoria e divulgação.</p></div>
      </div>
      <p class="rv serv-ver"><a class="link" href="/parceiros/">Ver como funciona a parceria com o Soul Experience →</a></p>
    </div>
  </section>
  <section class="par-passos">
    <div class="wrap">
      <p class="eyebrow eyebrow-claro rv">Vamos conversar</p>
      <h2 class="section-title claro rv">Conte o que você precisa</h2>
      <div class="par-botoes rv">
        <a class="pill pill-amarelo" href="{WHATSAPP}" target="_blank" rel="noopener">Falar no WhatsApp</a>
        <a class="link light" href="mailto:{EMAIL}?subject=Quero%20saber%20mais%20sobre%20os%20servi%C3%A7os">Falar por e-mail</a>
      </div>
    </div>
  </section>"""
    return pagina("Serviços", "Captação de patrocínio, agenciamento de influenciadores, direção de eventos e divulgação na revista Viva Vivasso, em Fortaleza.",
                  corpo, "/servicos/", body_class="inner")



FORM_ESPERA_SOUL = "https://docs.google.com/forms/d/18sluF6dnVfAAN5OvZfATSn2jbTiig_eqq9vY5YbmPuo/viewform"


def html_soul_marcas():
    """Todas as marcas que ja passaram pelo Soul, em duas fileiras que andam sozinhas (como no site do Soul)."""
    d = json.loads((ROOT / "content" / "soul_marcas.json").read_text(encoding="utf-8"))
    todas = [("m1d", f, n) for f, n in d["m1"]] + [("m2", f, n) for f, n in d["m2"]]
    # alterna as edicoes para as duas fileiras ficarem misturadas
    mix = []
    for i in range(max(len(d["m1"]), len(d["m2"]))):
        if i < len(d["m1"]):
            mix.append(("m1d", d["m1"][i][0], d["m1"][i][1]))
        if i < len(d["m2"]):
            mix.append(("m2", d["m2"][i][0], d["m2"][i][1]))
    linhas = [mix[0::2], mix[1::2]]
    ig = json.loads((ROOT / "content" / "soul_marcas_ig.json").read_text(encoding="utf-8"))
    saida = ""
    for k, itens in enumerate(linhas):
        reais = "".join(f'<span title="{esc(n)}"' + (f' data-ig="{ig[f]}"' if f in ig else '') + f'><img src="/assets/soul/{pasta}/{f}.webp" alt="{esc(n)}" loading="lazy"></span>' for pasta, f, n in itens)
        copia = "".join(f'<span aria-hidden="true"><img src="/assets/soul/{pasta}/{f}.webp" alt="" loading="lazy"></span>' for pasta, f, n in itens)
        classe = "sp-marcas-linha" + (" inversa" if k == 1 else "")
        saida += f'<div class="{classe}" data-titulo="Marcas que já passaram pelo Soul Experience" style="--dur:{110 + 12 * k}s"><div class="sp-marcas-trilho">{reais}{copia}</div></div>'
    return saida


def html_soul_fotos():
    """Melhores fotos das duas edicoes (gente, atividades e marcas); cada foto leva para a edicao dela."""
    mix = [("f2", "e2-018", 2), ("f1", "e1-021", 1), ("f2", "e2-053", 2), ("f1", "e1-117", 1),
           ("f2", "e2-070", 2), ("f1", "e1-042", 1), ("f2", "e2-027", 2)]
    nome = {1: "Pérola Tropical", 2: "Circuito das Estações"}
    reais = "".join(f'<button type="button" class="sr-foto" data-g="/assets/soul/{p}/{a}.webp" data-ed="{ed}" aria-label="Ampliar foto do {nome[ed]}"><img src="/assets/soul/{p}/{a}-s.webp" alt="Foto do {nome[ed]}" loading="lazy"></button>' for p, a, ed in mix)
    lb = ('<div class="lb lb-home" id="lb-home" hidden role="dialog" aria-modal="true" aria-label="Foto ampliada">'
          '<button class="lb-x" type="button" aria-label="Fechar">×</button>'
          '<button class="lb-seta lb-a" type="button" aria-label="Foto anterior">‹</button>'
          '<img id="lbh-img" alt="">'
          '<button class="lb-seta lb-p" type="button" aria-label="Próxima foto">›</button>'
          '<a class="lb-baixar" id="lbh-ver" href="/soul/">Ver todas as fotos desta edição</a></div>')
    return f'<div class="wrap"><div class="sr-fotos" aria-label="Fotos das edições do Soul Experience">{reais}</div></div>{lb}'


def html_soul_resumo():
    return f"""<section class="sr" id="soul-resumo">
    <div class="wrap">
      <div class="sr-topo">
        <img class="sr-logo" src="/assets/soul/logo-soul.png" alt="Soul Experience: uma pausa, um respiro, um encontro" width="575" height="375">
        <p>Um encontro de bem-estar que reúne movimento, marcas e pessoas em experiências pensadas para a gente se cuidar junto. Nasceu para celebrar o bem-estar em todas as suas dimensões.</p>
        <p>Já aconteceram duas edições: Pérola Tropical, em agosto de 2026, e Circuito das Estações, em novembro de 2026.</p>
        <p class="sr-saiba"><a href="/soul/">Saiba mais</a><a href="https://soulexperience.vivasso.com.br" target="_blank" rel="noopener">Ir para o site do Soul</a></p>
      </div>
    </div>
    {html_soul_fotos()}
    <div class="wrap">
      <div class="sr-marcas">
        <h3>Marcas que já passaram pelo Soul Experience</h3>
        {html_soul_marcas()}
      </div>
      <p class="sr-fim"><a class="pill" href="{FORM_ESPERA_SOUL}" target="_blank" rel="noopener">Entrar na lista de espera da 3ª edição</a></p>
    </div>
  </section>"""


def monta_soul():
    corpo = (ROOT / "templates" / "soul.html").read_text(encoding="utf-8")
    return pagina("Soul Experience", "Soul Experience: um encontro de bem-estar que reúne movimento, marcas e pessoas. Veja as edições, as fotos e as marcas que já passaram por aqui.", corpo, "/soul/", extra_head="".join(f'<link rel="preload" as="image" href="/assets/soul/{a}">' for a in ("logo-soul-perola.webp", "logo-perola.webp", "bg-perola.webp", "foto-perola.webp")), body_class="inner soul-pagina")


def monta_sobre():
    corpo = """  <section class="sobre sobre-pagina">
    <div class="wrap sobre-wrap">
      <p class="eyebrow">Sobre nós</p>
      <h1 class="section-title">Quem somos <span class="hl-serif">nós</span></h1>
      <p class="sobre-lead">A Vivasso é uma agência e produtora de eventos de wellness, de Fortaleza. Criamos experiências de bem-estar, levamos marcas para dentro delas e mostramos o que está rolando de melhor na cidade.</p>

      <blockquote class="manifesto">
        <p>Visibilidade passa, experiência fica.</p>
        <p>Acreditamos em movimento, em presença real e em encontros que fazem bem de verdade, para o corpo, a mente e a cidade.</p>
        <p>Uma marca não cresce falando mais. Cresce quando as pessoas a vivem.</p>
        <p>Por isso a gente fala claro, cria com intenção e busca reação, não só alcance. Não queremos parecer criativos, queremos ser relevantes.</p>
      </blockquote>

      <div class="sobre-duas">
        <div>
          <h3>O que fazemos</h3>
          <p>Produzimos eventos próprios, como o Soul Experience, e levamos marcas para dentro deles com ativações feitas para serem vividas, não só vistas. Também mantemos o calendário de bem-estar de Fortaleza e cuidamos de patrocínio, criadores e divulgação.</p>
        </div>
        <div>
          <h3>O que nos diferencia</h3>
          <p>O evento é a nossa vitrine: nele a marca encontra o público de verdade. Juntamos no mesmo lugar quem faz e quem vive o wellness, com qualidade de experiência premium e ao alcance de mais gente, e abrimos espaço para qualquer organizador publicar o seu evento.</p>
        </div>
        <div>
          <h3>Missão</h3>
          <p>Transformar marcas e momentos de bem-estar em experiências desejadas, que geram movimento real e aproximam pessoas.</p>
        </div>
        <div>
          <h3>Visão</h3>
          <p>Ser referência em experiências de wellness em Fortaleza, reconhecida por ações que saem do óbvio e geram impacto real.</p>
        </div>
      </div>

      <p class="sobre-valores"><strong>Valores</strong> <span>Experiência antes de exposição</span> <span>Ações que geram movimento</span> <span>Qualidade acima de tudo</span> <span>Criatividade com propósito</span></p>

      <div class="fundador">
        <img class="fundador-foto" src="/assets/equipe/joao-victor-prado.webp" alt="João Victor Prado, idealizador, diretor e CEO da Vivasso" width="620" height="789" loading="lazy">
        <p><strong>João Victor Prado</strong>, idealizador, diretor e CEO. Idealizou a Vivasso e o Soul Experience. <a class="link" href="https://instagram.com/souvivasso" target="_blank" rel="noopener">@souvivasso</a></p>
      </div>
    </div>
  </section>"""
    return pagina("Sobre nós", "A Vivasso é uma agência e produtora de eventos de wellness, de Fortaleza. Conheça o manifesto, a missão, a visão e os valores da marca e quem está por trás.", corpo, "/sobre/", body_class="inner")


def monta_passaporte():
    corpo = """  <section class="blog-head">
    <div class="wrap">
      <p class="eyebrow">Para quem vive a cidade</p>
      <h1>Passaporte <span class="hl-serif">Vivasso</span></h1>
      <p>Cada evento de Fortaleza em que você vai ganha um carimbo. Junte carimbos, suba de nível e veja por onde você já andou.</p>
    </div>
  </section>
  <section class="blog-list">
    <div class="wrap pub-wrap pass-wrap">
      <div class="pub-login" id="pass-login">
        <h2>Entre para abrir o seu passaporte</h2>
        <p>Entre com o Google e comece a colecionar carimbos. É só marcar "Eu fui" nos eventos que já aconteceram no Calendário.</p>
        <button type="button" class="com-btn" id="pass-login-btn">Entrar</button>
      </div>
      <div id="pass-corpo" hidden>
        <div class="pass-nivel" id="pass-nivel"></div>
        <div class="gostos" id="gostos">
          <h2>Para você</h2>
          <p class="pub-nota" id="gostos-intro">Conte o que você curte e a gente separa os próximos eventos de Fortaleza para o seu jeito. Só você vê as suas respostas.</p>
          <div class="gostos-sugestoes" id="gostos-sug" hidden></div>
          <button type="button" class="com-btn com-btn-claro" id="gostos-editar">Responder 3 perguntas rápidas</button>
          <form class="gostos-form" id="gostos-form" hidden>
            <fieldset><legend>O que você curte?</legend>
              <div class="gosto-grade"><label class="gosto-op"><input type="checkbox" name="gcat" value="movimento"> Bem-estar</label><label class="gosto-op"><input type="checkbox" name="gcat" value="mente"> Mente e emoção</label><label class="gosto-op"><input type="checkbox" name="gcat" value="comer-bem"> Gastronomia</label><label class="gosto-op"><input type="checkbox" name="gcat" value="passeios"> Palco e Música</label><label class="gosto-op"><input type="checkbox" name="gcat" value="encontros"> Feiras e Família</label></div>
            </fieldset>
            <fieldset><legend>Quando você costuma sair?</legend>
              <label class="gosto-op"><input type="radio" name="gdias" value="semana"> Durante a semana</label>
              <label class="gosto-op"><input type="radio" name="gdias" value="fimsemana"> Fim de semana</label>
              <label class="gosto-op"><input type="radio" name="gdias" value="tanto" checked> Tanto faz</label>
            </fieldset>
            <fieldset><legend>Quanto quer gastar?</legend>
              <label class="gosto-op"><input type="radio" name="gpreco" value="gratis"> Só eventos grátis</label>
              <label class="gosto-op"><input type="radio" name="gpreco" value="qualquer" checked> Qualquer valor</label>
            </fieldset>
            <p class="pub-erro" id="gostos-erro" role="alert"></p>
            <button type="submit" class="com-btn" id="gostos-salvar">Salvar e ver sugestões</button>
          </form>
        </div>
        <h2 class="pass-tit">Meus carimbos</h2>
        <div class="pass-grade" id="pass-grade"></div>
        <p class="pub-nota" id="pass-vazio" hidden>Seu passaporte ainda está em branco. Abra o Calendário, ache um evento que você foi e toque em "Eu fui".</p>
        <p style="text-align:center"><a class="com-btn" href="/agenda/" style="display:inline-block;text-decoration:none">Ver o Calendário</a></p>
        <p class="pub-nota">O carimbo funciona na confiança: marque só os eventos em que você esteve de verdade. Só você vê o seu passaporte.</p>
      </div>
    </div>
  </section>
  <script type="module" src="/js/passaporte.js?v=""" + VERSAO + """"></script>"""
    return pagina("Passaporte Vivasso", "Seu passaporte de eventos de bem-estar em Fortaleza: marque os eventos em que você foi, junte carimbos e suba de nível.", corpo, "/passaporte/", body_class="inner")


def monta_conta():
    corpo = """  <section class="conta-app">
    <div class="conta-entrar" id="conta-login" hidden>
      <h1>Minha conta</h1>
      <p>Entre para ver o seu perfil, o seu passaporte e os seus eventos.</p>
      <button type="button" class="com-btn" id="conta-login-btn">Entrar</button>
    </div>
    <div class="conta-layout" id="conta-corpo" hidden>
      <aside class="conta-lado" aria-label="Menu da conta">
        <div class="conta-quem">
          <div class="conta-foto-peq" id="conta-foto-peq"></div>
          <div><strong id="conta-lado-nome"></strong><small id="conta-lado-email"></small></div>
        </div>
        <nav class="conta-nl" id="conta-menu">
          <button type="button" data-p="perfil"><span>Meu perfil</span></button>
          <button type="button" data-p="passaporte"><span>Meu passaporte</span></button>
          <button type="button" data-p="recomendacoes"><span>Recomendações</span></button>
          <button type="button" data-p="eventos"><span>Meus eventos</span></button>
          <button type="button" data-p="mensagens"><span>Mensagens</span></button>
          <button type="button" data-p="vincular"><span>Contas vinculadas</span></button>
          <button type="button" data-p="organizar" id="menu-organizar" hidden><span>Para organizadoras</span></button>
        </nav>
      </aside>
      <div class="conta-conteudo">
        <p class="pub-erro" id="conta-msg" role="status"></p>

        <section class="conta-painel" id="p-perfil">
          <h2>Meu perfil</h2>
          <div class="conta-bloco conta-perfil">
            <div class="conta-foto" id="conta-foto"></div>
            <div class="conta-dados">
              <strong id="conta-nome"></strong>
              <span class="conta-tag" id="conta-tag"></span>
              <span id="conta-jeitos"></span>
              <div class="conta-foto-bt">
                <label class="com-btn com-btn-claro com-btn-peq">Trocar foto<input type="file" id="conta-arq" accept="image/*" hidden></label>
                <button type="button" class="com-link" id="conta-tirafoto" hidden>Remover foto</button>
              </div>
            </div>
          </div>

          <div class="conta-bloco">
            <div class="conta-item"><div><h3>Nome</h3><p id="conta-nome-txt"></p></div><button type="button" class="com-btn com-btn-claro com-btn-peq" data-abre="f-nome">Alterar</button></div>
            <form class="conta-f" id="f-nome" hidden>
              <label for="conta-apelido">Como você quer ser chamada(o)</label>
              <input id="conta-apelido" type="text" maxlength="40" autocomplete="nickname">
              <p class="pub-nota">Aparece nos seus comentários novos. Os antigos mantêm o nome da época.</p>
              <div class="conta-acoes"><button type="submit" class="com-btn com-btn-peq">Salvar</button><button type="button" class="com-link" data-fecha="f-nome">Cancelar</button></div>
            </form>
          </div>

          <div class="conta-bloco">
            <div class="conta-item"><div><h3>E-mail</h3><p id="conta-email"></p></div><button type="button" class="com-btn com-btn-claro com-btn-peq" data-abre="f-email" id="bt-email">Alterar</button></div>
            <p class="pub-nota" id="nota-email" hidden></p>
            <form class="conta-f" id="f-email" hidden>
              <label for="em-novo">Novo e-mail</label>
              <input id="em-novo" type="email" maxlength="120" autocomplete="email">
              <label for="em-senha">Sua senha atual</label>
              <input id="em-senha" type="password" maxlength="60" autocomplete="current-password">
              <p class="pub-nota">Enviamos um link para o novo e-mail. O endereço só muda depois que você clicar nele.</p>
              <div class="conta-acoes"><button type="submit" class="com-btn com-btn-peq">Enviar link de confirmação</button><button type="button" class="com-link" data-fecha="f-email">Cancelar</button></div>
            </form>
          </div>

          <div class="conta-bloco">
            <div class="conta-item"><div><h3>Senha</h3><p id="conta-senha-txt"></p></div><button type="button" class="com-btn com-btn-claro com-btn-peq" data-abre="f-senha" id="bt-senha">Alterar</button></div>
            <p class="pub-nota" id="nota-senha" hidden></p>
            <form class="conta-f" id="f-senha" hidden>
              <label for="se-atual">Senha atual</label>
              <input id="se-atual" type="password" maxlength="60" autocomplete="current-password">
              <label for="se-nova">Nova senha (mínimo 8 caracteres)</label>
              <input id="se-nova" type="password" maxlength="60" autocomplete="new-password">
              <div class="conta-acoes"><button type="submit" class="com-btn com-btn-peq">Salvar nova senha</button><button type="button" class="com-link" data-fecha="f-senha">Cancelar</button></div>
            </form>
          </div>

          <div class="conta-bloco">
            <div class="conta-item"><div><h3>Questionário</h3><p id="conta-quest-txt">Suas respostas ajudam a escolher o que mostramos para você.</p></div><button type="button" class="com-btn com-btn-claro com-btn-peq" data-abre="f-quest" id="bt-quest">Mudar respostas</button></div>
            <form class="conta-f" id="f-quest" hidden></form>
          </div>

          <div class="conta-apagar-area">
            <button type="button" class="com-link conta-sair" id="conta-sair">Sair da conta</button>
            <button type="button" class="com-link conta-apagar" id="conta-apagar">Apagar minha conta</button>
          </div>
        </section>

        <section class="conta-painel" id="p-passaporte" hidden>
          <h2>Meu passaporte</h2>
          <div class="pass-nivel" id="pass-nivel"></div>
          <h3 class="pass-tit">Meus carimbos</h3>
          <div class="pass-grade" id="pass-grade"></div>
          <p class="pub-nota" id="pass-vazio" hidden>Seu passaporte ainda está em branco. Abra o Calendário, ache um evento que você foi e toque em "Eu fui".</p>
          <p><a class="com-btn com-btn-peq" href="/agenda/" style="display:inline-block;text-decoration:none">Ver o Calendário</a></p>
          <p class="pub-nota">O carimbo funciona na confiança: marque só os eventos em que você esteve de verdade. Só você vê o seu passaporte.</p>
        </section>

        <section class="conta-painel" id="p-recomendacoes" hidden>
          <h2>Recomendações para mim</h2>
          <p class="conta-sub">Eventos que combinam com o que você curte e com os lugares onde você já foi. Para mudar os seus gostos, vá em <a href="#perfil" data-ir="perfil">Meu perfil</a>.</p>
          <div class="gostos-sugestoes" id="gostos-sug"></div>
        </section>

        <section class="conta-painel" id="p-eventos" hidden>
          <h2>Meus eventos</h2>
          <div class="meus" id="conta-meus"></div>
        </section>

        <section class="conta-painel" id="p-mensagens" hidden>
          <h2>Mensagens</h2>
          <p class="conta-sub">Converse em particular com outras pessoas da comunidade. A primeira mensagem vira um pedido, e a conversa só continua se a outra pessoa aceitar.</p>
          <div id="msg-raiz"></div>
        </section>
        <section class="conta-painel" id="p-vincular" hidden>
          <h2>Contas vinculadas</h2>
          <div class="conta-bloco" id="conta-vinc"></div>
        </section>

        <section class="conta-painel" id="p-organizar" hidden>
          <h2>Para organizadoras</h2>
          <div class="conta-bloco" id="conta-org"></div>
        </section>
      </div>
    </div>
  </section>
  <script type="module" src="/js/passaporte.js?v=""" + VERSAO + """"></script>
  <script type="module" src="/js/conta.js?v=""" + VERSAO + """"></script>"""
    return pagina("Minha conta", "Sua conta na Vivasso: perfil, passaporte, eventos e contas vinculadas.", corpo, "/conta/", body_class="inner conta-pag")


def monta_redireciona(destino="/agenda/"):
    """Paginas antigas (/forum/ e /feed/): levam para o calendario, onde agora ficam os comentarios de cada evento."""
    return f"""<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Calendário | Vivasso</title>
<meta name="robots" content="noindex"><link rel="canonical" href="https://vivasso.com.br{destino}">
<meta http-equiv="refresh" content="0; url={destino}">
<script>location.replace('{destino}');</script>
</head><body><p>Os comentários agora ficam dentro de cada evento. <a href="{destino}">Abrir o calendário</a></p></body></html>"""


def monta_publique():
    opcoes = "".join(f'<option value="{k}">{esc(v)}</option>' for k, v in CATEGORIAS if k != "cupons")
    corpo = """  <section class="blog-head">
    <div class="wrap">
      <p class="eyebrow">Para quem organiza</p>
      <h1>Publique <span class="hl-serif">seu evento</span></h1>
      <p>Tem uma corrida, aula, feira ou encontro em Fortaleza? Cadastre-se como organizadora, a equipe da Vivasso aprova, e cada evento enviado é conferido antes de entrar no Calendário. É grátis.</p>
    </div>
  </section>
  <section class="blog-list">
    <div class="wrap pub-wrap">
      <div class="pub-login" id="pub-login">
        <h2>Primeiro, entre com a sua conta</h2>
        <p>Para enviar um evento você entra com o Google (sem senha para decorar). Assim a gente sabe com quem falar se faltar alguma informação.</p>
        <button type="button" class="com-btn" id="pub-login-btn">Entrar</button>
      </div>

      <form class="pub-form" id="pub-cad" hidden novalidate>
        <p class="pub-nota">Antes do primeiro evento, a gente precisa conhecer quem organiza. Conte rapidinho quem você é. A equipe da Vivasso aprova o cadastro, em geral em até 2 dias úteis, e avisa você.</p>
        <fieldset><legend>Cadastro de organizadora</legend>
          <label>Organização ou nome da organizadora *<input id="cad-org" type="text" maxlength="100" autocomplete="off"></label>
          <label>Sobre você ou a organização * <small>(o que organiza, há quanto tempo, em até 400 letras)</small><textarea id="cad-sobre" maxlength="400" rows="4"></textarea></label>
          <label>Contato que pode aparecer no site <small>(Instagram, site ou e-mail da organização)</small><input id="cad-cpub" type="text" maxlength="120" placeholder="@seuinstagram" autocomplete="off"></label>
          <label>Seu WhatsApp, só para a Vivasso * <small>(não aparece no site)</small><input id="cad-cpriv" type="text" maxlength="120" placeholder="(85) 9 0000-0000" autocomplete="off"></label>
        </fieldset>
        <label class="pub-chk"><input id="cad-aceite" type="checkbox"> Sou a organizadora (ou represento a organização) e as informações são verdadeiras. Li a <a href="/privacidade/" target="_blank" rel="noopener">Política de Privacidade</a> e os <a href="/termos/" target="_blank" rel="noopener">Termos de Uso</a>.</label>
        <p class="pub-erro" id="cad-erro" role="alert"></p>
        <button type="submit" class="com-btn pub-enviar" id="cad-enviar">Pedir aprovação</button>
      </form>

      <div class="pub-ok" id="pub-espera" hidden>
        <h2>Cadastro em análise</h2>
        <p>Recebemos o seu pedido. Assim que a equipe da Vivasso aprovar, você volta aqui e já pode enviar os seus eventos. Quer agilizar? Avise a gente pelo WhatsApp.</p>
        <a class="com-btn" id="cad-zap" href="#" target="_blank" rel="noopener">Avisar a Vivasso no WhatsApp</a>
      </div>

      <div class="pub-ok" id="pub-recusado" hidden>
        <h2>Cadastro não aprovado</h2>
        <p>Não conseguimos aprovar o seu cadastro agora. Se quiser entender o motivo ou mandar mais informações, fale com a gente pelo WhatsApp.</p>
        <a class="com-btn" id="rec-zap" href="#" target="_blank" rel="noopener">Falar com a Vivasso</a>
      </div>

      <form class="pub-form" id="pub-form" hidden novalidate>
        <p class="pub-nota">Campos com <b>*</b> são obrigatórios. Só aceitamos eventos em <b>Fortaleza</b>. Nada vai ao ar sem a nossa conferência.</p>

        <fieldset><legend>O evento</legend>
          <label>Nome do evento *<input id="pub-nome" type="text" maxlength="120" autocomplete="off"></label>
          <label>Tipo *<select id="pub-cat">""" + opcoes + """</select></label>
          <div class="pub-par">
            <label>Data *<input id="pub-data" type="date"></label>
            <label>Data final <small>(se durar mais de um dia)</small><input id="pub-fim" type="date"></label>
          </div>
          <label>Horário *<input id="pub-hora" type="text" maxlength="80" placeholder="Ex.: 17h30 às 19h" autocomplete="off"></label>
          <label>Valor <small>(deixe em branco se não souber; só escreva Grátis se for mesmo gratuito)</small><input id="pub-preco" type="text" maxlength="60" placeholder="Ex.: R$ 40 ou Grátis" autocomplete="off"></label>
          <label>Sobre o evento * <small>(até 500 letras)</small><textarea id="pub-desc" maxlength="500" rows="4"></textarea></label>
        </fieldset>

        <fieldset><legend>Onde</legend>
          <label>Nome do local *<input id="pub-local" type="text" maxlength="120" placeholder="Ex.: Parque do Cocó" autocomplete="off"></label>
          <label>Endereço completo * <small>(para o botão "Como chegar")</small><input id="pub-end" type="text" maxlength="160" placeholder="Rua, número, bairro" autocomplete="off"></label>
          <label>Bairro<input id="pub-bairro" type="text" maxlength="60" autocomplete="off"></label>
          <label>Percurso <small>(para corridas e caminhadas: link do mapa de cada distância)</small><input id="pub-perc" type="text" maxlength="300" placeholder="5 km=https://... | 10 km=https://..." autocomplete="off"></label>
        </fieldset>

        <fieldset><legend>Links e imagem</legend>
          <label>Link do evento * <small>(inscrição, página oficial ou Instagram)</small><input id="pub-link" type="url" maxlength="300" placeholder="https://" autocomplete="off"></label>
          <label>Link da foto ou cartaz <small>(opcional; você deve ter o direito de usar a imagem)</small><input id="pub-foto" type="url" maxlength="300" placeholder="https://" autocomplete="off"></label>
        </fieldset>

        <fieldset><legend>Quem organiza</legend>
          <label>Organização ou nome da organizadora *<input id="pub-org" type="text" maxlength="100" autocomplete="off"></label>
          <label>Contato que aparece no site <small>(Instagram, e-mail ou WhatsApp, se quiser divulgar)</small><input id="pub-cpub" type="text" maxlength="120" placeholder="@seuinstagram" autocomplete="off"></label>
          <label>Seu WhatsApp ou telefone, só para a Vivasso * <small>(não aparece no site)</small><input id="pub-cpriv" type="text" maxlength="120" placeholder="(85) 9 0000-0000" autocomplete="off"></label>
        </fieldset>

        <div class="pub-hp" aria-hidden="true"><label>Não preencha<input id="pub-hp" type="text" tabindex="-1" autocomplete="off"></label></div>
        <label class="pub-chk"><input id="pub-aceite" type="checkbox"> Sou a organizadora deste evento (ou tenho autorização dela) e as informações acima estão corretas. Autorizo a Vivasso a divulgá-las no Calendário, conforme a <a href="/privacidade/" target="_blank" rel="noopener">Política de Privacidade</a>.</label>
        <p class="pub-erro" id="pub-erro" role="alert"></p>
        <button type="submit" class="com-btn pub-enviar" id="pub-enviar">Enviar para análise</button>
      </form>

      <div class="pub-ok" id="pub-ok" hidden>
        <h2>Recebemos o seu evento</h2>
        <p>Obrigada! A equipe da Vivasso vai conferir as informações e, se faltar alguma coisa, entra em contato. Se estiver tudo certo, o evento entra no Calendário.</p>
        <p>Quer agilizar? Avise a gente pelo WhatsApp.</p>
        <a class="com-btn" id="pub-zap" href="#" target="_blank" rel="noopener">Avisar a Vivasso no WhatsApp</a>
      </div>
    </div>
  </section>
  <script type="module" src="/js/publique.js?v=""" + VERSAO + """"></script>"""
    return pagina("Publique seu evento", "Organiza eventos de bem-estar em Fortaleza? Envie o seu para o Calendário da Vivasso. A equipe confere e publica.", corpo, "/publique/", body_class="inner")


def monta_admin():
    corpo = """  <section class="blog-head">
    <div class="wrap">
      <p class="eyebrow">Administração</p>
      <h1>Gerir a <span class="hl-serif">comunidade</span></h1>
      <p>Pessoas cadastradas, comentários e denúncias. Só a conta da Vivasso vê esta área.</p>
    </div>
  </section>
  <section class="blog-list">
    <div class="wrap">
      <div id="admin-app" class="admin-app"><p>Carregando...</p></div>
    </div>
  </section>
  <script type="module" src="/js/admin.js?v=""" + VERSAO + """"></script>"""
    return pagina("Administração", "Área de administração da comunidade da Vivasso.", corpo, "/admin/", body_class="inner")


def monta_parceiros():
    marcas = html_marcas()
    corpo = f"""  <section class="blog-head">
    <div class="wrap">
      <p class="eyebrow">Parceiros</p>
      <h1>Sua marca no <span class="hl-serif">bem-estar</span> de Fortaleza</h1>
      <p>Para a Vivasso, o evento é a vitrine da marca. Produzimos experiências de bem-estar e colocamos sua marca dentro delas, para que as pessoas a vivam em vez de só ver: no Soul Experience, na revista Viva Vivasso e na voz de criadores de conteúdo.</p>
      <p><a class="pill" href="{WHATSAPP}" target="_blank" rel="noopener">Falar no WhatsApp</a></p>
    </div>
  </section>

  <section class="par-numeros">
    <div class="wrap">
      <div class="soul-numeros">
        <div class="rv"><b data-contar="100">100</b><span>convidados na 1ª edição</span></div>
        <div class="rv"><b data-contar="80" data-sufixo=" mil">80 mil</b><span>pessoas alcançadas na 1ª edição</span></div>
        <div class="rv"><b data-contar="495" data-sufixo=" mil">495 mil</b><span>seguidores somados dos criadores convidados da 2ª edição</span></div>
      </div>
    </div>
  </section>

  <section class="par-ganha">
    <div class="wrap">
      <p class="eyebrow rv">O que sua marca ganha</p>
      <h2 class="section-title rv">Presença de verdade, <span class="hl-serif">do começo ao fim</span></h2>
      <p class="rv">Marca que cresce é a que as pessoas experimentam. Por isso cada cota coloca sua marca em contato direto com o público, antes, durante e depois do evento.</p>
      <div class="par-grade">
        <div class="par-item rv"><span>01</span><h3>Presença no evento</h3><p>Sua marca no backdrop e no material do Soul Experience.</p></div>
        <div class="par-item rv"><span>02</span><h3>Ativação ao vivo</h3><p>Espaço para a marca interagir com o público durante o evento.</p></div>
        <div class="par-item rv"><span>03</span><h3>Welcome Kit</h3><p>Seu produto na mão de cada participante.</p></div>
        <div class="par-item rv"><span>04</span><h3>Divulgação digital</h3><p>Destaque nas mídias do evento e na voz de criadores de conteúdo parceiros.</p></div>
        <div class="par-item rv"><span>05</span><h3>Leads do evento</h3><p>Mala direta para o público que participou, nas cotas que incluem esse benefício.</p></div>
        <div class="par-item rv"><span>06</span><h3>Revista Viva Vivasso</h3><p>Também criamos uma edição da revista dedicada ao seu evento ou marca.</p></div>
      </div>
    </div>
  </section>

  <section class="par-passos">
    <div class="wrap">
      <p class="eyebrow eyebrow-claro rv">Como funciona</p>
      <h2 class="section-title claro rv">Em três passos</h2>
      <ol class="par-lista">
        <li class="rv"><b>1</b><div><h3>Você fala com a gente</h3><p>Pelo WhatsApp ou por e-mail. Conte o que a sua marca procura.</p></div></li>
        <li class="rv"><b>2</b><div><h3>Escolhe a cota</h3><p>Cada edição tem cotas e formatos próprios. Os valores e as vagas ficam na página de patrocínio do Soul.</p></div></li>
        <li class="rv"><b>3</b><div><h3>Fechamos os detalhes</h3><p>A equipe da Vivasso alinha a ativação e acompanha sua marca até o dia do evento.</p></div></li>
      </ol>
      <div class="par-botoes rv">
        <a class="pill pill-amarelo" href="https://soulexperience.vivasso.com.br/patrocinio/" target="_blank" rel="noopener">Ver cotas do Soul</a>
        <a class="link light" href="mailto:{EMAIL}?subject=Quero%20ser%20parceiro%20da%20Vivasso">Falar por e-mail</a>
      </div>
    </div>
  </section>

  <section class="marcas par-marcas">
    <div class="wrap">
      <p class="eyebrow eyebrow-claro rv">Quem já esteve com a gente</p>
      <h2 class="section-title claro rv">Marcas da 1ª edição</h2>
    </div>
    {marcas}
  </section>

  <section class="par-criadores">
    <div class="wrap">
      <p class="eyebrow rv">Para criadores de conteúdo</p>
      <h2 class="section-title rv">Você é <span class="hl-serif">influenciador</span> de wellness?</h2>
      <p class="rv">Conectamos criadores a marcas e eventos de bem-estar em Fortaleza. Conte quem você é e onde você publica.</p>
      <p class="rv"><a class="pill" href="mailto:{EMAIL}?subject=Sou%20influenciador">Quero conversar</a></p>
    </div>
  </section>"""
    return pagina("Parceiros", "Coloque sua marca em experiências de bem-estar com a Vivasso: Soul Experience, revista Viva Vivasso e criadores de conteúdo em Fortaleza.",
                  corpo, "/parceiros/", body_class="inner")


# ---------- agenda ----------

ICONE_LOCAL = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>'
ICONE_HORA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'


def carrega_agenda():
    itens = []
    for arq in sorted((ROOT / "content" / "agenda").glob("*.md")):
        meta, _ = front_matter(arq.read_text(encoding="utf-8"))
        meta.setdefault("category", "movimento")
        meta["id"] = arq.stem
        itens.append(meta)
    itens.sort(key=lambda e: (bool(e.get("days")), e.get("date", ""), e.get("time", "")))
    return itens


def cartao_agenda(e):
    recorrente = bool(e.get("days"))
    cat = e["category"]
    if recorrente:
        bloco = f'<div class="ev-date cat-{cat}"><b>{esc(e.get("weekday", ""))}</b><small>toda semana</small></div>'
        quando = e.get("when", "")
    else:
        y, m, d = (int(x) for x in e["date"].split("-"))
        bloco = f'<div class="ev-date cat-{cat}"><b>{d}</b><small>{MESES[m - 1][:3]}</small></div>'
        quando = e.get("time", "")
        if not e.get("image"):
            fim = e.get("end", "")
            dia = f"{d} de {MESES[m - 1][:3]}"
            if fim and fim != e["date"]:
                y2, m2, d2 = (int(x) for x in fim.split("-"))
                dia = f"{d} de {MESES[m - 1][:3]} a {d2} de {MESES[m2 - 1][:3]}"
            quando = f"{dia} · {quando}" if quando else dia
    preco = e.get("price", "")
    gratis = "1" if preco.lower().startswith("gr") else "0"
    meta = []
    if e.get("local") or e.get("bairro"):
        meta.append(f'<li>{ICONE_LOCAL}<span>{esc(" · ".join(x for x in (e.get("local", ""), e.get("bairro", "")) if x))}</span></li>')
    if quando:
        meta.append(f'<li>{ICONE_HORA}<span>{esc(quando)}</span></li>')
    meta_html = f'<ul class="ev-meta">{"".join(meta)}</ul>' if meta else ""
    exemplo = '<span class="tag tag-demo">Exemplo</span>' if e.get("demo") else ""
    nota = f'<p class="ev-note">{esc(e["note"])}</p>' if e.get("note") else ""
    link = e.get("link", "")
    botao = (f'<a class="ev-btn" href="{esc(link)}" target="_blank" rel="noopener">{esc(e.get("link_text", "Ver detalhes"))}</a>'
             if link else "")
    botao_cel = botao.replace('class="ev-btn"', 'class="ev-btn ev-btn-cel"') if botao else ""
    foto = ""
    if e.get("image"):
        cred = f'<small class="ev-credito">{esc(e["image_credit"])}</small>' if e.get("image_credit") else ""
        foto = f'<figure class="ev-foto"><img src="{esc(e["image"])}" alt="" loading="lazy">{cred}</figure>'
    classe_preco = " free" if gratis == "1" else (" esgotado" if preco.lower().startswith("esgot") else "")
    pill = f'<span class="ev-price{classe_preco}">{esc(preco)}</span>' if preco else ""
    destaque = "1" if str(e.get("destaque", "")).lower() in ("sim", "true", "1") else "0"
    sem_foto = "" if e.get("image") else " sem-foto"
    return f"""        <article class="ev{sem_foto}" data-id="{esc(e['id'])}" data-destaque="{destaque}" data-cat="{cat}" data-bairro="{esc(e.get('bairro', ''))}" data-date="{e.get('date', '')}" data-end="{e.get('end', '')}" data-days="{esc(e.get('days', ''))}" data-free="{gratis}">
          {bloco}
          <div class="ev-body">
            {foto}
            {botao_cel}
            <div class="ev-tags"><span class="tag cat-{cat}">{esc(CAT_NOME.get(cat, cat))}</span>{pill}{exemplo}</div>
            <h3>{esc(e['title'])}</h3>
            {meta_html}
            {nota}
          </div>
          <div class="ev-side">
            {botao}
          </div>
        </article>"""


def grupos_agenda(itens):
    """Agrupa por mes e deixa os eventos semanais num bloco proprio."""
    grupos, ordem = {}, []
    for e in itens:
        if e.get("days"):
            chave = "Toda semana"
        else:
            y, m, _ = (int(x) for x in e["date"].split("-"))
            chave = f"{MESES[m - 1].capitalize()} de {y}"
        if chave not in grupos:
            grupos[chave] = []
            ordem.append(chave)
        grupos[chave].append(e)
    saida = []
    for chave in ordem:
        cards = "\n".join(cartao_agenda(e) for e in grupos[chave])
        saida.append(f"""      <section class="ev-group">
        <h2 class="ev-group-title">{esc(chave)}</h2>
        <div class="ev-group-list">
{cards}
        </div>
      </section>""")
    return "\n".join(saida)


def eventos_lista():
    saida = []
    for e in carrega_agenda():
        if e.get("demo"):
            continue
        item = {"t": e["title"], "c": e["category"], "i": e["id"]}
        if e.get("days"):
            item["w"] = [int(x) for x in str(e["days"]).split(",") if x.strip() != ""]
            if e.get("when"):
                item["q"] = e["when"]
        else:
            item["d"] = e["date"]
            if e.get("end"):
                item["e"] = e["end"]
            if e.get("time"):
                item["q"] = e["time"]
        if e.get("serie"):
            item["s"] = e["serie"]
        if str(e.get("destaque", "")).lower() in ("sim", "true", "1"):
            item["h"] = 1
        if e.get("image"):
            item["f"] = e["image"]
            if e.get("image_credit"):
                item["fc"] = e["image_credit"]
        for chave, curta in (("local", "l"), ("bairro", "b"), ("price", "p"), ("link", "u"), ("link_text", "t2"), ("note", "n"),
                              ("organizacao", "o"), ("contato", "k"), ("percurso", "pc"), ("endereco", "a")):
            if e.get(chave):
                item[chave if False else curta] = e[chave]
        saida.append(item)
    return saida


def eventos_json():
    saida = eventos_lista()
    bruto = json.dumps(saida, ensure_ascii=False).replace("</", "<\\/")
    return f'<script type="application/json" id="eventos-json">{bruto}</script>\n<script src="/js/calendario.js?v={VERSAO}"></script>'


def monta_agenda(itens):
    usadas = {e["category"] for e in itens}
    cats = [(s, n) for s, n in CATEGORIAS if s != "cupons" and s in usadas]
    chips = '<button type="button" class="chip on" data-filter="todos">Todos</button>' + "".join(
        f'<button type="button" class="chip" data-filter="{s}">{esc(n)}</button>' for s, n in cats)
    bairros = sorted({e.get("bairro", "") for e in itens if e.get("bairro")})
    if bairros:
        opcoes = '<option value="">Todos</option>' + "".join(f"<option>{esc(b)}</option>" for b in bairros)
        filtro_bairro = f'<select id="f-bairro" aria-label="Bairro">{opcoes}</select>'
    else:
        filtro_bairro = '<select id="f-bairro" aria-label="Bairro" hidden><option value=""></option></select>'
    aviso = ""
    legenda = "".join(f'<li class="c-{k}"><i></i>{esc(n)}</li>' for k, n in CATEGORIAS if k != "cupons")
    if any(e.get("demo") for e in itens):
        aviso = '<p class="demo-note">Os eventos marcados como Exemplo são só para testar o visual.</p>'
    opcoes_cat = '<option value="todos">Todas</option>' + "".join(f'<option value="{s_}">{esc(n_)}</option>' for s_, n_ in cats)
    corpo = f"""  <div class="barra-agenda" id="barra-agenda">
    <div class="wrap">
      <div class="filtros-barra">
        <button type="button" class="btn-filtros" id="btn-filtros" aria-expanded="false" aria-controls="filtros-painel">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>
          <span>Filtros</span><b class="filtros-n" id="filtros-n" hidden></b>
        </button>
        <div class="filtros-painel" id="filtros-painel" hidden>
          <div class="chips" id="chips" hidden>{chips}</div>
          <div class="f-campo"><span>Categoria</span><select id="f-cat" aria-label="Categoria">{opcoes_cat}</select></div>
          <div class="f-campo"><span>Bairro</span>{filtro_bairro}</div>
          <div class="f-campo"><span>Quando</span>
            <select id="f-quando" aria-label="Quando">
              <option value="">Qualquer data</option>
              <option value="hoje">Hoje</option>
              <option value="amanha">Amanhã</option>
              <option value="fimsemana">Este fim de semana</option>
              <option value="semana">Próximos 7 dias</option>
              <option value="mes">Próximos 30 dias</option>
              <option value="proximos">Só os próximos</option>
              <option value="passados">Já aconteceram</option>
            </select>
          </div>
          <div class="f-extra">
            <label class="f-toggle"><input type="checkbox" id="f-gratis"><i aria-hidden="true"></i><span>Só grátis</span></label>
            <label class="f-toggle"><input type="checkbox" id="f-destaque"><i aria-hidden="true"></i><span>Só em destaque</span></label>
          </div>
          <button type="button" class="f-limpar" id="f-limpar" hidden>Limpar</button>
        </div>
      </div>
    </div>
  </div>
  <section class="blog-head">
    <div class="wrap">
      <h1>O que fazer <span class="hl-serif">na cidade</span></h1>
      <p>O que está rolando em Fortaleza: corridas, aulas, feiras e experiências que fazem bem. Veja por mês, semana ou ano.</p>
      <ul class="cal-legenda" aria-label="Cores das categorias">{legenda}</ul>
      {aviso}
    </div>
  </section>
  <section class="cal-secao"><div class="wrap"><div id="cal"></div></div></section>
  <section class="blog-list" id="lista-sec">
    <div class="wrap">
      <div id="ev-list">
{grupos_agenda(itens)}
      </div>
      <p class="vazio" id="ev-vazio" hidden>Nada por aqui com esses filtros. Tente outro dia ou outro assunto.</p>
      <p class="agenda-aviso">Datas, horários e preços podem mudar. Confira sempre no link de cada evento antes de se programar.</p>
    </div>
  </section>
  {eventos_json()}
  <script type="module" src="/js/comunidade.js?v={VERSAO}"></script>
  <script type="module" src="/js/emalta.js?v={VERSAO}" data-modulo="/js/comunidade.js?v={VERSAO}"></script>"""
    return pagina("Calendário", "Calendário de eventos de bem-estar em Fortaleza: corridas, aulas, feiras e experiências. Filtre por assunto e por dia.",
                  corpo, "/agenda/", body_class="inner")


# ---------- cupons ----------

def carrega_cupons():
    itens = []
    for arq in sorted((ROOT / "content" / "cupons").glob("*.md")):
        meta, _ = front_matter(arq.read_text(encoding="utf-8"))
        meta.setdefault("category", "comer-bem")
        itens.append(meta)
    itens.sort(key=lambda c: c.get("until", "9999-99-99"))
    return itens


def cartao_cupom(c):
    if c.get("until"):
        y, m, d = (int(x) for x in c["until"].split("-"))
        validade = f"Válido até {d} de {MESES[m - 1]}"
    else:
        validade = "Sem prazo informado. Confirme antes de ir."
    exemplo = '<span class="tag tag-demo">Exemplo</span>' if c.get("demo") else ""
    parceiro = f'<p class="cp-partner">Oferta de: {esc(c["partner"])}</p>' if c.get("partner") else ""
    regras = f'<p class="cp-rules">{esc(c["rules"])}</p>' if c.get("rules") else ""
    onde = f'<p class="cp-where">{esc(c["bairro"])}</p>' if c.get("bairro") else ""
    link = c.get("link", "")
    ver = f'<a class="link" href="{esc(link)}" target="_blank" rel="noopener">{esc(c.get("link_text", "Ver o lugar"))}</a>' if link else ""
    codigo = c.get("code", "")
    botao = (f'<button type="button" class="cp-code" data-code="{esc(codigo)}"><span>{esc(codigo)}</span><small>Copiar código</small></button>'
             if codigo else "")
    return f"""      <article class="cp" data-cat="{c['category']}" data-bairro="{esc(c.get('bairro', ''))}" data-until="{c.get('until', '')}">
        <div class="cp-main">
          <div class="ev-tags"><span class="tag cat-{c['category']}">{esc(CAT_NOME.get(c['category'], c['category']))}</span>{exemplo}</div>
          <h3>{esc(c['title'])}</h3>
          <p class="cp-offer">{esc(c.get('offer', ''))}</p>
          {onde}{parceiro}
          {regras}
          {ver}
        </div>
        <div class="cp-side">
          <small>{validade}</small>
          {botao}
        </div>
      </article>"""


def monta_cupons(itens):
    usadas = {c["category"] for c in itens}
    cats = [(s, n) for s, n in CATEGORIAS if s != "cupons" and s in usadas]
    chips = '<button type="button" class="chip on" data-filter="todos">Todos</button>' + "".join(
        f'<button type="button" class="chip" data-filter="{s}">{esc(n)}</button>' for s, n in cats)
    bairros = sorted({c.get("bairro", "") for c in itens if c.get("bairro")})
    opcoes = '<option value="">Todos os bairros</option>' + "".join(f"<option>{esc(b)}</option>" for b in bairros)
    cards = "\n".join(cartao_cupom(c) for c in itens)
    aviso = ""
    if any(c.get("demo") for c in itens):
        aviso = '<p class="demo-note">Os cupons marcados como Exemplo são só para testar o visual. Serão trocados pelos reais, de parceiros da Vivasso.</p>'
    corpo = f"""  <section class="blog-head">
    <div class="wrap">
      <p class="eyebrow">Cupons</p>
      <h1>Descontos que <span class="hl-serif">fazem bem</span></h1>
      <p>Ofertas de lugares e eventos de bem-estar. Quando tem código, é só copiar e usar.</p>
      <div class="chips" id="chips">{chips}</div>
      <div class="agenda-filters">
        <select id="f-bairro" aria-label="Bairro">{opcoes}</select>
      </div>
      {aviso}
    </div>
  </section>
  <section class="blog-list">
    <div class="wrap">
      <div class="ev-list" id="cp-list">
{cards}
      </div>
      <p class="vazio" id="cp-vazio" hidden>Nenhum cupom com esses filtros agora. Volte em breve.</p>
      <p class="agenda-aviso">Ofertas públicas conferidas nos sites oficiais em 30 de outubro de 2026. Elas ainda não são parcerias da Vivasso. Confirme as regras com quem oferece antes de usar.</p>
    </div>
  </section>"""
    return pagina("Cupons", "Cupons de desconto de lugares e profissionais de bem-estar parceiros da Vivasso.",
                  corpo, "/cupons/", body_class="inner")


# ---------- revista (catalogo e leitor que folheia) ----------

def carrega_revista():
    """Cada edicao fica em assets/revista/<numero>/ com info.json, capa.webp e p01.webp, p02.webp..."""
    base = ROOT / "assets" / "revista"
    eds = []
    if base.exists():
        for d in sorted(base.iterdir(), reverse=True):
            info = d / "info.json"
            if d.is_dir() and info.exists():
                meta = json.loads(info.read_text(encoding="utf-8"))
                meta["num"] = d.name
                eds.append(meta)
    return eds


def monta_revista(eds):
    if eds:
        cards = []
        for i, e in enumerate(eds):
            novo = '<span class="rev-novo">Mais recente</span>' if i == 0 else ""
            cards.append(f"""        <a class="rev-card" href="/revista/edicao-{e['num']}/">
          <span class="rev-moldura"><img src="/assets/revista/{e['num']}/capa.webp" alt="Capa da edição {int(e['num'])} da Viva Vivasso" loading="lazy" width="{e['capa_largura']}" height="{e['capa_altura']}">{novo}</span>
          <b>Edição {int(e['num'])}</b>
          <small>{e['paginas']} páginas</small>
        </a>""")
        lista = f'<div class="rev-grade">\n{chr(10).join(cards)}\n      </div>'
    else:
        lista = f"""<div class="rev-vazio">
        <h2>O catálogo está sendo montado</h2>
        <p>Em breve você poderá folhear todas as edições da Viva Vivasso aqui, como numa revista de verdade. Enquanto isso, acompanhe a revista no nosso Instagram.</p>
        <p><a class="pill" href="{INSTAGRAM}" target="_blank" rel="noopener">Ver no Instagram</a></p>
      </div>"""
    corpo = f"""  <section class="blog-head">
    <div class="wrap">
      <p class="eyebrow">Revista</p>
      <h1>Viva <span class="hl-serif">Vivasso</span></h1>
      <p>Uma revista digital em formato de carrossel, com curadoria dos melhores eventos e experiências wellness de Fortaleza. Escolha uma edição e folheie.</p>
    </div>
  </section>
  <section class="blog-list">
    <div class="wrap">
      {lista}
    </div>
  </section>"""
    return pagina("Revista", "Viva Vivasso, a revista digital da Vivasso com curadoria dos melhores eventos wellness de Fortaleza. Folheie todas as edições.",
                  corpo, "/revista/", body_class="inner")


def monta_edicao(e):
    num, n = e["num"], e["paginas"]
    corpo = f"""  <section class="blog-head">
    <div class="wrap">
      <p><a class="link" href="/revista/">← Todas as edições</a></p>
      <p class="eyebrow">Revista</p>
      <h1>Viva Vivasso <span class="hl-serif">#{num}</span></h1>
      <p>Arraste ou clique nos cantos da página para folhear. No celular, deslize o dedo.</p>
    </div>
  </section>
  <section class="blog-list">
    <div class="wrap">
      <div class="flip-area">
        <div class="flip-palco" id="flipbook" data-edicao="{num}" data-paginas="{n}" data-w="{e['largura']}" data-h="{e['altura']}"></div>
      </div>
      <div class="flip-controles">
        <button type="button" id="flip-prev" class="flip-btn" aria-label="Página anterior">←</button>
        <span id="flip-pos" class="flip-pos"></span>
        <button type="button" id="flip-next" class="flip-btn" aria-label="Próxima página">→</button>
        <button type="button" id="flip-tela" class="flip-btn flip-btn-texto">Tela cheia</button>
      </div>
      <noscript><p>Ative o JavaScript para folhear a revista.</p></noscript>
    </div>
  </section>
  <script src="/js/vendor/page-flip.browser.js"></script>
  <script src="/js/revista.js?v={VERSAO}"></script>"""
    return pagina(f"Viva Vivasso #{num}", f"Edição {int(num)} da revista Viva Vivasso. Folheie online.",
                  corpo, f"/revista/edicao-{num}/", body_class="inner")


def monta_blog_antigo():
    """O endereco /blog/ virou /revista/."""
    corpo = """  <section class="blog-head">
    <div class="wrap">
      <h1>Esta página <span class="hl-serif">mudou</span></h1>
      <p>A revista agora fica em outro endereço. Se você não for levado automaticamente, use o botão abaixo.</p>
      <p><a class="pill" href="/revista/">Ir para a revista</a></p>
    </div>
  </section>"""
    extra = '<meta http-equiv="refresh" content="0; url=/revista/"><meta name="robots" content="noindex">'
    return pagina("Revista", "Esta página mudou para Revista.", corpo, "/blog/", extra_head=extra, body_class="inner")


# ---------- jogos ----------

JOGOS_CORPO = """  <section class="blog-head">
    <div class="wrap">
      <p class="eyebrow">Jogos</p>
      <h1>Respire, navegue e <span class="hl-serif">volte</span></h1>
      <p>Jogos curtos para desacelerar. Sem placar para vencer: o seu progresso fica salvo neste aparelho e rende selos.</p>
    </div>
  </section>
  <section class="blog-list">
    <div class="wrap">

      <article class="jogo-destaque">
        <img class="jogo-arte" src="/assets/jogos/respira.svg" alt="Uma jangada de vela triangular num mar ao entardecer, indo em direção a uma ilha com coqueiro" width="800" height="500">
        <div class="jogo-texto">
          <span class="tag">Jogo</span>
          <h2>Respira, a viagem</h2>
          <p class="jogo-lead">Uma jangada atravessa o mar de Fortaleza até uma ilha. Ela anda com a sua respiração.</p>
          <p>Inspire, segure e solte o ar no ritmo certo. Quanto mais calma a respiração, mais longe a jangada vai. O céu e o mar mudam de cor conforme a hora do dia onde você está.</p>
          <ul class="jogo-lista">
            <li>Viagens de 2, 5 ou 10 minutos</li>
            <li>Quatro respirações, liberadas por nível</li>
            <li>Cinco níveis e selos para quem volta</li>
            <li>Dá para jogar de olhos fechados, guiado por sons e vibração</li>
          </ul>
          <p><a class="pill" href="/jogos/respira/">Jogar agora</a></p>
          <p class="jogo-nota">De 2 a 10 minutos. Funciona melhor no celular. Fones de ouvido ajudam. <a class="link" href="/jogos/respira/#manual">Manual dos sons</a></p>
        </div>
      </article>

      <h2 class="jogo-titulo">Como funciona</h2>
      <div class="jogo-passos">
        <div class="jogo-passo"><b>1</b><h3>Conte como você está</h3><p>Duas perguntas rápidas: como você se sente e quanto tempo tem. O jogo escolhe uma respiração para o seu momento.</p></div>
        <div class="jogo-passo"><b>2</b><h3>Respire no ritmo</h3><p>Um círculo mostra a hora de inspirar, segurar e soltar. Quando você solta o ar com calma, a jangada ganha velocidade.</p></div>
        <div class="jogo-passo"><b>3</b><h3>Chegue à ilha</h3><p>Ao final, o jogo pergunta como você está e guarda o seu progresso. Cada viagem rende ciclos calmos para subir de nível.</p></div>
      </div>

      <h2 class="jogo-titulo">Três jeitos de jogar</h2>
      <div class="jogo-modos">
        <div class="jogo-modo"><h3>Toque</h3><p>Segure o botão enquanto solta o ar e solte para inspirar. No computador, use a barra de espaço.</p></div>
        <div class="jogo-modo"><h3>Sopro</h3><p>O celular escuta o seu sopro, como quem apaga uma vela devagar. Use fones de ouvido. O som não é gravado.</p></div>
        <div class="jogo-modo"><h3>Barriga <span class="jogo-beta">em teste</span></h3><p>Deite-se e apoie o celular sobre a barriga. Ele sente o sobe e desce da respiração e vibra para guiar você.</p></div>
      </div>

      <h2 class="jogo-titulo">Níveis</h2>
      <ol class="jogo-niveis">
        <li><b>Nível 1</b> Aprendiz de jangadeiro <span>Para começar</span></li>
        <li><b>Nível 2</b> Jangadeiro <span>10 ciclos calmos. Libera a respiração quadrada e a viagem de 10 minutos</span></li>
        <li><b>Nível 3</b> Mestre do vento <span>30 ciclos calmos. Libera a respiração 4-7-8 e um selo</span></li>
        <li><b>Nível 4</b> Capitão da orla <span>60 ciclos calmos</span></li>
        <li><b>Nível 5</b> Lenda do mar <span>100 ciclos calmos</span></li>
      </ol>

      <p class="agenda-aviso">Os jogos da Vivasso são de relaxamento e não substituem o cuidado de um profissional de saúde. Se você está passando por um momento difícil, procure ajuda. O CVV atende 24 horas pelo telefone 188.</p>
    </div>
  </section>"""


def monta_jogos():
    return pagina("Jogos", "Jogos curtos de bem-estar da Vivasso. Respira: uma jangada no mar de Fortaleza que anda com a sua respiração.",
                  JOGOS_CORPO, "/jogos/", body_class="inner")


def monta_pausa_antiga():
    """A pagina Pausa virou Jogos. Quem abrir o endereco antigo e levado para o novo."""
    corpo = """  <section class="blog-head">
    <div class="wrap">
      <h1>Esta página <span class="hl-serif">mudou</span></h1>
      <p>As pausas agora são jogos. Se você não for levado automaticamente, use o botão abaixo.</p>
      <p><a class="pill" href="/jogos/">Ir para os jogos</a></p>
    </div>
  </section>"""
    extra = '<meta http-equiv="refresh" content="0; url=/jogos/"><meta name="robots" content="noindex">'
    return pagina("Pausa", "Esta página mudou para Jogos.", corpo, "/pausa/", extra_head=extra, body_class="inner")


# ---------- selos ----------

SELOS_CORPO = """  <section class="blog-head">
    <div class="wrap">
      <p class="eyebrow">Meus selos</p>
      <h1>Volte, ganhe <span class="hl-serif">selos</span></h1>
      <p>Cada viagem, cada visita e cada descoberta rende um selo. Eles ficam guardados só neste aparelho.</p>
      <p class="pausa-count" id="selos-resumo"></p>
    </div>
  </section>
  <section class="blog-list">
    <div class="wrap">
      <div class="selos-grid" id="selos-grid"></div>
      <p class="selos-nota">Se você limpar os dados do navegador, os selos deste aparelho somem. Nenhum dado seu é enviado para a Vivasso.</p>
    </div>
  </section>"""


def monta_selos():
    return pagina("Meus selos", "Selos da Vivasso para quem volta: jogos, visitas e descobertas.",
                  SELOS_CORPO, "/selos/", body_class="inner")


def monta_404():
    corpo = """  <section class="blog-head">
    <div class="wrap">
      <p class="eyebrow">Página não encontrada</p>
      <h1>Esse caminho <span class="hl-serif">não existe</span></h1>
      <p>A página que você procura mudou de lugar ou nunca existiu. Volte para o início e escolha por onde seguir.</p>
      <p><a class="pill" href="/">Ir para o início</a></p>
    </div>
  </section>"""
    return pagina("Página não encontrada", "Página não encontrada.", corpo, "/404.html", body_class="inner")


# ---------- jogo respira ----------

RESPIRA_CORPO = """  <section class="blog-head">
    <div class="wrap">
      <p class="eyebrow">Jogo</p>
      <h1>Respira, a <span class="hl-serif">viagem</span></h1>
      <p><a class="link" href="/jogos/">← Todos os jogos</a></p>
      <p>Uma jangada, o mar de Fortaleza e a sua respiração. Respire no ritmo certo e chegue à ilha. Seu progresso fica salvo neste aparelho.</p>
    </div>
  </section>
  <section class="blog-list">
    <div class="wrap">
      <div class="respira" id="respira">
        <div class="rs-stage" id="rs-stage">
          <canvas id="rs-cv" role="img" aria-label="Uma jangada de vela triangular navegando num mar que muda de cor conforme a hora do dia, em direção a uma ilha"></canvas>
          <div class="rs-hud" id="rs-hud" hidden>
            <div class="rs-phase"><span id="rs-phaseLbl"></span><span id="rs-phaseSub"></span></div>
            <div class="rs-prog" aria-hidden="true"><i id="rs-progBar"></i></div>
            <dl class="rs-stats">
              <div><dt>Tempo</dt><dd id="rs-sTime">0:00</dd></div>
              <div><dt>Ciclos</dt><dd id="rs-sCyc">0</dd></div>
              <div><dt>Calma</dt><dd id="rs-sCalm">-</dd></div>
              <div><dt>Melhor</dt><dd id="rs-sBest">-</dd></div>
            </dl>
            <p class="rs-msg" id="rs-msg" aria-live="polite"></p>
          </div>
          <div class="rs-overlay" id="rs-overlay"><section class="rs-card" id="rs-card" aria-live="polite"></section></div>
        </div>
        <div class="rs-controls">
          <div class="rs-row">
            <div class="rs-seg" id="rs-seg" role="group" aria-label="Modo de jogo">
              <button id="rs-mMic" type="button" aria-pressed="true">Sopro</button>
              <button id="rs-mTouch" type="button" aria-pressed="false">Toque</button>
              <button id="rs-mBelly" type="button" aria-pressed="false">Barriga</button>
            </div>
            <button id="rs-snd" class="rs-pill" type="button" aria-pressed="true">Som: ligado</button>
            <button id="rs-vib" class="rs-pill" type="button" aria-pressed="true" hidden>Vibração: ligada</button>
            <button id="rs-fs" class="rs-pill" type="button" hidden>Tela cheia</button>
            <button id="rs-stop" class="rs-ghost" type="button" hidden>Encerrar</button>
          </div>
          <button id="rs-hold" class="rs-hold" type="button" hidden>Segure para soltar o ar</button>
          <div class="rs-sliders">
            <label class="rs-sl" id="rs-sensRow" for="rs-sens"><span>Sensibilidade</span><input id="rs-sens" type="range" min="0.5" max="3" step="0.1" value="1.2"></label>
            <label class="rs-sl" for="rs-vol"><span>Volume</span><input id="rs-vol" type="range" min="0" max="1" step="0.05" value="0.5"></label>
          </div>
          <p class="rs-help" id="rs-help"></p>
          <p class="rs-help">Para jogar de olhos fechados, use fones e um volume confortável. Os sons guiam cada etapa. <a href="#manual">Veja o manual dos sons</a>.</p>
        </div>
      </div>
      <div class="rs-progress" id="rs-progress"></div>
      <details class="rs-manual" id="manual">
        <summary>Manual dos sons</summary>
        <p class="rs-manual-intro">Cada som tem um significado. Toque em Ouvir para conhecer. No iPhone, desligue o modo silencioso.</p>
        <ul class="rs-sons">
          <li><div><b>Três notas suaves subindo</b><p>Tudo pronto. A viagem vai começar.</p></div><button type="button" class="rs-ouvir" data-som="comecar">Ouvir</button></li>
          <li><div><b>Um som que sobe devagar</b><p>Hora de inspirar. Ele dura o tempo da inspiração.</p></div><button type="button" class="rs-ouvir" data-som="inspirar">Ouvir</button></li>
          <li><div><b>Um som firme e baixinho, sem mudar</b><p>Segure o ar.</p></div><button type="button" class="rs-ouvir" data-som="segurar">Ouvir</button></li>
          <li><div><b>Um som que desce devagar</b><p>Solte o ar. Ele dura o tempo de soltar.</p></div><button type="button" class="rs-ouvir" data-som="soltar">Ouvir</button></li>
          <li><div><b>Um sininho curto no começo de cada etapa</b><p>A etapa mudou. Agudo é para inspirar. Grave é para soltar.</p></div><button type="button" class="rs-ouvir" data-som="ding">Ouvir</button></li>
          <li><div><b>Duas notas claras, como um sininho</b><p>Ciclo calmo concluído. Você respirou no ritmo.</p></div><button type="button" class="rs-ouvir" data-som="ciclo">Ouvir</button></li>
          <li><div><b>Dois toquinhos graves, descendo</b><p>O ar saiu rápido ou forte demais. Na próxima, solte com mais calma.</p></div><button type="button" class="rs-ouvir" data-som="rapido">Ouvir</button></li>
          <li><div><b>Um "mmm" grave e longo</b><p>O ar saiu fraco ou parou antes da hora. Na próxima, solte um pouco mais firme e sem parar.</p></div><button type="button" class="rs-ouvir" data-som="devagar">Ouvir</button></li>
          <li><div><b>Quatro notas subindo e se abrindo</b><p>Você chegou à ilha.</p></div><button type="button" class="rs-ouvir" data-som="chegada">Ouvir</button></li>
        </ul>
        <p class="rs-manual-intro"><b>No modo Barriga:</b> as três notas suaves avisam para você se deitar e apoiar o celular. Depois de alguns segundos, um sininho avisa para ficar parado. Em seguida o som sobe: inspire fundo, enchendo a barriga, para o celular aprender a sua respiração. As três notas de novo avisam que a viagem começou. Nos celulares que permitem, a vibração acompanha os sons.</p>
      </details>
      <p class="agenda-aviso">O Respira é um jogo de relaxamento e não substitui o cuidado de um profissional de saúde. Se você está passando por um momento difícil, procure ajuda. O CVV atende 24 horas pelo telefone 188.</p>
      <p><a class="link" href="/jogos/">Ver todos os jogos</a></p>
    </div>
  </section>
  <script src="/js/respira.js?v={VERSAO}"></script>"""


def monta_respira():
    return pagina("Respira", "Respira, o jogo de respiração da Vivasso: uma jangada, o mar de Fortaleza e o seu ritmo. Progresso salvo no aparelho.",
                  RESPIRA_CORPO.replace("{VERSAO}", VERSAO), "/jogos/respira/", body_class="inner")


def cartao_blog(p):
    cat = p["category"]
    capa = p.get("cover") or imagem_cat(cat)
    rotulo = CAT_NOME.get(cat, cat)
    serie = f" · {esc(p['series'])}" if p.get("series") else ""
    return f"""      <a class="post-card" data-cat="{cat}" href="/blog/{p['slug']}/">
        <div class="post-thumb cat-{cat}"{estilo_img(capa)}></div>
        <div class="post-body">
          <span class="tag">{esc(rotulo)}{serie}</span>
          <h3>{esc(p['title'])}</h3>
          <p>{esc(p.get('excerpt', ''))}</p>
          <small>{data_extenso(p['date'])}</small>
        </div>
      </a>"""


def monta_blog(posts):
    chips = '<button type="button" class="chip on" data-filter="todos">Todos</button>' + "".join(
        f'<button type="button" class="chip" data-filter="{slug}">{esc(nome)}</button>' for slug, nome in CATEGORIAS)
    cards = "\n".join(cartao_blog(p) for p in posts) or '<p class="vazio">A primeira edição está a caminho. Volte em breve.</p>'
    corpo = f"""  <section class="blog-head">
    <div class="wrap">
      <h1>Viva <span class="hl-serif">Vivasso</span></h1>
      <p>A revista semanal da Vivasso. Bem-estar, passeios e dicas para viver bem a cidade.</p>
      <div class="chips" id="chips">{chips}</div>
    </div>
  </section>
  <section class="blog-list">
    <div class="wrap">
      <div class="post-grid" id="post-grid">
{cards}
      </div>
      <p class="vazio" id="vazio" hidden>Nada por aqui ainda neste assunto. Volte em breve.</p>
    </div>
  </section>"""
    return pagina("Revista", "A revista semanal da Vivasso. Bem-estar, passeios e dicas para viver bem a cidade.", corpo, "/blog/",
                  body_class="inner")


def monta_post(p):
    cat = p["category"]
    capa = p.get("cover")
    rotulo = CAT_NOME.get(cat, cat)
    serie = f" · {esc(p['series'])}" if p.get("series") else ""
    capa_html = (f'<img class="post-cover" src="{esc(capa)}" alt="">' if capa
                 else f'<div class="post-cover cat-{cat}"{estilo_img(imagem_cat(cat))}></div>')
    corpo = f"""  <article class="post">
    <div class="wrap post-wrap">
      <a class="back" href="/blog/">← Voltar à revista</a>
      <span class="tag">{esc(rotulo)}{serie}</span>
      <h1>{esc(p['title'])}</h1>
      <p class="post-meta">{data_extenso(p['date'])}</p>
      {capa_html}
      <div class="prose">
{p['html']}
      </div>
    </div>
  </article>"""
    ld = f"""<script type="application/ld+json">{{"@context":"https://schema.org","@type":"Article","headline":"{esc(p['title'])}","datePublished":"{p['date']}","author":{{"@type":"Organization","name":"Vivasso"}},"publisher":{{"@type":"Organization","name":"Vivasso"}}}}</script>"""
    return pagina(p["title"], p.get("excerpt", ""), corpo, f"/blog/{p['slug']}/",
                  extra_head=ld, body_class="inner")


def monta_paginas_legais():
    paginas = []
    for arq in sorted((ROOT / "content" / "pages").glob("*.md")):
        meta, corpo = front_matter(arq.read_text(encoding="utf-8"))
        slug = arq.stem
        html_corpo = f"""  <article class="post legal">
    <div class="wrap post-wrap">
      <h1>{esc(meta.get('title', slug))}</h1>
      <p class="post-meta">Última atualização: {esc(meta.get('updated', ''))}</p>
      <div class="prose">
{markdown(corpo)}
      </div>
    </div>
  </article>"""
        paginas.append((slug, pagina(meta.get("title", slug), meta.get("description", ""), html_corpo,
                                     f"/{slug}/", body_class="inner")))
    return paginas


def escreve(caminho, conteudo):
    destino = ROOT / caminho.strip("/") / "index.html" if caminho != "/" else ROOT / "index.html"
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(conteudo, encoding="utf-8")
    print("ok", destino.relative_to(ROOT))


def main():
    posts = carrega_posts()
    eds = carrega_revista()
    escreve("/", monta_home(posts))
    escreve("/revista/", monta_revista(eds))
    escreve("/parceiros/", monta_parceiros())
    escreve("/servicos/", monta_servicos())
    escreve("/admin/", monta_admin())
    escreve("/blog/", monta_blog_antigo())
    escreve("/agenda/", monta_agenda(carrega_agenda()))
    escreve("/publique/", monta_publique())
    escreve("/passaporte/", monta_passaporte())
    escreve("/feed/", monta_redireciona())
    escreve("/forum/", monta_redireciona())
    escreve("/conta/", monta_conta())
    escreve("/sobre/", monta_sobre())
    escreve("/soul/", monta_soul())
    escreve("/cupons/", monta_cupons(carrega_cupons()))
    escreve("/jogos/", monta_jogos())
    escreve("/pausa/", monta_pausa_antiga())
    escreve("/selos/", monta_selos())
    escreve("/jogos/respira/", monta_respira())
    (ROOT / "eventos.json").write_text(json.dumps(eventos_lista(), ensure_ascii=False), encoding="utf-8")
    (ROOT / "404.html").write_text(monta_404(), encoding="utf-8")
    print("ok 404.html")
    urls = ["/", "/soul/", "/agenda/", "/publique/", "/passaporte/", "/sobre/"] + (sorted(PAGINAS_SECUNDARIAS) if MENU_COMPLETO else [])
    for e in eds:
        escreve(f"/revista/edicao-{e['num']}/", monta_edicao(e))
        if MENU_COMPLETO:
            urls.append(f"/revista/edicao-{e['num']}/")
    for p in posts:
        escreve(f"/blog/{p['slug']}/", monta_post(p))
        urls.append(f"/blog/{p['slug']}/")
    for slug, conteudo in monta_paginas_legais():
        escreve(f"/{slug}/", conteudo)
        urls.append(f"/{slug}/")
    sitemap = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
               + "".join(f"  <url><loc>{SITE_URL}{u}</loc></url>\n" for u in urls) + "</urlset>\n")
    (ROOT / "sitemap.xml").write_text(sitemap, encoding="utf-8")
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n", encoding="utf-8")
    print(f"{len(posts)} texto(s) no blog.")


if __name__ == "__main__":
    main()
