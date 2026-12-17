const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../js/nutrition.js');
const { FOODS } = require('../js/foods.js');

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('per gram is per-100g / 100', () => {
  const chicken = FOODS.find((f) => f.id === 'chicken-breast-cooked');
  close(N.perGram(chicken.per100g).kcal, 1.65);
  close(N.perGram(chicken.per100g).protein, 0.31);
});

test('scale multiplies by grams', () => {
  const rice = FOODS.find((f) => f.id === 'rice-white-cooked');
  const n = N.scale(rice.per100g, 158);
  close(n.kcal, 205.4);
  close(n.carbs, 44.24);
});

test('toGrams handles grams, ounces and servings', () => {
  const egg = FOODS.find((f) => f.id === 'egg-whole');
  assert.equal(N.toGrams(80, 'g', egg), 80);
  close(N.toGrams(1, 'oz', egg), 28.349523125);
  assert.equal(N.toGrams(2, 'serving:0', egg), 100);
  assert.equal(N.toGrams(2, 'serving:9', egg), 0);
  assert.equal(N.toGrams(-1, 'g', egg), 0);
  assert.equal(N.toGrams('abc', 'g', egg), 0);
});

test('sumEntries totals all nutrients', () => {
  const egg = FOODS.find((f) => f.id === 'egg-whole');
  const toast = FOODS.find((f) => f.id === 'bread-white');
  const t = N.sumEntries([
    { per100g: egg.per100g, grams: 100 },
    { per100g: toast.per100g, grams: 28 },
  ]);
  close(t.kcal, 143 + 266 * 0.28);
  close(t.sodium, 142 + 490 * 0.28);
  assert.deepEqual(Object.keys(t).sort(), [...N.KEYS].sort());
});

test('macroGrams uses 4/4/9 kcal per gram', () => {
  const m = N.macroGrams(2000, { protein: 30, carbs: 40, fat: 30 });
  close(m.protein, 150);
  close(m.carbs, 200);
  close(m.fat, 600 / 9);
});

test('macroCaloriePercents sums to 100 and handles zero', () => {
  const p = N.macroCaloriePercents({ protein: 25, carbs: 25, fat: 0 });
  close(p.protein, 50);
  close(p.protein + p.carbs + p.fat, 100);
  assert.deepEqual(N.macroCaloriePercents(N.emptyTotals()), { protein: 0, carbs: 0, fat: 0 });
});

test('per100FromServing converts label values', () => {
  const p = N.per100FromServing({ kcal: 200, protein: 20 }, 50);
  assert.equal(p.kcal, 400);
  assert.equal(p.protein, 40);
  assert.equal(p.fat, 0);
  assert.throws(() => N.per100FromServing({ kcal: 1 }, 0));
});

test('Mifflin-St Jeor BMR and TDEE', () => {
  const man = { sex: 'male', age: 30, heightCm: 180, weightKg: 80, activity: 'sedentary' };
  close(N.bmr(man), 800 + 1125 - 150 + 5);
  close(N.tdee(man), 1780 * 1.2);
  close(N.bmr({ ...man, sex: 'female' }), 1780 - 166);
  assert.equal(N.calorieGoalFor(man, -1), Math.round(1780 * 1.2 - 500));
});

test('date helpers', () => {
  assert.equal(N.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(N.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(N.dateKey(N.parseDateKey('2026-07-04')), '2026-07-04');
});

test('fmt rounding', () => {
  assert.equal(N.fmt(1234.6, 'kcal'), '1235');
  assert.equal(N.fmt(3.14159, 'g'), '3.1');
  assert.equal(N.fmt(42.6, 'g'), '43');
  assert.equal(N.fmt(NaN, 'g'), '0');
});

test('food database is well-formed', () => {
  const ids = new Set();
  for (const f of FOODS) {
    assert.ok(!ids.has(f.id), `duplicate id ${f.id}`);
    ids.add(f.id);
    for (const k of N.KEYS) assert.ok(Number.isFinite(f.per100g[k]) && f.per100g[k] >= 0, `${f.id}.${k}`);
    // Macros shouldn't exceed 100 g per 100 g, sugar/fiber/satFat are sub-parts.
    const p = f.per100g;
    assert.ok(p.protein + p.carbs + p.fat <= 101, `${f.id} macros > 100g`);
    assert.ok(p.sugar <= p.carbs + 0.01, `${f.id} sugar > carbs`);
    assert.ok(p.satFat <= p.fat + 0.01, `${f.id} satFat > fat`);
    // Calories should roughly match 4/4/9 (alcohol and fiber cause some drift).
    const est = p.protein * 4 + p.carbs * 4 + p.fat * 9;
    if (f.category !== 'Beverages') assert.ok(Math.abs(est - p.kcal) <= Math.max(25, p.kcal * 0.2), `${f.id}: ${p.kcal} vs est ${est}`);
    for (const s of f.servings) assert.ok(s.grams > 0 && s.label);
  }
});
