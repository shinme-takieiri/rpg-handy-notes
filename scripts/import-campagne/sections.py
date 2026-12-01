import json, re, collections, sys
L = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'lines.json'))

PART1, PART2 = "Hoard of the Dragon Queen", "The Rise of Tiamat"
CHAPTERS = [  # (position, part, title, first book page, last book page)
    (0, None, "Introduction et aperçu de la campagne", 4, 21),
    (1, PART1, "Greenest en flammes", 22, 28),
    (2, PART1, "Le camp des pillards", 29, 35),
    (3, PART1, "La couveuse de dragons", 36, 43),
    (4, PART1, "Sur la route", 44, 54),
    (5, PART1, "Construction en cours", 55, 58),
    (6, PART1, "Le château de Naerytar", 59, 77),
    (7, PART1, "Le pavillon de chasse", 78, 87),
    (8, PART1, "Le château dans les nuages", 88, 103),
    (9, PART2, "Le conseil de Waterdeep", 104, 109),
    (10, PART2, "La Sea of Moving Ice", 110, 123),
    (11, PART2, "Mort aux chuchoteurs : Varram le Blanc", 124, 133),
    (12, PART2, "Mort aux chuchoteurs : Neronvain", 134, 139),
    (13, PART2, "Le culte contre-attaque", 140, 143),
    (14, PART2, "Les dragons métalliques se lèvent", 144, 147),
    (15, PART2, "La tour de Xonthal", 148, 160),
    (16, PART2, "Mission à Thay", 161, 163),
    (17, PART2, "Le retour de Tiamat", 164, 175),
    (18, None, "Annexes : bases de l'histoire, conseil, objets magiques, monstres", 176, 191),
]

READ = {("ScalySansCaps", 9)}
def is_heading(r):
    return r["font"].startswith("MrEaves") and 10 <= r["size"] <= 16 and len(re.sub(r"[\d\s.]", "", r["text"])) >= 2
def is_chapter_title(r):
    return r["font"].startswith("MrEaves") and r["size"] >= 18
def is_noise(r):
    t = r["text"].strip()
    if re.fullmatch(r"[\d\s.]*", t): return True
    if r["font"].startswith("Fd") or r["size"] <= 6: return True      # cartes, légendes
    if re.match(r"^CHAPITRE \d+ \|", t) or re.match(r"^(CHAPITRE|ANNEXE)", t) and r["size"] <= 7: return True
    return False

# Vocabulaire : mots le plus souvent écrits avec une majuscule au milieu d'une phrase.
cap, low = collections.Counter(), collections.Counter()
for r in L:
    if r["font"] == "ScalySansRemakeRegular":
        ws = r["text"].split()
        for w in ws[1:]:
            k = re.sub(r"[^\w'’-]", "", w)
            if not k: continue
            (cap if k[0].isupper() else low)[k.lower()] += 1
PROPER = {k for k in cap if cap[k] >= 2 and cap[k] > 2 * low[k]}
SMALL = {"de","du","des","la","le","les","et","d","l","à","au","aux","en","sur","sous","dans"}

import unicodedata, bisect
def strip_acc(w): return "".join(c for c in unicodedata.normalize("NFD", w) if unicodedata.category(c) != "Mn")
KNOWN = collections.Counter()
for r in L:
    if r["font"] == "ScalySansRemakeRegular":
        for w in re.findall(r"[\w'’-]+", r["text"].lower()): KNOWN[w] += 1
KSORT = sorted(KNOWN)
ACCENT = {}
for w, n in KNOWN.items():
    k = strip_acc(w)
    if k not in ACCENT or KNOWN[ACCENT[k]] < n: ACCENT[k] = w
def is_prefix(p):
    i = bisect.bisect_left(KSORT, p); return i < len(KSORT) and KSORT[i].startswith(p)
def fix_words(t):
    toks = t.split(" "); out = []
    for tok in toks:
        if out:
            a, b = out[-1].lower(), tok.lower()
            if a.isalpha() and b.isalpha() and ((a not in KNOWN or b not in KNOWN) and is_prefix(a + b) or KNOWN[a + b] > max(KNOWN[a], KNOWN[b])):
                out[-1] = out[-1] + tok; continue
        out.append(tok)
    res = []
    for w in out:
        if re.fullmatch(r"[A-Z]{2}[a-zà-ÿ]+", w): w = w[0] + w[1:].lower()
        lw = w.lower(); base = strip_acc(lw)
        if lw not in KNOWN and base in ACCENT and ACCENT[base] != lw and strip_acc(ACCENT[base]) == base:
            acc = ACCENT[base]; w = acc if w.islower() else (acc.upper() if w.isupper() else acc[:1].upper() + acc[1:])
        res.append(w)
    return " ".join(res)

def nice_title(t):
    t = re.sub(r"\s+", " ", t).strip().rstrip(".")
    t = fix_words(t)
    t = re.sub(r"^([A-Z]?\d+[a-z]?)\s*\.\s*", r"\1. ", t)
    if t.upper() != t:  # déjà en casse mixte
        m = re.search(r"[^\W\d_]", t)
        return t[:m.start()] + t[m.start()].upper() + t[m.start()+1:] if m else t
    words = t.lower().split(" ")
    out = []
    for i, w in enumerate(words):
        core = w.strip("()\"'’")
        if core in PROPER and core not in SMALL:
            w = w.replace(core, core[:1].upper() + core[1:], 1)
        out.append(w)
    s = " ".join(out)
    m = re.search(r"[^\W\d_]", s)
    if m: s = s[:m.start()] + s[m.start()].upper() + s[m.start()+1:]
    return s

