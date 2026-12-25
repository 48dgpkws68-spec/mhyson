#!/usr/bin/env python3
"""Bouwt VvE Kenner van bron/ naar de hoofdmap. Alleen standaard Python, plus node voor het voorbeeld (rekenkern.mjs).
Gebruik: python3 bron/build.py            bouwt met bron/site.json
         python3 bron/build.py --site X --uit MAP   ander instellingenbestand en andere uitvoermap (voor proeven met fase verkoop)"""
import glob, hashlib, html, json, os, re, shutil, subprocess, sys
B = os.path.dirname(os.path.abspath(__file__)); arg = sys.argv[1:]
def optie(n, d): return arg[arg.index(n) + 1] if n in arg else d
S = json.load(open(optie("--site", B + "/site.json"), encoding="utf-8")); UIT = os.path.abspath(optie("--uit", os.path.dirname(B)))
FASE, DOM = S["fase"], S["domein"]; VERKOOP = FASE == "verkoop"
if FASE not in ("proef", "verkoop"): sys.exit("FOUT: fase moet proef of verkoop zijn.")
if VERKOOP:
    leeg = [k for k, v in S["bedrijf"].items() if not str(v).strip()]
    if leeg: sys.exit("FOUT: fase verkoop kan niet, deze bedrijfsgegevens zijn leeg: " + ", ".join(leeg))
    if DOM == "mhyson.com": sys.exit("FOUT: fase verkoop kan niet op mhyson.com. Vul eerst het nieuwe domein in.")
NODE = next((n for n in [os.environ.get("NODE"), shutil.which("node"), os.path.expanduser("~/.local/node-v24.22.1-darwin-arm64/bin/node")] if n and os.path.exists(n)), None)
if not NODE: sys.exit("FOUT: node niet gevonden. Zet het pad in de omgevingsvariabele NODE.")
r = subprocess.run([NODE, B + "/voorbeeld.mjs"], capture_output=True, text=True)
if r.returncode: sys.exit("FOUT: het voorbeeld klopt niet meer.\n" + r.stderr[-1500:])
V = json.loads(r.stdout)
def schrijf(pad, tekst):
    p = os.path.join(UIT, pad); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "w", encoding="utf-8").write(tekst)

# ---- code en stijl
os.makedirs(UIT + "/js", exist_ok=True)
for f in glob.glob(UIT + "/js/*"): os.remove(f)
for f in glob.glob(B + "/js/*.mjs"):
    if os.path.basename(f) == "bestellen.mjs" and not VERKOOP: continue
    shutil.copy(f, UIT + "/js/")
shutil.copy(B + "/voorbeeld-pand.json", UIT + "/js/")
schrijf("js/prijzen.mjs", "export default " + open(B + "/prijzen.json", encoding="utf-8").read().strip() + ";\n")
schrijf("js/instellingen.mjs", "".join(f"export const {k} = {json.dumps(v, ensure_ascii=False)};\n" for k, v in {"fase": FASE, "naam": S["naam"], "domein": DOM, "prijs": S["prijs"], **({"mail": S["mail"], "formulier": S["formulier"]} if VERKOOP else {})}.items()))
css = open(B + "/css/stijl.css", encoding="utf-8").read(); schrijf("stijl.css", css)
h = hashlib.sha1(); [h.update(open(f, "rb").read()) for f in sorted(glob.glob(UIT + "/js/*")) + [UIT + "/stijl.css"]]; VER = h.hexdigest()[:8]
for m in ("beeld", "letters"):
    if UIT != os.path.dirname(B): shutil.copytree(os.path.dirname(B) + "/" + m, UIT + "/" + m, dirs_exist_ok=True)
if UIT != os.path.dirname(B):
    os.makedirs(UIT + "/voorbeeld", exist_ok=True)
    for f in glob.glob(os.path.dirname(B) + "/voorbeeld/onderhoudsplan-voorbeeld.*"): shutil.copy(f, UIT + "/voorbeeld/")

