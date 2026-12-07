#!/usr/bin/env python3
"""Gera o app em um único arquivo HTML.

Uso:
  python3 tools/build.py              -> index.html (página completa, abre direto no navegador)
  python3 tools/build.py --artefato   -> dist/irrigamanager-app.html (página completa para publicar no Claude,
                                         sem o histórico de Limoeiro embutido, que fica na base compartilhada)
"""
import base64, json, pathlib, sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
src = (RAIZ / "src" / "app.html").read_text(encoding="utf-8")
icones = (RAIZ / "src" / "icones.html").read_text(encoding="utf-8").strip()
mapas = json.loads((RAIZ / "src" / "mapas.json").read_text(encoding="utf-8"))

urls = []
for rel in mapas["imagens"]:
    dados = (RAIZ / rel).read_bytes()
    urls.append("data:image/jpeg;base64," + base64.b64encode(dados).decode("ascii"))
imgs_js = "var IMGS=%s,DIM=%s;" % (json.dumps(urls), json.dumps(mapas["dimensoes"], separators=(",", ":")))

asp = (RAIZ / "dados" / "aspersores.json").read_text(encoding="utf-8").strip().replace("<", "\\u003c")
corpo = src.replace("<!--SYMBOLS-->", icones).replace("/*IMGS*/", imgs_js).replace("/*ASP*/null", asp)

jag = (RAIZ / "dados" / "jaguaruana.json").read_text(encoding="utf-8").strip().replace("<", "\\u003c")
corpo = corpo.replace("/*JAG0*/null", jag)

histj = json.loads((RAIZ / "dados" / "irrigacao-historico-jaguaruana.json").read_text(encoding="utf-8"))["hist"]
corpo = corpo.replace("/*IRRHISTJ*/null", json.dumps(histj, separators=(",", ":")))

hist = (RAIZ / "dados" / "irrigacao-historico.json").read_text(encoding="utf-8").strip().replace("<", "\\u003c")
# o histórico de irrigação só vai embutido na página local (GitHub); no Claude ele fica na base compartilhada
corpo = corpo.replace("/*IRRHIST*/null", "null" if "--artefato" in sys.argv else hist)

corte = corpo.index("</style>") + len("</style>")
pagina = ('<!DOCTYPE html>\n<html lang="pt-BR"><head><meta charset="utf-8">'
          '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
          + corpo[:corte] + "\n</head><body>\n" + corpo[corte:].lstrip() + "\n</body></html>\n")
if "--artefato" in sys.argv:
    # página completa (a publicação de artefatos pede o documento inteiro, começando por <!DOCTYPE html>)
    destino = RAIZ / "dist" / "irrigamanager-app.html"
    destino.parent.mkdir(exist_ok=True)
else:
    destino = RAIZ / "index.html"
destino.write_text(pagina, encoding="utf-8")

print("gerado:", destino.relative_to(RAIZ), f"({destino.stat().st_size // 1024} KB)")
