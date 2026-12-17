/*
 * Built-in food database.
 *
 * All nutrient values are PER 100 GRAMS of the food as listed (e.g. "cooked"),
 * approximated from USDA FoodData Central. Per-gram values are simply value / 100,
 * e.g. chicken breast: 165 kcal / 100 g  ->  1 g = 1.65 kcal.
 *
 * Fields: kcal, protein, carbs, fat, fiber, sugar, satFat (grams), sodium (mg).
 * `servings` lists common portions in grams so users can log "1 medium" etc.
 */
(function (root) {
  // Compact row: [id, name, category, kcal, protein, carbs, fat, fiber, sugar, satFat, sodium, servings]
  const ROWS = [
    // Protein
    ['chicken-breast-cooked', 'Chicken breast, cooked', 'Protein', 165, 31, 0, 3.6, 0, 0, 1.0, 74, [['1 breast', 172], ['1 oz', 28.35]]],
    ['chicken-breast-raw', 'Chicken breast, raw', 'Protein', 120, 22.5, 0, 2.6, 0, 0, 0.6, 45, [['1 oz', 28.35]]],
    ['chicken-thigh-cooked', 'Chicken thigh, skinless, cooked', 'Protein', 179, 24.8, 0, 8.2, 0, 0, 2.3, 106, [['1 thigh', 52]]],
    ['ground-beef-85', 'Ground beef 85/15, cooked', 'Protein', 250, 26, 0, 15, 0, 0, 5.9, 72, [['4 oz patty (cooked)', 85]]],
    ['ground-beef-93', 'Ground beef 93/7, cooked', 'Protein', 182, 25.5, 0, 8.2, 0, 0, 3.4, 76, [['4 oz patty (cooked)', 85]]],
    ['ground-turkey-93', 'Ground turkey 93/7, cooked', 'Protein', 176, 24, 0, 8.3, 0, 0, 2.3, 88, [['4 oz (cooked)', 85]]],
    ['sirloin-cooked', 'Sirloin steak, cooked', 'Protein', 206, 29, 0, 9, 0, 0, 3.5, 60, [['1 oz', 28.35]]],
    ['pork-chop-cooked', 'Pork chop, cooked', 'Protein', 231, 26, 0, 13, 0, 0, 4.7, 62, [['1 chop', 145]]],
    ['bacon-cooked', 'Bacon, cooked', 'Protein', 541, 37, 1.4, 42, 0, 0, 14, 1717, [['1 slice', 8]]],
    ['salmon-cooked', 'Salmon (Atlantic), cooked', 'Protein', 206, 22, 0, 12, 0, 0, 2.5, 61, [['1 fillet', 154]]],
    ['tuna-canned-water', 'Tuna, canned in water', 'Protein', 116, 25.5, 0, 0.8, 0, 0, 0.2, 247, [['1 can (drained)', 142]]],
    ['shrimp-cooked', 'Shrimp, cooked', 'Protein', 99, 24, 0.2, 0.3, 0, 0, 0.1, 111, [['1 large shrimp', 6]]],
    ['tilapia-cooked', 'Tilapia, cooked', 'Protein', 128, 26, 0, 2.7, 0, 0, 0.9, 56, [['1 fillet', 87]]],
    ['egg-whole', 'Egg, whole', 'Protein', 143, 12.6, 0.7, 9.5, 0, 0.4, 3.1, 142, [['1 large', 50]]],
    ['egg-white', 'Egg white', 'Protein', 52, 10.9, 0.7, 0.2, 0, 0.7, 0, 166, [['1 large', 33]]],
    ['tofu-firm', 'Tofu, firm', 'Protein', 144, 17.3, 2.8, 8.7, 2.3, 0.6, 1.3, 14, [['1/2 cup', 126]]],
    ['whey-protein', 'Whey protein powder (generic)', 'Protein', 400, 80, 8, 6, 0, 4, 3, 200, [['1 scoop', 30]]],

    // Dairy
    ['milk-whole', 'Milk, whole', 'Dairy', 61, 3.2, 4.8, 3.3, 0, 4.8, 1.9, 43, [['1 cup', 244]]],
    ['milk-skim', 'Milk, skim', 'Dairy', 34, 3.4, 5, 0.1, 0, 5, 0.1, 42, [['1 cup', 245]]],
    ['almond-milk', 'Almond milk, unsweetened', 'Dairy', 15, 0.6, 0.6, 1.2, 0.2, 0, 0.1, 72, [['1 cup', 240]]],
    ['greek-yogurt-nonfat', 'Greek yogurt, plain nonfat', 'Dairy', 59, 10.3, 3.6, 0.4, 0, 3.2, 0.1, 36, [['1 container', 170]]],
    ['cheddar', 'Cheddar cheese', 'Dairy', 403, 24.9, 1.3, 33.1, 0, 0.5, 18.9, 621, [['1 slice', 28], ['1 oz', 28.35]]],
    ['mozzarella-part-skim', 'Mozzarella, part-skim', 'Dairy', 254, 24.3, 2.8, 15.9, 0, 1.1, 10, 619, [['1 oz', 28.35]]],
    ['cottage-cheese-2', 'Cottage cheese, 2%', 'Dairy', 84, 11, 4.3, 2.3, 0, 4, 1.3, 308, [['1/2 cup', 113]]],
    ['butter', 'Butter, salted', 'Dairy', 717, 0.9, 0.1, 81, 0, 0.1, 51, 643, [['1 tbsp', 14.2], ['1 pat', 5]]],

    // Grains & starches
    ['rice-white-cooked', 'White rice, cooked', 'Grains', 130, 2.7, 28, 0.3, 0.4, 0.1, 0.1, 1, [['1 cup', 158]]],
    ['rice-brown-cooked', 'Brown rice, cooked', 'Grains', 112, 2.3, 23.5, 0.8, 1.8, 0.2, 0.2, 5, [['1 cup', 195]]],
    ['pasta-cooked', 'Pasta, cooked', 'Grains', 158, 5.8, 30.9, 0.9, 1.8, 0.6, 0.2, 1, [['1 cup', 140]]],
    ['oats-dry', 'Rolled oats, dry', 'Grains', 379, 13.2, 67.7, 6.5, 10.1, 1, 1.1, 6, [['1/2 cup', 40]]],
    ['quinoa-cooked', 'Quinoa, cooked', 'Grains', 120, 4.4, 21.3, 1.9, 2.8, 0.9, 0.2, 7, [['1 cup', 185]]],
    ['bread-white', 'White bread', 'Grains', 266, 9, 49, 3.3, 2.7, 5.7, 0.7, 490, [['1 slice', 28]]],
    ['bread-whole-wheat', 'Whole wheat bread', 'Grains', 252, 12.4, 42.7, 3.5, 6, 4.4, 0.7, 450, [['1 slice', 32]]],
    ['tortilla-flour', 'Flour tortilla', 'Grains', 312, 8.3, 51.6, 8, 3.5, 3.6, 2.9, 736, [['1 medium (8")', 45]]],
    ['bagel-plain', 'Bagel, plain', 'Grains', 257, 10, 50, 1.6, 2.2, 5, 0.5, 450, [['1 bagel', 105]]],
    ['potato-baked', 'Potato, baked with skin', 'Grains', 93, 2.5, 21, 0.1, 2.2, 1.2, 0, 10, [['1 medium', 173]]],
    ['sweet-potato-baked', 'Sweet potato, baked', 'Grains', 90, 2, 20.7, 0.2, 3.3, 6.5, 0.1, 36, [['1 medium', 114]]],

    // Fruit
    ['apple', 'Apple', 'Fruit', 52, 0.3, 13.8, 0.2, 2.4, 10.4, 0, 1, [['1 medium', 182]]],
    ['banana', 'Banana', 'Fruit', 89, 1.1, 22.8, 0.3, 2.6, 12.2, 0.1, 1, [['1 medium', 118]]],
    ['orange', 'Orange', 'Fruit', 47, 0.9, 11.8, 0.1, 2.4, 9.4, 0, 0, [['1 medium', 131]]],
    ['strawberries', 'Strawberries', 'Fruit', 32, 0.7, 7.7, 0.3, 2, 4.9, 0, 1, [['1 cup', 152]]],
    ['blueberries', 'Blueberries', 'Fruit', 57, 0.7, 14.5, 0.3, 2.4, 10, 0, 1, [['1 cup', 148]]],
    ['grapes', 'Grapes', 'Fruit', 69, 0.7, 18.1, 0.2, 0.9, 15.5, 0.1, 2, [['1 cup', 151]]],
    ['avocado', 'Avocado', 'Fruit', 160, 2, 8.5, 14.7, 6.7, 0.7, 2.1, 7, [['1 avocado', 150], ['1/2 avocado', 75]]],
    ['watermelon', 'Watermelon', 'Fruit', 30, 0.6, 7.6, 0.2, 0.4, 6.2, 0, 1, [['1 cup diced', 152]]],
    ['pineapple', 'Pineapple', 'Fruit', 50, 0.5, 13.1, 0.1, 1.4, 9.9, 0, 1, [['1 cup chunks', 165]]],
    ['mango', 'Mango', 'Fruit', 60, 0.8, 15, 0.4, 1.6, 13.7, 0.1, 1, [['1 cup sliced', 165]]],

    // Vegetables
    ['broccoli', 'Broccoli, raw', 'Vegetables', 34, 2.8, 6.6, 0.4, 2.6, 1.7, 0, 33, [['1 cup chopped', 91]]],
    ['spinach', 'Spinach, raw', 'Vegetables', 23, 2.9, 3.6, 0.4, 2.2, 0.4, 0.1, 79, [['1 cup', 30]]],
    ['carrot', 'Carrot, raw', 'Vegetables', 41, 0.9, 9.6, 0.2, 2.8, 4.7, 0, 69, [['1 medium', 61]]],
    ['tomato', 'Tomato', 'Vegetables', 18, 0.9, 3.9, 0.2, 1.2, 2.6, 0, 5, [['1 medium', 123]]],
    ['cucumber', 'Cucumber', 'Vegetables', 15, 0.7, 3.6, 0.1, 0.5, 1.7, 0, 2, [['1 cup sliced', 104]]],
    ['romaine', 'Romaine lettuce', 'Vegetables', 17, 1.2, 3.3, 0.3, 2.1, 1.2, 0, 8, [['1 cup shredded', 47]]],
    ['bell-pepper-red', 'Bell pepper, red', 'Vegetables', 31, 1, 6, 0.3, 2.1, 4.2, 0, 4, [['1 medium', 119]]],
    ['onion', 'Onion', 'Vegetables', 40, 1.1, 9.3, 0.1, 1.7, 4.2, 0, 4, [['1 medium', 110]]],
    ['green-beans', 'Green beans', 'Vegetables', 31, 1.8, 7, 0.2, 2.7, 3.3, 0, 6, [['1 cup', 100]]],
    ['corn-cooked', 'Sweet corn, cooked', 'Vegetables', 96, 3.4, 21, 1.5, 2.4, 4.5, 0.2, 1, [['1 ear', 103]]],
    ['mushrooms', 'Mushrooms, white', 'Vegetables', 22, 3.1, 3.3, 0.3, 1, 2, 0, 5, [['1 cup sliced', 70]]],

    // Legumes, nuts & seeds
    ['black-beans', 'Black beans, cooked', 'Legumes & Nuts', 132, 8.9, 23.7, 0.5, 8.7, 0.3, 0.1, 1, [['1/2 cup', 86]]],
    ['chickpeas', 'Chickpeas, cooked', 'Legumes & Nuts', 164, 8.9, 27.4, 2.6, 7.6, 4.8, 0.3, 7, [['1/2 cup', 82]]],
    ['lentils', 'Lentils, cooked', 'Legumes & Nuts', 116, 9, 20.1, 0.4, 7.9, 1.8, 0.1, 2, [['1/2 cup', 99]]],
    ['hummus', 'Hummus', 'Legumes & Nuts', 166, 7.9, 14.3, 9.6, 6, 0.3, 1.4, 379, [['2 tbsp', 30]]],
    ['peanut-butter', 'Peanut butter', 'Legumes & Nuts', 588, 25, 20, 50, 6, 9.2, 10.3, 459, [['2 tbsp', 32], ['1 tbsp', 16]]],
    ['almonds', 'Almonds', 'Legumes & Nuts', 579, 21.2, 21.6, 49.9, 12.5, 4.4, 3.8, 1, [['1 oz (~23 nuts)', 28.35]]],
    ['walnuts', 'Walnuts', 'Legumes & Nuts', 654, 15.2, 13.7, 65.2, 6.7, 2.6, 6.1, 2, [['1 oz', 28.35]]],
    ['cashews', 'Cashews', 'Legumes & Nuts', 553, 18.2, 30.2, 43.9, 3.3, 5.9, 7.8, 12, [['1 oz', 28.35]]],

    // Fats, sweeteners & condiments
    ['olive-oil', 'Olive oil', 'Fats & Condiments', 884, 0, 0, 100, 0, 0, 13.8, 2, [['1 tbsp', 13.5], ['1 tsp', 4.5]]],
    ['honey', 'Honey', 'Fats & Condiments', 304, 0.3, 82.4, 0, 0.2, 82.1, 0, 4, [['1 tbsp', 21]]],
    ['sugar', 'Sugar, white', 'Fats & Condiments', 387, 0, 100, 0, 0, 99.8, 0, 1, [['1 tsp', 4], ['1 tbsp', 12.5]]],
    ['ketchup', 'Ketchup', 'Fats & Condiments', 101, 1, 27.4, 0.1, 0.3, 22.8, 0, 907, [['1 tbsp', 17]]],
    ['mayonnaise', 'Mayonnaise', 'Fats & Condiments', 680, 1, 0.6, 75, 0, 0.6, 11.7, 635, [['1 tbsp', 13.8]]],

    // Snacks & meals
    ['dark-chocolate', 'Dark chocolate, 70-85%', 'Snacks', 598, 7.8, 45.9, 42.6, 10.9, 24, 24.5, 20, [['1 square', 10]]],
    ['potato-chips', 'Potato chips', 'Snacks', 536, 7, 53, 35, 3.1, 0.3, 3.8, 525, [['1 oz bag', 28.35]]],
    ['popcorn-air', 'Popcorn, air-popped', 'Snacks', 387, 12.9, 77.8, 4.5, 14.5, 0.9, 0.6, 8, [['1 cup', 8]]],
    ['pizza-cheese', 'Pizza, cheese', 'Snacks', 266, 11.4, 33, 10, 2.3, 3.6, 4.5, 598, [['1 slice', 107]]],

    // Beverages (1 ml ~ 1 g)
    ['orange-juice', 'Orange juice', 'Beverages', 45, 0.7, 10.4, 0.2, 0.2, 8.4, 0, 1, [['1 cup', 248]]],
    ['cola', 'Cola soda', 'Beverages', 42, 0, 10.6, 0, 0, 10.6, 0, 4, [['1 can (12 fl oz)', 355]]],
    ['coffee-black', 'Coffee, brewed black', 'Beverages', 1, 0.1, 0, 0, 0, 0, 0, 2, [['1 cup', 237]]],
    ['beer-regular', 'Beer, regular', 'Beverages', 43, 0.5, 3.6, 0, 0, 0, 0, 4, [['1 can (12 fl oz)', 356]]],
  ];

  const FOODS = ROWS.map(([id, name, category, kcal, protein, carbs, fat, fiber, sugar, satFat, sodium, servings]) => ({
    id,
    name,
    category,
    builtIn: true,
    per100g: { kcal, protein, carbs, fat, fiber, sugar, satFat, sodium },
    servings: servings.map(([label, grams]) => ({ label, grams })),
  }));

  const CATEGORIES = [...new Set(FOODS.map((f) => f.category))];

  const api = { FOODS, CATEGORIES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LoomFoods = api;
})(typeof window !== 'undefined' ? window : globalThis);