# ---- bouwstenen
BRONKORT = re.search(r"BRONKORT = `(.*?)`", open(B + "/js/weergave.mjs", encoding="utf-8").read(), re.S).group(1)
BRON = re.search(r"BRONNEN = `(.*?)`", open(B + "/js/weergave.mjs", encoding="utf-8").read(), re.S).group(1)
teller = 0
def adresveld(_=None):
    global teller; teller += 1; n = teller
    return f'''<form class="adres" data-adresveld id="adresveld-{n}" novalidate><label for="adres-{n}">Adres van het pand</label>
<div class="adres-rij"><div class="adres-in"><input id="adres-{n}" type="text" role="combobox" aria-expanded="false" aria-controls="lijst-{n}" aria-autocomplete="list" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="Straat, huisnummer, plaats"><ul id="lijst-{n}" role="listbox" aria-label="Gevonden adressen" hidden></ul></div><button class="knop">Meet mijn pand</button></div>
<p class="adres-melding" role="status"></p><p class="adres-onder">Gratis en zonder account. Voor gebouwen van 2 tot en met 12 appartementen.</p>
<div class="adres-extra"><button type="button" class="tekstknop verder-gaan" hidden>Verder met uw vorige berekening</button><button type="button" class="tekstknop" data-zelf>Maten zelf invullen</button></div>
<noscript><p class="melding">De rekenhulp heeft JavaScript nodig. Gebruik anders het gratis <a href="/voorbeeld/onderhoudsplan-voorbeeld.xlsx">Excel-voorbeeld</a>.</p></noscript></form>'''
def vul(t):
    t = re.sub(r"<!--(proef|verkoop)-->(.*?)<!--/\1-->", lambda m: m.group(2) if m.group(1) == FASE else "", t, flags=re.S)
    t = re.sub(r"\{\{slot:(.*?)\|(.*?)\}\}", lambda m: f'<section class="slot"><div><h2>{m.group(1)}</h2><p>{m.group(2)}</p></div>{{{{adresveld}}}}</section>', t)
    t = re.sub(r"\{\{adresveld\}\}", adresveld, t)
    w = {**V, "bronnen": BRON, "bronkort": BRONKORT, "naam": S["naam"], "prijs": str(S["prijs"]), "mail": S["mail"], "domein": DOM, **{"bedrijf." + k: html.escape(v) for k, v in S["bedrijf"].items()}}
    t = re.sub(r"\{\{([\w.\-]+)\}\}", lambda m: w[m.group(1)], t)
    return t.replace("€ ", "€\u00a0")
NAV = [("/voorbeeld/", "Voorbeeld"), ("/onderhoudsplan-kleine-vve/", "Is het verplicht?"), ("/zelf-mjop-maken/", "Zelf maken"), ("/reservefonds-berekenen/", "Reservefonds"), ("/mjop-kosten/", "Kosten")]
MERK = '<svg class="merk" viewBox="0 0 34 34" aria-hidden="true"><path fill="#0E1116" d="M0 0h34v34H0z"/><path fill="#FFD400" d="M7 7h20v20H7z"/><path stroke="#0E1116" stroke-width="2" d="M11 27v-8M15 27v-4M19 27v-8M23 27v-4M7 14h7"/></svg>'
def nav(pad): return "".join(f'<a href="{a}"{" aria-current=page" if a == pad else ""}>{b}</a>' for a, b in NAV)
def kop(pad): return ('<p class="proefband"><b>Proefversie.</b> Alles rekent echt, bestellen kan nog niet.</p>' if not VERKOOP else "") + f'''<header class="top"><a class="logo" href="/">{MERK}<span>{S["naam"]}</span></a><nav class="breed" aria-label="Hoofdmenu">{nav(pad)}</nav><details class="menu"><summary>Menu</summary><nav aria-label="Menu">{nav(pad)}<a href="/rekenwijze/">Zo rekenen wij</a></nav></details></header>'''
def voet():
    b = S["bedrijf"]; wie = (f'<p>{b["naam"]}, handelend als {S["naam"]}<br>{b["straat"]}, {b["postcode"]} {b["plaats"]}<br>KvK {b["kvk"]}, btw {b["btw"]}</p>' if VERKOOP else "") + f'<p>Vragen? Mail naar <a href="mailto:{S["mail"]}">{S["mail"]}</a></p>'
    return f'''<footer class="voet"><div class="rolmaat" aria-hidden="true"><div class="lint"></div></div><div class="voet-in"><div><a class="logo" href="/">{MERK}<span>{S["naam"]}</span></a><p>Een rekenhulp voor onderhoud bij kleine VvE's. Geen keuring en geen bouwkundig advies.</p></div><nav aria-label="Voet">{nav("")}</nav><nav aria-label="Over deze site"><a href="/rekenwijze/">Zo rekenen wij</a><a href="/privacy/">Privacy</a>{'<a href="/voorwaarden/">Voorwaarden</a>' if VERKOOP else ""}</nav><div>{wie}</div></div></footer>'''
def zonder(t): return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", t))).strip()

