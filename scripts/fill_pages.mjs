// Fills in the privacy policy and the delete-account page from firebase/project.json.
// Run: node scripts/fill_pages.mjs   → the finished pages are in .tmp/pages, ready to put online.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const c = JSON.parse(readFileSync('firebase/project.json', 'utf8')), from = 'store/documents/privacy-policy', to = '.tmp/pages';
const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const v = { DATE: date, 'DEVELOPER NAME': c.developer, 'SUPPORT EMAIL': c.supportEmail, FIREBASE_API_KEY: c.apiKey, FIREBASE_PROJECT_ID: c.projectId, REGION: c.region };
mkdirSync(to, { recursive: true }); const left = new Set();
for (const f of readdirSync(from)) {
  const s = readFileSync(`${from}/${f}`, 'utf8').replace(/\[([A-Z][A-Z _]+)[^\]]*\]/g, (all, k) => { const key = Object.keys(v).find(x => k.trim() === x || (x === 'REGION' && k.includes('REGION'))); if (key && v[key]) return v[key]; left.add(all); return all; });
  writeFileSync(`${to}/${f}`, s);
}
if (left.size) { console.log('Still empty: ' + [...left].join(', ') + '\nFill them in firebase/project.json and run this again.'); process.exit(1); }
console.log('Both pages are ready in ' + to);
