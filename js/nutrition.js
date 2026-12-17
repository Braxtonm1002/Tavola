/*
 * Pure nutrition math. No DOM access, so it can be unit-tested in Node.
 */
(function (root) {
  // `kind` controls how progress is shown: target = aim for it, limit = stay under, min = get at least.
  const NUTRIENTS = [
    { key: 'kcal', label: 'Calories', unit: 'kcal', kind: 'target' },
    { key: 'protein', label: 'Protein', unit: 'g', kind: 'target' },
    { key: 'carbs', label: 'Carbs', unit: 'g', kind: 'target' },
    { key: 'fat', label: 'Fat', unit: 'g', kind: 'target' },
    { key: 'fiber', label: 'Fiber', unit: 'g', kind: 'min' },
    { key: 'sugar', label: 'Sugar', unit: 'g', kind: 'limit' },
    { key: 'satFat', label: 'Saturated fat', unit: 'g', kind: 'limit' },
    { key: 'sodium', label: 'Sodium', unit: 'mg', kind: 'limit' },
  ];
  const KEYS = NUTRIENTS.map((n) => n.key);

  // Calories per gram of each macronutrient (Atwater factors).
  const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 };

  const GRAMS_PER_OZ = 28.349523125;

  const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

  const ACTIVITY_LEVELS = [
    { key: 'sedentary', label: 'Sedentary (little/no exercise)', factor: 1.2 },
    { key: 'light', label: 'Lightly active (1-3 days/week)', factor: 1.375 },
    { key: 'moderate', label: 'Moderately active (3-5 days/week)', factor: 1.55 },
    { key: 'active', label: 'Very active (6-7 days/week)', factor: 1.725 },
    { key: 'extra', label: 'Extra active (physical job + training)', factor: 1.9 },
  ];

  const DEFAULT_GOALS = {
    kcal: 2000,
    split: { protein: 30, carbs: 40, fat: 30 }, // percent of calories
    fiber: 28,
    sugar: 50,
    satFat: 20,
    sodium: 2300,
  };

  function emptyTotals() {
    const t = {};
    for (const k of KEYS) t[k] = 0;
    return t;
  }

  /** Nutrients for `grams` of a food whose values are given per 100 g. */
  function scale(per100g, grams) {
    const out = {};
    const factor = (Number(grams) || 0) / 100;
    for (const k of KEYS) out[k] = (Number(per100g[k]) || 0) * factor;
    return out;
  }

  /** Nutrients for exactly one gram, i.e. "1 g of X is Y calories". */
  function perGram(per100g) {
    return scale(per100g, 1);
  }

  /** Sum nutrients across logged entries ({ per100g, grams }). */
  function sumEntries(entries) {
    const total = emptyTotals();
    for (const e of entries) {
      const n = scale(e.per100g, e.grams);
      for (const k of KEYS) total[k] += n[k];
    }
    return total;
  }

  /**
   * Convert an amount in a unit to grams.
   * unit: 'g' | 'oz' | 'serving:<index>' (index into food.servings)
   */
  function toGrams(amount, unit, food) {
    const a = Number(amount);
    if (!Number.isFinite(a) || a < 0) return 0;
    if (unit === 'g') return a;
    if (unit === 'oz') return a * GRAMS_PER_OZ;
    if (typeof unit === 'string' && unit.startsWith('serving:')) {
      const s = food && food.servings && food.servings[Number(unit.slice(8))];
      return s ? a * s.grams : 0;
    }
    return 0;
  }

  /** Macro gram targets from a calorie goal and a percent split. */
  function macroGrams(kcal, split) {
    return {
      protein: (kcal * (split.protein || 0)) / 100 / KCAL_PER_GRAM.protein,
      carbs: (kcal * (split.carbs || 0)) / 100 / KCAL_PER_GRAM.carbs,
      fat: (kcal * (split.fat || 0)) / 100 / KCAL_PER_GRAM.fat,
    };
  }

  /** Full per-nutrient targets object (same keys as totals). */
  function goalTargets(goals) {
    const m = macroGrams(goals.kcal, goals.split);
    return {
      kcal: goals.kcal,
      protein: m.protein,
      carbs: m.carbs,
      fat: m.fat,
      fiber: goals.fiber,
      sugar: goals.sugar,
      satFat: goals.satFat,
      sodium: goals.sodium,
    };
  }

  /** Share of calories from each macro, in percent (0 if no calories). */
  function macroCaloriePercents(totals) {
    const p = totals.protein * KCAL_PER_GRAM.protein;
    const c = totals.carbs * KCAL_PER_GRAM.carbs;
    const f = totals.fat * KCAL_PER_GRAM.fat;
    const sum = p + c + f;
    if (sum <= 0) return { protein: 0, carbs: 0, fat: 0 };
    return { protein: (p / sum) * 100, carbs: (c / sum) * 100, fat: (f / sum) * 100 };
  }

  /** Basal metabolic rate via Mifflin-St Jeor. */
  function bmr({ sex, age, heightCm, weightKg }) {
    const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
    return sex === 'female' ? base - 161 : base + 5;
  }

  /** Total daily energy expenditure. */
  function tdee(profile) {
    const lvl = ACTIVITY_LEVELS.find((l) => l.key === profile.activity) || ACTIVITY_LEVELS[0];
    return bmr(profile) * lvl.factor;
  }

  /**
   * Calorie goal for a weekly weight-change rate in lb/week
   * (negative = lose). ~3500 kcal per lb -> 500 kcal/day per lb/week.
   */
  function calorieGoalFor(profile, lbPerWeek) {
    return Math.round(tdee(profile) + lbPerWeek * 500);
  }

  /** Convert nutrient values for a serving of `servingGrams` into per-100 g values. */
  function per100FromServing(values, servingGrams) {
    const g = Number(servingGrams);
    if (!(g > 0)) throw new Error('Serving size must be greater than 0 g');
    const out = {};
    for (const k of KEYS) out[k] = ((Number(values[k]) || 0) * 100) / g;
    return out;
  }

  /** Round for display: no decimals for kcal/mg, one decimal under 10 g otherwise. */
  function fmt(value, unit) {
    if (!Number.isFinite(value)) return '0';
    if (unit === 'kcal' || unit === 'mg') return String(Math.round(value));
    const abs = Math.abs(value);
    if (abs > 0 && abs < 10) return String(Math.round(value * 10) / 10);
    return String(Math.round(value));
  }

  /** YYYY-MM-DD in local time. */
  function dateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function addDays(key, n) {
    const d = parseDateKey(key);
    d.setDate(d.getDate() + n);
    return dateKey(d);
  }

  const api = {
    NUTRIENTS, KEYS, KCAL_PER_GRAM, GRAMS_PER_OZ, MEALS, ACTIVITY_LEVELS, DEFAULT_GOALS,
    emptyTotals, scale, perGram, sumEntries, toGrams, macroGrams, goalTargets,
    macroCaloriePercents, bmr, tdee, calorieGoalFor, per100FromServing, fmt,
    dateKey, parseDateKey, addDays,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LoomNutrition = api;
})(typeof window !== 'undefined' ? window : globalThis);
