/* Loom — UI and persistence. Depends on LoomFoods and LoomNutrition. */
(function () {
  'use strict';
  const { FOODS, CATEGORIES } = window.LoomFoods;
  const N = window.LoomNutrition;

  const STORAGE_KEY = 'loom.v1';
  const MACRO_COLORS = { protein: 'var(--protein)', carbs: 'var(--carbs)', fat: 'var(--fat)' };

  // ---------- State & persistence ----------
  function defaultState() {
    return { goals: structuredClone(N.DEFAULT_GOALS), customFoods: [], log: {}, recent: [] };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch (err) {
      console.error('Could not read saved data', err);
      return defaultState();
    }
  }

  function normalizeState(s) {
    const d = defaultState();
    return {
      goals: { ...d.goals, ...(s.goals || {}), split: { ...d.goals.split, ...((s.goals || {}).split || {}) } },
      customFoods: Array.isArray(s.customFoods) ? s.customFoods : [],
      log: s.log && typeof s.log === 'object' ? s.log : {},
      recent: Array.isArray(s.recent) ? s.recent : [],
    };
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  let state = loadState();
  const ui = {
    date: N.dateKey(new Date()),
    tab: 'diary',
    addingMeal: null, // meal name when the Foods tab was opened from "+ Add food"
    category: 'All',
    query: '',
    editing: null, // { mode: 'new', food } | { mode: 'edit', entry }
  };

  // ---------- Helpers ----------
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function allFoods() {
    return [...state.customFoods, ...FOODS];
  }
  function findFood(id) {
    return allFoods().find((f) => f.id === id);
  }
  function dayEntries(date = ui.date) {
    return state.log[date] || [];
  }

  function friendlyDate(key) {
    const today = N.dateKey(new Date());
    if (key === today) return 'Today';
    if (key === N.addDays(today, -1)) return 'Yesterday';
    if (key === N.addDays(today, 1)) return 'Tomorrow';
    return N.parseDateKey(key).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function unitLabel(unit, servings) {
    if (unit === 'g') return 'g';
    if (unit === 'oz') return 'oz';
    const s = servings && servings[Number(String(unit).slice(8))];
    return s ? `× ${s.label}` : 'g';
  }

  function progressClass(kind, value, target) {
    if (!target) return '';
    const r = value / target;
    if (kind === 'limit') return r > 1 ? 'over' : r > 0.85 ? 'warn' : '';
    if (kind === 'target') return r > 1.1 ? 'over' : '';
    return ''; // 'min' — more is fine
  }

  function barHtml(kind, value, target, color) {
    const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
    const cls = progressClass(kind, value, target);
    const style = `width:${pct}%;${color && !cls ? `background:${color};` : ''}`;
    return `<div class="bar"><div class="fill ${cls}" style="${style}"></div></div>`;
  }

  // ---------- Rendering: diary ----------
  function renderDiary() {
    $('#date-label').textContent = friendlyDate(ui.date);
    const entries = dayEntries();
    const totals = N.sumEntries(entries);
    const targets = N.goalTargets(state.goals);

    // Use rounded figures so Goal − Food = Remaining always adds up on screen.
    const remaining = Math.round(targets.kcal) - Math.round(totals.kcal);
    $('#sum-goal').textContent = N.fmt(targets.kcal, 'kcal');
    $('#sum-food').textContent = N.fmt(totals.kcal, 'kcal');
    $('#sum-remaining').textContent = N.fmt(Math.abs(remaining), 'kcal');
    $('#sum-remaining-lbl').textContent = remaining < 0 ? 'Over' : 'Remaining';
    $('.kcal-equation .remaining').classList.toggle('over', remaining < 0);
    const sumBar = $('#sum-bar');
    sumBar.style.width = `${Math.min(100, (totals.kcal / targets.kcal) * 100 || 0)}%`;
    sumBar.classList.toggle('over', remaining < 0);

    const pcts = N.macroCaloriePercents(totals);
    $('#macro-cards').innerHTML = ['protein', 'carbs', 'fat'].map((k) => {
      const meta = N.NUTRIENTS.find((n) => n.key === k);
      return `<div class="macro">
        <div class="name"><span class="dot" style="background:${MACRO_COLORS[k]}"></span>${meta.label}</div>
        <div class="vals"><b>${N.fmt(totals[k], 'g')}</b> / ${N.fmt(targets[k], 'g')} g · ${Math.round(pcts[k])}%</div>
        ${barHtml('target', totals[k], targets[k], MACRO_COLORS[k])}
      </div>`;
    }).join('');

    $('#micro-bars').innerHTML = N.NUTRIENTS.filter((n) => ['fiber', 'sugar', 'satFat', 'sodium'].includes(n.key)).map((n) => {
      const word = n.kind === 'limit' ? 'max' : 'min';
      return `<div class="micro">
        <span>${n.label}</span>
        ${barHtml(n.kind, totals[n.key], targets[n.key])}
        <span class="vals">${N.fmt(totals[n.key], n.unit)} / ${N.fmt(targets[n.key], n.unit)} ${n.unit} ${word}</span>
      </div>`;
    }).join('');

    $('#meals').innerHTML = N.MEALS.map((meal) => {
      const items = entries.filter((e) => e.meal === meal);
      const mealKcal = N.sumEntries(items).kcal;
      const rows = items.map((e) => {
        const n = N.scale(e.per100g, e.grams);
        const amountText = e.unit === 'g' ? `${N.fmt(e.grams, 'g')} g` : `${+Number(e.amount).toFixed(2)} ${unitLabel(e.unit, e.servings)} (${N.fmt(e.grams, 'g')} g)`;
        return `<li class="entry" data-action="edit-entry" data-id="${esc(e.id)}">
          <div>
            <div class="title">${esc(e.name)}</div>
            <div class="sub">${esc(amountText)} · P ${N.fmt(n.protein, 'g')} · C ${N.fmt(n.carbs, 'g')} · F ${N.fmt(n.fat, 'g')}</div>
          </div>
          <div class="kcal">${N.fmt(n.kcal, 'kcal')}</div>
        </li>`;
      }).join('');
      return `<section class="meal">
        <div class="meal-head"><h2>${meal}</h2><span class="kcal">${N.fmt(mealKcal, 'kcal')} kcal</span></div>
        <ul class="entries">${rows}</ul>
        <button class="add-food" data-action="add-to-meal" data-meal="${meal}">+ Add food</button>
      </section>`;
    }).join('');
  }

  // ---------- Rendering: foods ----------
  function renderChips() {
    const cats = ['All', 'Recent', ...(state.customFoods.length ? ['Custom'] : []), ...CATEGORIES];
    if (!cats.includes(ui.category)) ui.category = 'All';
    $('#category-chips').innerHTML = cats.map((c) =>
      `<button class="chip ${c === ui.category ? 'active' : ''}" data-action="category" data-cat="${esc(c)}">${esc(c)}</button>`
    ).join('');
  }

  function filteredFoods() {
    let list;
    if (ui.category === 'Recent') list = state.recent.map(findFood).filter(Boolean);
    else if (ui.category === 'All') list = allFoods();
    else list = allFoods().filter((f) => f.category === ui.category);

    const q = ui.query.trim().toLowerCase();
    if (q) {
      const terms = q.split(/\s+/);
      list = list.filter((f) => terms.every((t) => f.name.toLowerCase().includes(t)));
    }
    return list;
  }

  function renderFoods() {
    $('#adding-banner').hidden = !ui.addingMeal;
    if (ui.addingMeal) $('#adding-text').textContent = `Adding to ${ui.addingMeal} · ${friendlyDate(ui.date)}`;
    renderChips();

    const list = filteredFoods();
    if (!list.length) {
      const msg = ui.category === 'Recent' ? 'Foods you log will show up here.' : 'No foods match. Try another search or add a custom food.';
      $('#food-list').innerHTML = `<li class="empty">${msg}</li>`;
      return;
    }
    $('#food-list').innerHTML = list.map((f) => {
      const p = f.per100g;
      const g1 = N.perGram(p);
      return `<li class="food" data-action="pick-food" data-id="${esc(f.id)}">
        <div class="title">${esc(f.name)}${f.builtIn ? '' : '<span class="tag">custom</span>'}</div>
        <div class="pergram">1 g = <b>${(Math.round(g1.kcal * 100) / 100)}</b> kcal</div>
        <div class="sub">
          ${N.fmt(p.kcal, 'kcal')} kcal · P ${N.fmt(p.protein, 'g')} g · C ${N.fmt(p.carbs, 'g')} g · F ${N.fmt(p.fat, 'g')} g · Sugar ${N.fmt(p.sugar, 'g')} g
          ${f.builtIn ? '' : ` · <button class="del" data-action="delete-custom" data-id="${esc(f.id)}">delete</button>`}
        </div>
      </li>`;
    }).join('');
  }

  // ---------- Rendering: goals ----------
  function renderGoals() {
    const form = $('#goals-form');
    const g = state.goals;
    form.kcal.value = g.kcal;
    form.protein.value = g.split.protein;
    form.carbs.value = g.split.carbs;
    form.fat.value = g.split.fat;
    form.fiber.value = g.fiber;
    form.sugar.value = g.sugar;
    form.satFat.value = g.satFat;
    form.sodium.value = g.sodium;
    $('#goals-error').hidden = true;
    updateSplitPreview();
  }

  function readGoalsForm() {
    const f = $('#goals-form');
    const num = (name) => Number(f[name].value);
    return {
      kcal: num('kcal'),
      split: { protein: num('protein'), carbs: num('carbs'), fat: num('fat') },
      fiber: num('fiber'), sugar: num('sugar'), satFat: num('satFat'), sodium: num('sodium'),
    };
  }

  function updateSplitPreview() {
    const g = readGoalsForm();
    const total = g.split.protein + g.split.carbs + g.split.fat;
    const m = N.macroGrams(g.kcal || 0, g.split);
    $('#split-preview').innerHTML = total === 100
      ? `= <b>${Math.round(m.protein)} g</b> protein, <b>${Math.round(m.carbs)} g</b> carbs, <b>${Math.round(m.fat)} g</b> fat per day`
      : `<span class="error">Split totals ${total}% (needs to be 100%)</span>`;
  }

  function render() {
    document.querySelectorAll('.view').forEach((v) => { v.hidden = v.dataset.view !== ui.tab; });
    document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.tab === ui.tab));
    $('#date-label').textContent = friendlyDate(ui.date);
    if (ui.tab === 'diary') renderDiary();
    if (ui.tab === 'foods') renderFoods();
    if (ui.tab === 'goals') renderGoals();
  }

  // ---------- Entry dialog ----------
  function openEntryDialog(opts) {
    ui.editing = opts;
    const form = $('#entry-form');
    const food = opts.mode === 'new' ? opts.food : { ...opts.entry, servings: opts.entry.servings || [] };
    const servings = food.servings || [];

    $('#entry-title').textContent = opts.mode === 'new' ? food.name : `Edit: ${food.name}`;
    const g1 = N.perGram(food.per100g);
    $('#entry-pergram').textContent =
      `1 g = ${Math.round(g1.kcal * 100) / 100} kcal · ${N.fmt(g1.protein * 100, 'g')} g protein, ` +
      `${N.fmt(g1.carbs * 100, 'g')} g carbs, ${N.fmt(g1.fat * 100, 'g')} g fat per 100 g`;

    form.unit.innerHTML = [
      ...servings.map((s, i) => `<option value="serving:${i}">${esc(s.label)} (${N.fmt(s.grams, 'g')} g)</option>`),
      '<option value="g">grams</option>',
      '<option value="oz">ounces</option>',
    ].join('');
    form.meal.innerHTML = N.MEALS.map((m) => `<option>${m}</option>`).join('');

    if (opts.mode === 'new') {
      form.unit.value = servings.length ? 'serving:0' : 'g';
      form.amount.value = servings.length ? 1 : 100;
      form.meal.value = opts.meal || guessMeal();
      $('#entry-submit').textContent = 'Add';
      $('#entry-delete').hidden = true;
    } else {
      form.unit.value = opts.entry.unit;
      form.amount.value = opts.entry.amount;
      form.meal.value = opts.entry.meal;
      $('#entry-submit').textContent = 'Save';
      $('#entry-delete').hidden = false;
    }
    updateEntryPreview();
    $('#entry-dialog').showModal();
    form.amount.select();
  }

  function editingFood() {
    const e = ui.editing;
    return e.mode === 'new' ? e.food : e.entry;
  }

  function updateEntryPreview() {
    const form = $('#entry-form');
    const food = editingFood();
    const grams = N.toGrams(form.amount.value, form.unit.value, food);
    const n = N.scale(food.per100g, grams);
    $('#entry-preview').innerHTML =
      `<tr class="headline"><td>Calories <small>(${N.fmt(grams, 'g')} g)</small></td><td>${N.fmt(n.kcal, 'kcal')}</td></tr>` +
      N.NUTRIENTS.filter((x) => x.key !== 'kcal').map((x) =>
        `<tr><td>${x.label}</td><td>${N.fmt(n[x.key], x.unit)} ${x.unit}</td></tr>`
      ).join('');
  }

  function guessMeal() {
    const h = new Date().getHours();
    if (h < 11) return 'Breakfast';
    if (h < 15) return 'Lunch';
    if (h < 21) return 'Dinner';
    return 'Snacks';
  }

  function submitEntry() {
    const form = $('#entry-form');
    const food = editingFood();
    const amount = Number(form.amount.value);
    const unit = form.unit.value;
    const grams = N.toGrams(amount, unit, food);
    if (!(grams > 0)) { form.amount.focus(); return; }

    if (ui.editing.mode === 'new') {
      const entry = {
        id: uid(), foodId: food.id, name: food.name, per100g: { ...food.per100g },
        servings: food.servings || [], amount, unit, grams, meal: form.meal.value,
      };
      (state.log[ui.date] = state.log[ui.date] || []).push(entry);
      state.recent = [food.id, ...state.recent.filter((id) => id !== food.id)].slice(0, 25);
      ui.addingMeal = null;
      ui.tab = 'diary';
    } else {
      Object.assign(ui.editing.entry, { amount, unit, grams, meal: form.meal.value });
    }
    save();
    $('#entry-dialog').close();
    render();
  }

  function deleteEntry() {
    const id = ui.editing.entry.id;
    state.log[ui.date] = dayEntries().filter((e) => e.id !== id);
    if (!state.log[ui.date].length) delete state.log[ui.date];
    save();
    $('#entry-dialog').close();
    render();
  }

  // ---------- Custom foods ----------
  function openCustomDialog() {
    const form = $('#custom-form');
    form.reset();
    if (ui.query) form.name.value = ui.query;
    $('#custom-nutrients').innerHTML = N.NUTRIENTS.map((n) =>
      `<label class="field">${n.label} (${n.unit})<input type="number" name="${n.key}" min="0" step="any" ${n.key === 'kcal' ? 'required' : ''} value="${n.key === 'kcal' ? '' : 0}" /></label>`
    ).join('');
    $('#custom-dialog').showModal();
    form.name.focus();
  }

  function submitCustomFood() {
    const form = $('#custom-form');
    const servingGrams = Number(form.servingGrams.value);
    const values = {};
    for (const k of N.KEYS) values[k] = Number(form[k].value) || 0;
    const label = form.servingLabel.value.trim() || '1 serving';
    const food = {
      id: 'custom-' + uid(),
      name: form.name.value.trim(),
      category: 'Custom',
      builtIn: false,
      per100g: N.per100FromServing(values, servingGrams),
      servings: [{ label, grams: servingGrams }],
    };
    state.customFoods.unshift(food);
    save();
    $('#custom-dialog').close();
    ui.query = '';
    $('#food-search').value = '';
    render();
    if (ui.addingMeal) openEntryDialog({ mode: 'new', food, meal: ui.addingMeal });
  }

  // ---------- Data import/export ----------
  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `loom-backup-${N.dateKey(new Date())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function importData(file) {
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data !== 'object' || !data.log) throw new Error('Not a Loom backup file');
      if (!confirm('Replace all current data with this backup?')) return;
      state = normalizeState(data);
      save();
      render();
      alert('Backup imported.');
    } catch (err) {
      alert('Import failed: ' + err.message);
    }
  }

  // ---------- Events ----------
  document.addEventListener('click', (ev) => {
    const tab = ev.target.closest('[data-tab]');
    if (tab) {
      ui.tab = tab.dataset.tab;
      if (ui.tab !== 'foods') ui.addingMeal = null;
      render();
      return;
    }
    const el = ev.target.closest('[data-action]');
    if (!el) return;
    const { action, id } = el.dataset;

    switch (action) {
      case 'prev-day': ui.date = N.addDays(ui.date, -1); render(); break;
      case 'next-day': ui.date = N.addDays(ui.date, 1); render(); break;
      case 'today': ui.date = N.dateKey(new Date()); render(); break;
      case 'add-to-meal':
        ui.addingMeal = el.dataset.meal;
        ui.tab = 'foods';
        render();
        $('#food-search').focus();
        break;
      case 'cancel-adding': ui.addingMeal = null; ui.tab = 'diary'; render(); break;
      case 'category': ui.category = el.dataset.cat; renderFoods(); break;
      case 'pick-food': {
        const food = findFood(id);
        if (food) openEntryDialog({ mode: 'new', food, meal: ui.addingMeal });
        break;
      }
      case 'delete-custom': {
        ev.stopPropagation();
        const food = findFood(id);
        if (food && confirm(`Delete custom food "${food.name}"? Past diary entries are kept.`)) {
          state.customFoods = state.customFoods.filter((f) => f.id !== id);
          state.recent = state.recent.filter((r) => r !== id);
          save();
          renderFoods();
        }
        break;
      }
      case 'edit-entry': {
        const entry = dayEntries().find((e) => e.id === id);
        if (entry) openEntryDialog({ mode: 'edit', entry });
        break;
      }
      case 'delete-entry': deleteEntry(); break;
      case 'new-custom-food': openCustomDialog(); break;
      case 'close-dialog': el.closest('dialog').close(); break;
      case 'export': exportData(); break;
      case 'reset':
        if (confirm('Erase ALL diary entries, custom foods and goals? This cannot be undone.')) {
          state = defaultState();
          save();
          render();
        }
        break;
    }
  });

  $('#food-search').addEventListener('input', (e) => { ui.query = e.target.value; renderFoods(); });

  $('#entry-form').addEventListener('input', updateEntryPreview);
  $('#entry-form').addEventListener('change', updateEntryPreview);
  $('#entry-form').addEventListener('submit', (e) => { e.preventDefault(); submitEntry(); });

  $('#custom-form').addEventListener('submit', (e) => { e.preventDefault(); submitCustomFood(); });

  $('#goals-form').addEventListener('input', updateSplitPreview);
  $('#goals-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const g = readGoalsForm();
    const total = g.split.protein + g.split.carbs + g.split.fat;
    const err = $('#goals-error');
    if (total !== 100) {
      err.textContent = `Macro split must total 100% (currently ${total}%).`;
      err.hidden = false;
      return;
    }
    err.hidden = true;
    state.goals = g;
    save();
    const saved = $('#goals-saved');
    saved.hidden = false;
    setTimeout(() => { saved.hidden = true; }, 1500);
  });

  $('#activity-select').innerHTML = N.ACTIVITY_LEVELS.map((l) =>
    `<option value="${l.key}" ${l.key === 'light' ? 'selected' : ''}>${l.label}</option>`
  ).join('');

  $('#tdee-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const profile = {
      sex: f.sex.value,
      age: Number(f.age.value),
      heightCm: Number(f.heightIn.value) * 2.54,
      weightKg: Number(f.weightLb.value) * 0.45359237,
      activity: f.activity.value,
    };
    const rate = Number(f.rate.value);
    const burn = Math.round(N.tdee(profile));
    let goal = N.calorieGoalFor(profile, rate);
    const floor = profile.sex === 'female' ? 1200 : 1500;
    const floored = goal < floor;
    if (floored) goal = floor;
    const box = $('#tdee-result');
    box.hidden = false;
    box.innerHTML = `
      <p>Estimated daily burn: <b>${burn} kcal</b></p>
      <p>Suggested goal: <b>${goal} kcal/day</b>${floored ? ` <small>(raised to a ${floor} kcal minimum)</small>` : ''}</p>
      <button class="btn primary" type="button" id="use-tdee">Use ${goal} kcal as my goal</button>`;
    $('#use-tdee').onclick = () => {
      state.goals.kcal = goal;
      save();
      renderGoals();
      box.innerHTML += '<p class="saved">Goal updated ✓</p>';
    };
  });

  $('#import-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) importData(file);
    e.target.value = '';
  });

  // Keep "Today" correct if the app stays open past midnight.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

  render();
})();
