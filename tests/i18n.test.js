const test = require("node:test");
const assert = require("node:assert/strict");

const { STRINGS } = require("../site/i18n.js");
const { ERRORS, ROUNDS } = require("../site/game.js");

function shape(obj, prefix = "") {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix + key;
    if (value && typeof value === "object" && !Array.isArray(value)) return shape(value, path + ".");
    return [`${path}: ${Array.isArray(value) ? "array" : typeof value}`];
  }).sort();
}

test("Norwegian and English have the same keys", () => {
  assert.deepEqual(shape(STRINGS.en), shape(STRINGS.no));
});

for (const [lang, s] of Object.entries(STRINGS)) {
  test(`${lang}: every round and error code has text`, () => {
    for (const id of ROUNDS) {
      assert.ok(s.rounds[id].name && s.rounds[id].rule, `rounds.${id}`);
    }
    for (const code of Object.values(ERRORS)) {
      assert.ok(s.errors[code], `errors.${code}`);
    }
  });

  test(`${lang}: plurals`, () => {
    assert.notEqual(s.slips(1).replace("1", ""), s.slips(2).replace("2", ""));
  });
}
