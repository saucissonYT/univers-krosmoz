import hashlib
import json
import re
from pathlib import Path
from urllib.parse import unquote, urljoin, urlparse

from PIL import Image

root = Path(__file__).resolve().parent.parent
output = root / "assets" / "card-thumbnails"
output.mkdir(exist_ok=True)
latest = (root / "data/latest-fiches.js").read_text(encoding="utf-8")
homepage_sources = re.findall(r'image:\s*"([^"]+)"', latest)
index_path = root / "pages/personnages/personnages.html"
index_html = index_path.read_text(encoding="utf-8")
manifest = {}
source_index = output / "sources.json"
known_sources = json.loads(source_index.read_text(encoding="utf-8")) if source_index.exists() else {}


def variants(source):
    if source in manifest:
        return manifest[source]
    original = root / unquote(source).lstrip("/")
    digest = hashlib.sha256(original.read_bytes()).hexdigest()[:12]
    with Image.open(original) as image:
        image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
        sizes = []
        for width in sorted({min(400, image.width), min(800, image.width)}):
            height = max(1, round(image.height * width / image.width))
            destination = output / f"{original.stem}-{digest}-{width}w.webp"
            if not destination.exists():
                image.resize((width, height), Image.Resampling.LANCZOS).save(destination, "WEBP", quality=80, method=6)
            sizes.append({"src": "/" + destination.relative_to(root).as_posix(), "width": width, "height": height})
            known_sources["/" + destination.relative_to(root).as_posix()] = source
    manifest[source] = sizes
    return sizes


for source in homepage_sources:
    variants(source)


def rewrite_tag(match):
    tag = match.group(0)
    attribute = re.search(r'(?<![\w-])(src|srcset)="([^"]+)"', tag)
    if not attribute:
        return tag
    reference = attribute[2] if attribute[1] == "src" else re.sub(r'\s+\d+(?:\.\d+)?[wx]$', '', attribute[2].split(",")[0].strip())
    source = urlparse(urljoin("https://local/pages/personnages/personnages.html", reference)).path
    source = known_sources.get(source, source)
    original = root / unquote(source).lstrip("/")
    if "/card-thumbnails/" in source or not original.is_file() or original.stat().st_size <= 150000:
        return tag
    images = variants(source)
    if attribute[1] == "srcset":
        replacement = ", ".join(f'{image["src"]} {image["width"]}w' for image in images)
        tag = tag[:attribute.start(2)] + replacement + tag[attribute.end(2):]
        if "sizes=" not in tag:
            tag = tag[:-1] + ' sizes="(max-width: 720px) 50vw, 260px">'
    else:
        tag = tag[:attribute.start(2)] + images[0]["src"] + tag[attribute.end(2):]
        if "srcset=" not in tag:
            srcset = ", ".join(f'{image["src"]} {image["width"]}w' for image in images)
            tag = tag[:-1] + f' srcset="{srcset}" sizes="(max-width: 720px) 50vw, 260px">'
        else:
            srcset = ", ".join(f'{image["src"]} {image["width"]}w' for image in images)
            tag = re.sub(r'(?<![\w-])srcset="[^"]*"', f'srcset="{srcset}"', tag)
    return tag


index_html = re.sub(r'<(?:img|source)\b[^>]*>', rewrite_tag, index_html)
index_path.write_text(index_html, encoding="utf-8")
home_manifest = {source: manifest[source] for source in homepage_sources}
(root / "data/card-images.js").write_text("window.KROSMOZ_CARD_IMAGES = " + json.dumps(home_manifest, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
source_index.write_text(json.dumps(known_sources, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"{len(manifest)} images traitées ; miniatures dans assets/card-thumbnails.")
