# Import de la campagne

Transforme le PDF de *La Tyrannie des Dragons* en fichiers SQL à coller dans l'éditeur SQL de Supabase : chapitres, sections du livre (textes à lire repérés) et fiches du livre (PNJ, lieux, factions, objets) avec leurs autres noms.

Le texte du livre n'est jamais versé dans ce dépôt : seuls les scripts et la liste des fiches (résumés rédigés pour le MJ) y sont.

```
pip install pdfplumber
python3 extract.py "La Tyrannie des Dragons.pdf" lines.json   # lignes + police, ~3 min
python3 sections.py                                           # lines.json -> book.json
python3 gen_sql.py sql/                                       # book.json + entities.py -> sql/*.sql
```

Repères utilisés dans `sections.py` (propres à cette édition) :

- titres : police MrEaves, 10 à 16 pt ; titres de chapitre au-delà ;
- textes à lire : ScalySansCaps 9 pt ;
- numéro de page du livre = index de page du PDF (la couverture compte pour une page) ;
- découpage en chapitres d'après le sommaire (`CHAPTERS`).

Les fichiers SQL visent la campagne nommée exactement « La Tyrannie des Dragons » et s'arrêtent s'il y en a zéro ou plusieurs. On peut les relancer : chapitres et fiches sont mis à jour, les sections d'un chapitre sont remplacées.

## Origines et conditions

`python3 gen_origines.py <dossier>` écrit le fichier 6 : origine (chapitre, scène, page) et conditions par défaut de chaque section et de chaque fiche. Il ne remplit que les valeurs vides.