def kind_of(title):
    u = title.upper()
    if re.match(r"^[A-Z]?\d+[A-Z]?\.", title): return "location"
    if "RÉCOMPENSE" in u or "RECOMPENSE" in u or "TRÉSOR" in u or "TRESOR" in u: return "treasure"
    if "RENCONTRE" in u or "ATTAQUE" in u or "EMBUSCADE" in u: return "encounter"
    return "text"

def fix_body(s):
    toks = s.split(" "); out = []
    for tok in toks:
        if out:
            a, b = out[-1].lower(), tok.lower()
            if a.isalpha() and b.isalpha() and KNOWN[a + b] >= 3 and KNOWN[a + b] >= 4 * min(KNOWN[a] or 1, KNOWN[b] or 1) and (KNOWN[a] < 20 or KNOWN[b] < 20):
                out[-1] = out[-1] + tok; continue
        out.append(tok)
    return " ".join(out)

def join(lines):
    s = ""
    for t in lines:
        t = t.strip()
        if not s: s = t; continue
        if s.endswith("-") and t[:1].islower(): s = s[:-1] + t
        else: s += " " + t
    s = re.sub(r"\s+([,.;:!?)])", r"\1", s)
    s = re.sub(r"\s+", " ", s)
    return fix_body(s.strip())

result = []
for pos, part, title, a, b in CHAPTERS:
    rows = [r for r in L if a <= r["page"] <= b]
    sections = []
    cur = {"title": "Ouverture du chapitre", "kind": "text", "page": a, "lines": []}
    heading = cur["title"]
    def flush():
        if cur and join(cur["lines"]): sections.append({k: cur[k] for k in ("title","kind","page")} | {"body": join(cur["lines"])})
    mode = "text"
    for r in rows:
        if is_chapter_title(r) or is_noise(r): continue
        if is_heading(r):
            # titres sur deux lignes consécutives
            if cur and not cur["lines"] and cur.get("_h") and r["page"] == cur["page"]:
                cur["title"] = nice_title(cur["_raw"] + " " + r["text"]); cur["_raw"] += " " + r["text"]; cur["kind"] = kind_of(cur["_raw"]); heading = cur["title"]; continue
            flush()
            heading = nice_title(r["text"])
            cur = {"title": heading, "kind": kind_of(r["text"]), "page": r["page"], "lines": [], "_h": True, "_raw": r["text"]}
            mode = "text"; continue
        f = (r["font"], r["size"])
        if f in READ and mode != "read":
            flush(); cur = {"title": f"À lire : {heading}", "kind": "read_aloud", "page": r["page"], "lines": []}; mode = "read"
        elif f not in READ and mode == "read":
            flush(); cur = {"title": f"{heading} (suite)", "kind": kind_of(heading) if kind_of(heading)!="location" else "location", "page": r["page"], "lines": []}; mode = "text"
        cur["lines"].append(r["text"])
    flush()
    # fusion des « (suite) » trop courts dans la section précédente
    merged = []
    for s in sections:
        if s["title"].endswith("(suite)") and merged and merged[-1]["kind"] != "read_aloud" and False: pass
        merged.append(s)
    if merged and merged[0]["title"] == "Ouverture du chapitre":
        toks = merged[0]["body"].split(" ")
        for i in range(1, min(15, len(toks) - 1)):
            if re.fullmatch(r"[B-Z]", toks[i]) and KNOWN[(toks[i] + toks[0]).lower()] >= 3:
                letter = toks.pop(i); toks[0] = letter + toks[0]; break
        merged[0]["body"] = re.sub(r"^([A-Z]) ([A-ZÀ-Ü]{2,})", r"\1\2", " ".join(toks))
    for a_, b_ in {"PRÈS SON": "APRÈS SON", "E CULTE A ACQUIS": "LE CULTE A ACQUIS", "château de L Skyreach": "château de Skyreach",
                   "UCOURS DE CETTE AVENTURE, LES A héros": "AU COURS DE CETTE AVENTURE, LES héros",
                   "UTOUT DÉBUT DE SON ÉLÉVATION, SEVERIN A s'est": "AU TOUT DÉBUT DE SON ÉLÉVATION, SEVERIN s'est",
                   "LA TRANNIE": "LA TYRANNIE"}.items():
        if merged: merged[0]["body"] = merged[0]["body"].replace(a_, b_, 1)
    fused = []
    for s_ in merged:
        if len(fused) >= 2 and fused[-1]["kind"] != "read_aloud" and len(fused[-1]["body"]) < 25 and fused[-2]["kind"] == "read_aloud" and s_["kind"] == "read_aloud":
            gap = fused.pop()["body"]; fused[-1]["body"] = join([fused[-1]["body"], gap, s_["body"]]); continue
        fused.append(s_)
    merged = fused
    result.append({"position": pos, "part": part, "title": title, "sections": merged})

json.dump(result, open("book.json", "w"), ensure_ascii=False, indent=1)
for ch in result:
    n = len(ch["sections"]); ra = sum(s["kind"]=="read_aloud" for s in ch["sections"]); size = sum(len(s["body"]) for s in ch["sections"])
    print(ch["position"], ch["title"][:40], n, "sections", ra, "à lire", size//1000, "k car.")
