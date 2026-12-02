"""Fichier 6 de l'import : origine et conditions par défaut de chaque info.

Usage : python3 gen_origines.py <dossier de sortie>   (book.json à côté du script)

- section : origine = chapitre et page ; conditions = les phrases du texte
  qui disent quand l'information se donne (« Si les personnages… ») ;
- fiche : origine = première scène du livre qui la mentionne.
Seules les valeurs encore vides sont remplies : ce que le MJ a corrigé à la
main n'est jamais écrasé.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from entities import E

NAME = "La Tyrannie des Dragons"
def q(s):
    assert "$b$" not in (s or "")
    return f"$b${s}$b$"
GUARD = f"""do $g$ begin
  if (select count(*) from campaigns where name = {q(NAME)}) <> 1 then
    raise exception 'Il faut exactement une campagne nommée « {NAME} ». Supprime le doublon, ou renomme ta campagne, puis relance.';
  end if;
end $g$;
"""
CAMP = f"(select id from campaigns where name = {q(NAME)})"

B = json.load(open(os.path.join(os.path.dirname(__file__), "book.json")))
OUT = sys.argv[1]

COND = re.compile(r"^(Si |S'ils? |Lorsqu|Quand |Une fois |Dès qu|Tant qu|À moins qu|Après (qu|avoir))", re.I)
WHO = re.compile(r"personnage|aventurier|groupe|héros|joueur|\bPJ\b|\bils\b|\bil\b", re.I)

def sentences(text):
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if s.strip()]

def conditions(text, must=None, limit=2):
    out = []
    for s in sentences(text):
        if not COND.match(s) or not WHO.search(s) or len(s) < 25:
            continue
        if must and not any(re.search(r"(?<!\w)" + re.escape(f) + r"(?!\w)", s, re.I) for f in must):
            continue
        out.append(s if len(s) <= 260 else s[:257].rsplit(" ", 1)[0] + "…")
        if len(out) == limit:
            break
    return "\n".join(out)

sec_rows, order = [], sorted(B, key=lambda c: (c["position"] in (0, 18), c["position"]))
for c in B:
    prev = None
    for j, s in enumerate(c["sections"], start=1):
        origin = f"Chapitre {c['position']} · {c['title']}" + (f" · p. {s['page']}" if s.get("page") else "")
        cond = conditions(s["body"])
        if not cond and s["kind"] == "read_aloud" and prev:
            cond = f"À lire quand la table arrive à « {prev} »."
        if s["kind"] != "read_aloud":
            prev = s["title"]
        sec_rows.append(f"({c['position']}, {j}, {q(origin)}, {q(cond)})")

ent_rows = []
for kind, name, aliases, _ in E:
    forms = [name] + aliases
    pat = re.compile("|".join(r"(?<!\w)" + re.escape(f) + r"(?!\w)" for f in forms), re.I)
    origin = cond = ""
    for c in order:
        hit = next((s for s in c["sections"] if pat.search(s["title"] + " " + s["body"])), None)
        if hit:
            origin = f"Chapitre {c['position']} · {c['title']} · scène « {hit['title'][:90]} »" + (f" · p. {hit['page']}" if hit.get("page") else "")
            cond = conditions(" ".join(s["body"] for s in c["sections"]), must=forms)
            break
    if origin:
        ent_rows.append(f"('{kind}', {q(name)}, {q(origin)}, {q(cond)})")

sql = f"""-- Import de « {NAME} » : fichier 6. Origine et conditions par défaut de chaque info.
-- À lancer après la migration « origines et carnets » et après les fichiers 1 à 5.
-- Ne remplit que ce qui est encore vide : tes corrections à la main sont gardées.

{GUARD}
update book_sections s
set origin = case when s.origin = '' then v.origin else s.origin end,
    reveal_condition = case when s.reveal_condition = '' then v.cond else s.reveal_condition end
from (values
{(","+chr(10)).join(sec_rows)}
) as v(chapter_position, position, origin, cond), chapters c
where c.campaign_id = {CAMP} and c.position = v.chapter_position
  and s.chapter_id = c.id and s.position = v.position;

update book_entities e
set origin = case when e.origin = '' then v.origin else e.origin end,
    reveal_condition = case when e.reveal_condition = '' then v.cond else e.reveal_condition end
from (values
{(","+chr(10)).join(ent_rows)}
) as v(kind, name, origin, cond)
where e.campaign_id = {CAMP} and e.kind = v.kind::entity_kind and e.name = v.name;
"""
open(os.path.join(OUT, "6-origines-et-conditions.sql"), "w").write(sql)
print(len(sec_rows), "sections,", len(ent_rows), "fiches,",
      sum(1 for r in sec_rows if not r.endswith("$b$$b$)")), "sections avec condition,",
      sum(1 for r in ent_rows if not r.endswith("$b$$b$)")), "fiches avec condition")
