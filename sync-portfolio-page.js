// Copies index.html to portfolio/index.html so the same page also opens at
// https://werdeveloper.github.io/portfolio/
// The copy points to the shared files one folder up (../style.css etc.).
//
// Run after every change to index.html:   node sync-portfolio-page.js
const fs = require("fs");
const path = require("path");

const src = path.join(__dirname, "index.html");
const outDir = path.join(__dirname, "portfolio");
const out = path.join(outDir, "index.html");

let html = fs.readFileSync(src, "utf8");
for (const file of ["style.css", "script.js", "resume.pdf"]) {
  html = html.split(`"${file}"`).join(`"../${file}"`);
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(out, html);
console.log("Updated portfolio/index.html");
