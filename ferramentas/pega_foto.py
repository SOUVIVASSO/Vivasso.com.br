"""Pega a foto de divulgacao de um evento (a imagem que a propria pagina do evento publica) e salva em assets/eventos/.

Uso:
  python ferramentas/pega_foto.py --todos          (tenta todos os eventos que ainda nao tem foto)
  python ferramentas/pega_foto.py ID [URL]         (um evento; sem URL usa o link do evento)
  python ferramentas/pega_foto.py ID --imagem URL  (quando a foto foi achada em outro lugar, passa o link direto da imagem)

Depois escreve no arquivo do evento (content/agenda/ID.md) as linhas:
  image: /assets/eventos/ID.webp
  image_credit: Divulgacao, via NOME DO SITE
"""
import io
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import urljoin, urlparse

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
AGENDA = RAIZ / "content" / "agenda"
SAIDA = RAIZ / "assets" / "eventos"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
LARGURA = 900


def baixa(url, binario=False):
    # usa o curl do Windows (certificados do sistema), sem desligar a verificacao de seguranca
    r = subprocess.run(["curl.exe", "-sSL", "--max-time", "30", "-A", UA, "-H", "Accept-Language: pt-BR,pt;q=0.9", url],
                       capture_output=True)
    if r.returncode != 0 or not r.stdout:
        raise ValueError("nao consegui abrir: " + r.stderr.decode("utf-8", "replace").strip()[:120])
    return r.stdout if binario else r.stdout.decode("utf-8", "replace")


def acha_imagem(html, base):
    for padrao in (
        r'<meta[^>]+property=["\']og:image(?::secure_url)?["\'][^>]+content=["\']([^"\']+)',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image',
        r'<meta[^>]+name=["\']twitter:image["\'][^>]+content=["\']([^"\']+)',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+name=["\']twitter:image',
    ):
        m = re.search(padrao, html, re.I)
        if m:
            return urljoin(base, m.group(1).replace("&amp;", "&"))
    return None


def salva(img_bytes, destino):
    im = Image.open(io.BytesIO(img_bytes))
    im = im.convert("RGB")
    if im.width < 400:
        raise ValueError(f"imagem pequena demais ({im.width}px)")
    if im.width > LARGURA:
        im = im.resize((LARGURA, round(im.height * LARGURA / im.width)), Image.LANCZOS)
    destino.parent.mkdir(parents=True, exist_ok=True)
    im.save(destino, "WEBP", quality=82)
    return im.size


def le_meta(arq):
    texto = arq.read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---", texto, re.S)
    meta = {}
    if m:
        for linha in m.group(1).splitlines():
            if ":" in linha:
                k, v = linha.split(":", 1)
                meta[k.strip()] = v.strip()
    return meta, texto


def grava_meta(arq, texto, evento_id, fonte):
    if re.search(r"^image:", texto, re.M):
        return
    credito = f"Divulgação, via {fonte}"
    texto = re.sub(r"\n---\n", f"\nimage: /assets/eventos/{evento_id}.webp\nimage_credit: {credito}\n---\n", texto, count=1)
    arq.write_text(texto, encoding="utf-8")


def um(evento_id, url=None, imagem=None):
    arq = AGENDA / f"{evento_id}.md"
    meta, texto = le_meta(arq)
    url = url or meta.get("link")
    if imagem:
        img_url = imagem
    else:
        if not url:
            raise ValueError("evento sem link")
        img_url = acha_imagem(baixa(url), url)
        if not img_url:
            raise ValueError("a pagina nao informa foto")
    bruto = baixa(img_url, binario=True)
    tam = salva(bruto, SAIDA / f"{evento_id}.webp")
    fonte = urlparse(url or img_url).netloc.replace("www.", "")
    grava_meta(arq, texto, evento_id, fonte)
    return img_url, tam


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        sys.exit(1)
    if args[0] == "--todos":
        for arq in sorted(AGENDA.glob("*.md")):
            meta, _ = le_meta(arq)
            if "image" in meta or not meta.get("link"):
                continue
            try:
                u, t = um(arq.stem)
                print("ok   ", arq.stem, t, u[:70])
            except Exception as e:
                print("FALHOU", arq.stem, "->", e)
    else:
        imagem = args[args.index("--imagem") + 1] if "--imagem" in args else None
        url = next((a for a in args[1:] if a.startswith("http") and a != imagem), None)
        print(um(args[0], url, imagem))
