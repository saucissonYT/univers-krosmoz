import { writeFileSync, readFileSync } from "node:fs";

const input = "data/krosmoz-dle.json";
const output = "C:/Users/sauci/Downloads/krosmoz-dle-data.csv";
const columns = [
  "slug",
  "nom",
  "sexe",
  "classe",
  "groupe",
  "apparitions",
  "region",
  "status",
  "hint",
  "hintStatus",
  "availableFrom",
  "image",
  "lien"
];

const rows = JSON.parse(readFileSync(input, "utf8"));

const formatCell = (value) => {
  const text = String(Array.isArray(value) ? value.join("|") : value ?? "");
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const csv = [
  columns.join(";"),
  ...rows.map((row) => columns.map((column) => formatCell(row[column])).join(";"))
].join("\r\n");

writeFileSync(output, `\uFEFF${csv}\r\n`, "utf8");

console.log(`${output}`);
console.log(`${rows.length} personnages exportés`);
