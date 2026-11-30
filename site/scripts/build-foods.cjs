// Builds content/foods/usda-sr.json from USDA FoodData Central SR Legacy CSVs (public domain).
// Usage: node build-foods.cjs <csv dir> <output json>
const fs = require("fs");
const path = require("path");
const [dir, out] = process.argv.slice(2);

function parseCsv(file, onRow) {
  const text = fs.readFileSync(path.join(dir, file), "utf8");
  let header = null;
  let i = 0;
  const n = text.length;
  while (i < n) {
    const row = [];
    let field = "";
    let q = false;
    for (; i < n; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else q = false;
        } else field += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") { row.push(field); field = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        i++;
        break;
      } else field += ch;
    }
    row.push(field);
    if (row.length === 1 && row[0] === "") continue;
    if (!header) header = row;
    else onRow(Object.fromEntries(header.map((h, j) => [h, row[j]])));
  }
}

const SKIP_CATS = new Set(["3", "10", "24", "26", "27", "28"]);
const SKIP_WORDS = /\b(pork|bacon|ham|hams|lard|salami|pepperoni|prosciutto|wine|beer|liqueur|whiskey|vodka|rum|gin|alcoholic)\b/i;
const CAT = { 1: "dairy", 2: "spices", 4: "fats", 5: "poultry", 6: "soups", 7: "deli", 8: "cereal", 9: "fruit", 11: "vegetables", 12: "nuts", 13: "beef", 14: "drinks", 15: "fish", 16: "legumes", 17: "lamb", 18: "bakery", 19: "sweets", 20: "grains", 21: "fast-food", 22: "meals", 23: "snacks", 25: "restaurant" };

const foods = new Map();
parseCsv("food.csv", (r) => {
  if (SKIP_CATS.has(r.food_category_id) || SKIP_WORDS.test(r.description)) return;
  foods.set(r.fdc_id, { id: `u${r.fdc_id}`, n: r.description, c: CAT[r.food_category_id] ?? "other", k: 0, p: 0, cb: 0, f: 0, fi: 0, u: [] });
});
const KEY = { 1008: "k", 1003: "p", 1005: "cb", 1004: "f", 1079: "fi" };
parseCsv("food_nutrient.csv", (r) => {
  const f = foods.get(r.fdc_id);
  const k = KEY[r.nutrient_id];
  if (f && k) f[k] = Math.round(Number(r.amount) * 10) / 10;
});
const units = {};
parseCsv("measure_unit.csv", (r) => (units[r.id] = r.name));
parseCsv("food_portion.csv", (r) => {
  const f = foods.get(r.fdc_id);
  if (!f || f.u.length >= 4) return;
  const unit = r.measure_unit_id === "9999" ? "" : units[r.measure_unit_id] ?? "";
  const label = [r.amount && Number(r.amount) !== 0 ? Number(r.amount) : "", unit, r.modifier].filter(Boolean).join(" ").replace(/\s+/g, " ").trim().slice(0, 60);
  const g = Math.round(Number(r.gram_weight) * 10) / 10;
  if (label && g > 0) f.u.push([label, g]);
});

const list = [...foods.values()].filter((f) => f.k > 0 || f.p > 0 || f.c === "drinks").sort((a, b) => a.n.localeCompare(b.n));
for (const f of list) if (!f.u.length) delete f.u;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(list));
console.log(list.length, "foods,", Math.round(fs.statSync(out).size / 1024), "KB");
