import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMentions, resolveMention, suggest, normalizeName, type KnownEntity } from "./mentions.ts";

test("repère un personnage d'un mot et un lieu", () => {
  const m = parseMentions("Le gouverneur @Nighthill nous envoie au #camp.");
  assert.deepEqual(
    m.map(({ kind, name }) => ({ kind, name })),
    [
      { kind: "npc", name: "Nighthill" },
      { kind: "location", name: "camp" },
    ],
  );
});

test("accepte les noms de plusieurs mots entre crochets", () => {
  const m = parseMentions("On a vu @[Escobert le Rouge] près de #[la vieille tour].");
  assert.equal(m[0].name, "Escobert le Rouge");
  assert.equal(m[1].name, "la vieille tour");
});

test("garde les accents et les apostrophes", () => {
  const m = parseMentions("@Léosin et @d'Arnault");
  assert.deepEqual(m.map((x) => x.name), ["Léosin", "d'Arnault"]);
});

test("ignore les adresses e-mail et les doubles symboles", () => {
  assert.equal(parseMentions("écrire à camille@exemple.fr").length, 0);
  assert.equal(parseMentions("##titre").length, 0);
});

test("les positions encadrent exactement la mention", () => {
  const text = "Voir @Nighthill demain";
  const [m] = parseMentions(text);
  assert.equal(text.slice(m.start, m.end), "@Nighthill");
});

const entities: KnownEntity[] = [
  { id: "1", kind: "npc", name: "Leosin Erlanthar", aliases: ["le moine", "Léo"] },
  { id: "2", kind: "npc", name: "Escobert le Rouge", aliases: [] },
  { id: "3", kind: "location", name: "Greenest", aliases: [] },
];

test("retrouve une fiche par alias, sans tenir compte des accents ni de la casse", () => {
  const [m] = parseMentions("@leo nous a parlé");
  assert.equal(resolveMention(m, entities)?.id, "1");
});

test("ne confond pas un personnage et un lieu du même nom", () => {
  const [m] = parseMentions("@Greenest");
  assert.equal(resolveMention(m, entities), undefined);
});

test("propose des fiches pendant la frappe", () => {
  assert.deepEqual(suggest("Esc", "npc", entities).map((e) => e.id), ["2"]);
  assert.deepEqual(suggest("", "npc", entities), []);
});

test("normalise les espaces et les accents", () => {
  assert.equal(normalizeName("  Léosin   ERLANTHAR "), "leosin erlanthar");
});

test("repère une faction avec &", () => {
  const m = parseMentions("Les &Harpistes et le &[Culte du Dragon] se méfient.");
  assert.deepEqual(
    m.map(({ kind, name }) => ({ kind, name })),
    [
      { kind: "faction", name: "Harpistes" },
      { kind: "faction", name: "Culte du Dragon" },
    ],
  );
});

test("ignore & au milieu d'un mot ou seul", () => {
  assert.equal(parseMentions("R&D, Tom & Jerry").length, 0);
});
