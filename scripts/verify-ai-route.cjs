/**
 * Ensures production build contains AI question routes (catches wrong dist/ layout).
 */
const fs = require('fs');
const path = require('path');

const main = path.join(__dirname, '..', 'dist', 'main.js');
const controller = path.join(__dirname, '..', 'dist', 'modules', 'questions', 'questions.controller.js');

function fail(msg) {
  console.error(`[verify-ai-route] ${msg}`);
  process.exit(1);
}

if (!fs.existsSync(main)) {
  fail(`Missing ${main}. Run "npm run build" from the backend folder (tsconfig must emit dist/main.js).`);
}

if (!fs.existsSync(controller)) {
  fail(`Missing ${controller}. Build output is incomplete.`);
}

const src = fs.readFileSync(controller, 'utf8');
if (!src.includes('ai/generate') || !src.includes('ai/next')) {
  fail('questions.controller.js does not include AI routes. Pull latest backend and rebuild.');
}

console.log('[verify-ai-route] OK — dist/main.js and POST questions/ai/* handlers present.');
