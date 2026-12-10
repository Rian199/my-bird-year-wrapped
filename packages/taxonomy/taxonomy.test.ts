import test from "node:test";
import assert from "node:assert/strict";
import { resolveTaxon, taxonomyVersion } from "./index.ts";

test("pins current archive and resolves exact names regardless of user display language", () => {
  assert.equal(taxonomyVersion, "eBird/Clements v2026");
  const junco = resolveTaxon("  JUNCO   hyemalis ", "Junco ardoisé");
  assert.equal(junco.status, "species");
  assert.equal(junco.key, "avibase-05FF3C9B");
  assert.equal(junco.commonName, "Dark-eyed Junco");
});

test("groups subspecies and within-species intergrades under a single stable concept", () => {
  const species = resolveTaxon("Cygnus columbianus");
  assert.equal(typeof species.key, "string");
  assert.equal(resolveTaxon("Cygnus columbianus bewickii").key, species.key);
  assert.equal(resolveTaxon("Cygnus columbianus columbianus x bewickii").key, species.key);
});

test("uses the specific form's published parent even when the scientific label contains undescribed", () => {
  const chiloe = resolveTaxon("Tachyeres pteneres [undescribed form]");
  assert.equal(chiloe.sourceCategory, "form");
  assert.equal(chiloe.key, resolveTaxon("Tachyeres pteneres").key);
  assert.equal(chiloe.status, "species");
  assert.equal(resolveTaxon("Odontophorus [undescribed form]").status, "excluded");
});

test("excludes domestic birds, ambiguous taxa and interspecific hybrids", () => {
  for (const name of ["Anas platyrhynchos (Domestic type)", "Struthio camelus/molybdophanes",
    "Anas sp.", "Anas platyrhynchos x rubripes"]) {
    const result = resolveTaxon(name);
    assert.equal(result.status, "excluded", name);
    assert.equal(result.key, null);
  }
});

test("reports unrecognized scientific names and supports unique English names when scientific is empty", () => {
  assert.equal(resolveTaxon("Unknown name", "Mallard").status, "unresolved");
  assert.equal(resolveTaxon("", "Tundra Swan (Bewick’s)").key, resolveTaxon("Cygnus columbianus").key);
  assert.equal(resolveTaxon("").status, "unresolved");
});
