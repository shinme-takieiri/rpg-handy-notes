# Extraction structurée du PDF : lignes avec police dominante, par page et colonne.
import pdfplumber, json, sys, collections
pdf = pdfplumber.open(sys.argv[1])
out = []
for i, p in enumerate(pdf.pages):
    W, H = p.width, p.height
    words = p.extract_words(extra_attrs=["fontname", "size"], keep_blank_chars=False, x_tolerance=1.5, y_tolerance=2)
    lines = collections.defaultdict(list)
    for w in words:
        if w["top"] < 30 or w["bottom"] > H - 30:
            continue
        col = 0 if w["x0"] < W / 2 - 5 else 1
        key = (col, round(w["top"] / 3))
        lines[key].append(w)
    rows = []
    for (col, _), ws in lines.items():
        ws.sort(key=lambda w: w["x0"])
        fonts = collections.Counter()
        for w in ws:
            fonts[(w["fontname"].split("+")[-1], round(w["size"]))] += len(w["text"])
        (font, size), _ = fonts.most_common(1)[0]
        rows.append({"page": i, "col": col, "top": round(min(w["top"] for w in ws), 1), "x0": round(ws[0]["x0"]),
                     "font": font, "size": size, "text": " ".join(w["text"] for w in ws)})
    rows.sort(key=lambda r: (r["col"], r["top"]))
    out.extend(rows)
    if i % 25 == 0:
        print(i, file=sys.stderr)
json.dump(out, open(sys.argv[2], "w"), ensure_ascii=False)