# ---- pagina's
PADEN = []
for f in sorted(glob.glob(B + "/paginas/*.deel")):
    ruw = open(f, encoding="utf-8").read(); meta, inhoud = ruw.split("\n---\n", 1); meta = json.loads(meta)
    if meta.get("fase") and meta["fase"] != FASE: continue
    teller = 0; pad, titel, om = meta["pad"], vul(meta["titel"]), vul(meta["omschrijving"]); inhoud = vul(inhoud)
    dicht = not VERKOOP or meta.get("noindex"); url = f"https://{DOM}{pad}"; ld = []
    if meta.get("schema") == "app": ld.append({"@context": "https://schema.org", "@type": "WebApplication", "name": S["naam"], "url": url, "applicationCategory": "FinanceApplication", "operatingSystem": "Browser", "inLanguage": "nl-NL", "description": om, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR", "description": "Het bedrag per jaar en per appartement is gratis te zien"}})
    vr = re.findall(r"<details><summary>(.*?)</summary>(.*?)</details>", inhoud, re.S)
    if vr: ld.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": zonder(q), "acceptedAnswer": {"@type": "Answer", "text": zonder(a)}} for q, a in vr]})
    if VERKOOP and pad == "/": ld.append({"@context": "https://schema.org", "@type": "Organization", "name": S["naam"], "legalName": S["bedrijf"]["naam"], "url": url, "email": S["mail"]})
    pagina = f'''<!doctype html>
<html lang="nl" data-fase="{FASE}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titel}</title>
<meta name="description" content="{html.escape(om)}">
{'<meta name="robots" content="noindex">' if dicht else f'<link rel="canonical" href="{url}">'}
<meta property="og:title" content="{html.escape(titel)}">
<meta property="og:description" content="{html.escape(om)}">
<meta property="og:image" content="https://{DOM}/beeld/delen.jpg">
<meta property="og:locale" content="nl_NL">
<meta name="theme-color" content="#0E1116">
<meta name="format-detection" content="telephone=no">
<link rel="icon" href="/beeld/merk.svg" type="image/svg+xml">
<link rel="preload" href="/letters/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/stijl.css?v={VER}">
<script>document.documentElement.classList.add('js')</script>
{"".join(f'<link rel="modulepreload" href="/js/{x}.mjs">' for x in ("rekenhulp", "meting", "opslag", "adresveld", "plan", "rekenkern", "weergave", "prijzen", "instellingen", "iconen", "gebouw3d") if meta.get("schema") == "app")}
<script type="module" src="/js/{meta.get("script", "site")}.mjs?v={VER}"></script>
<script defer src="https://stats.1v1battles.com/nv.js" data-website-id="{S["umami"]}"></script>
{"".join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in ld)}
</head>
<body class="{meta.get("klas", "")}">
<a class="sla-over" href="#inhoud">Naar de inhoud</a>
{kop(pad)}
<div id="inhoud">{inhoud}</div>
{voet()}
</body>
</html>
'''
    schrijf(pad.strip("/") if pad.endswith(".html") else pad.strip("/") + "/index.html" if pad != "/" else "index.html", pagina)
    if not dicht: PADEN.append(url)
for oud in ("air-chair", "vergelijk/air-chair-vs-sihoo-doro-c300", "thuiswerkbudget"):
    if DOM == "mhyson.com": schrijf(oud + "/index.html", '<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>Deze pagina is verhuisd</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=/"></head><body><p><a href="/">Ga naar de voorpagina</a></p></body></html>\n')
schrijf("beeld/merk.svg", MERK.replace('class="merk" ', 'xmlns="http://www.w3.org/2000/svg" ').replace(' aria-hidden="true"', ""))
schrijf("robots.txt", "User-agent: *\nAllow: /\n" + (f"Sitemap: https://{DOM}/sitemap.xml\n" if VERKOOP else "")); schrijf(".nojekyll", "")
if VERKOOP:
    schrijf("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{u}</loc></url>" for u in PADEN) + "</urlset>\n")
    P = json.load(open(B + "/prijzen.json", encoding="utf-8"))
    schrijf("llms.txt", f"# {S['naam']}\n\nRekenhulp voor onderhoud bij kleine VvE's (2 tot en met 12 appartementen) in Nederland.\nEen bezoeker vult een adres in, ziet de gemeten maten van het pand en krijgt na hooguit acht vragen het bedrag per appartement per maand.\nHet bedrag is gratis. Het volledige plan als pdf en Excel kost € {S['prijs']} inclusief btw, eenmalig.\nHet is een rekenhulp, geen keuring. Niemand bezoekt het pand.\nPeildatum van de prijzen: {P['peildatum']}\n\n## Prijzen inclusief btw\n" + "".join(f"- {x['naam']}: € {x['laag']} tot € {x['hoog']} per {x['eenheid']}\n" for x in P["regels"]))
else:
    for f in ("sitemap.xml", "llms.txt"):
        if os.path.exists(UIT + "/" + f): os.remove(UIT + "/" + f)

# ---- controle op woorden die er niet in mogen
# De woorden staan in stukjes, anders vindt een zoekopdracht ze in dit bestand.
FOUT = ["\u2014", "\u2013", ", e" + "n ", "binnen" + "kort", "n.v" + ".t.", "n" + ".b.", "richt" + "prijs", "myshop" + "ify", "formsub" + "mit", "WELKOM" + "25", "Air " + "Chair", "Dys" + "on"]
mis = []
for d, dirs, fs in os.walk(UIT):
    dirs[:] = [x for x in dirs if x != ".git"]
    for f in fs:
        if f.rsplit(".", 1)[-1] in ("html", "css", "mjs", "json", "txt", "deel", "py", "svg", "xml"):
            t = open(os.path.join(d, f), encoding="utf-8").read()
            mis += [f"{os.path.relpath(os.path.join(d, f), UIT)}: {w!r}" for w in FOUT if w.lower() in t.lower()] + [f"{f}: emoji" for _ in re.findall("[\U0001F300-\U0001FAFF\u2600-\u27BF]", t)[:1]]
            if f.endswith(".html"): mis += [f"{f}: open veld {x}" for x in re.findall(r"\{\{.*?\}\}", t)[:3]]
if mis: sys.exit("FOUT, verboden woorden:\n" + "\n".join(mis))
print("Gebouwd:", S["naam"], FASE, DOM, "versie", VER)
