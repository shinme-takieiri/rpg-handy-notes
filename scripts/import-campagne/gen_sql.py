import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from entities import E
B = json.load(open(os.path.join(os.path.dirname(__file__), "book.json")))
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
NAME = "La Tyrannie des Dragons"
def q(s):
    assert "$b$" not in (s or "")
    return "NULL" if s is None else f"$b${s}$b$"
GUARD = f"""do $g$ begin
  if (select count(*) from campaigns where name = {q(NAME)}) <> 1 then
    raise exception 'Il faut exactement une campagne nommée « {NAME} ». Supprime le doublon, ou renomme ta campagne, puis relance.';
  end if;
end $g$;
"""
CAMP = f"(select id from campaigns where name = {q(NAME)})"
chtext = {c["position"]: " ".join(s["title"] + " " + s["body"] for s in c["sections"]) for c in B}
def first_chapter(forms):
    for pos in list(range(1, 18)) + [0, 18]:
        if any(re.search(r"(?<!\w)" + re.escape(f) + r"(?!\w)", chtext[pos], re.I) for f in forms): return pos
    return None

head = lambda n, total, what: f"-- Import de « {NAME} » : fichier {n} sur {total}. {what}\n-- À coller tel quel dans Supabase > SQL Editor, puis Run. Relancer un fichier ne crée pas de doublon.\n\n" + GUARD + "\n"

# Fichier 1 : chapitres et fiches du livre
p1 = []
for c in B:
    p1.append(f"insert into chapters (campaign_id, position, part, title) values ({CAMP}, {c['position']}, {q(c['part'])}, {q(c['title'])})\n  on conflict (campaign_id, position) do update set part = excluded.part, title = excluded.title;")
p1.append("")
for kind, name, aliases, desc in E:
    fc = first_chapter([name] + aliases)
    fcs = f"(select id from chapters where campaign_id = {CAMP} and position = {fc})" if fc is not None else "NULL"
    p1.append(f"insert into book_entities (campaign_id, kind, name, description, first_chapter_id) values ({CAMP}, '{kind}', {q(name)}, {q(desc)}, {fcs})\n  on conflict (campaign_id, kind, name) do update set description = excluded.description, first_chapter_id = excluded.first_chapter_id;")
    for a in aliases:
        p1.append(f"insert into book_entity_aliases (entity_id, alias) select id, {q(a)} from book_entities where campaign_id = {CAMP} and kind = '{kind}' and name = {q(name)} on conflict do nothing;")

# Fichiers suivants : sections, par lots de chapitres (~300 ko)
batches, cur, size = [], [], 0
for c in B:
    sz = sum(len(s["body"]) for s in c["sections"])
    if cur and size + sz > 280_000: batches.append(cur); cur, size = [], 0
    cur.append(c); size += sz
if cur: batches.append(cur)
total = 1 + len(batches)
open(f"{OUT}/1-chapitres-et-fiches.sql", "w").write(head(1, total, f"Les {len(B)} chapitres et les {len(E)} fiches du livre (PNJ, lieux, factions, objets).") + "\n".join(p1) + "\n")
for i, batch in enumerate(batches, start=2):
    parts = []
    for c in batch:
        parts.append(f"-- Chapitre {c['position']} : {c['title']}")
        parts.append(f"delete from book_sections where chapter_id = (select id from chapters where campaign_id = {CAMP} and position = {c['position']});")
        rows = [f"({j}, '{s['kind']}', {q(s['title'][:200])}, {q(s['body'])}, {s['page']})" for j, s in enumerate(c["sections"], start=1)]
        parts.append("insert into book_sections (chapter_id, position, kind, title, body, page)\nselect (select id from chapters where campaign_id = " + CAMP + f" and position = {c['position']}), v.position, v.kind::section_kind, v.title, v.body, v.page\nfrom (values\n" + ",\n".join(rows) + "\n) as v(position, kind, title, body, page);\n")
    rng = f"chapitres {batch[0]['position']} à {batch[-1]['position']}" if len(batch) > 1 else f"chapitre {batch[0]['position']}"
    open(f"{OUT}/{i}-sections-{batch[0]['position']:02d}-{batch[-1]['position']:02d}.sql", "w").write(head(i, total, f"Texte du livre, {rng}. Lance d'abord le fichier 1.") + "\n".join(parts))
print(total, "fichiers")
