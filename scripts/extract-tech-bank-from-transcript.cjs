const fs = require('fs');

const src =
  '/Users/phalgunakumarrachoor/.cursor/projects/Users-phalgunakumarrachoor-Desktop-Stepup-backend/agent-transcripts/1ddb160a-0432-4da9-badc-5b188956717b.txt';
const out = '/Users/phalgunakumarrachoor/Desktop/Stepup/backend/sql-nosql-question-bank.json';

const transcript = fs.readFileSync(src, 'utf8');
const marker = '"name": "FAANG_Level_Database_Interview_Question_Bank"';
const markerIndex = transcript.indexOf(marker);
if (markerIndex < 0) {
  throw new Error('Marker not found in transcript');
}

let start = transcript.lastIndexOf('{', markerIndex);
start = transcript.lastIndexOf('{', start - 1);
if (start < 0) {
  throw new Error('Start brace not found');
}

let depth = 0;
let inString = false;
let isEscaped = false;
let end = -1;

for (let i = start; i < transcript.length; i += 1) {
  const ch = transcript[i];
  if (inString) {
    if (isEscaped) {
      isEscaped = false;
    } else if (ch === '\\') {
      isEscaped = true;
    } else if (ch === '"') {
      inString = false;
    }
    continue;
  }

  if (ch === '"') {
    inString = true;
  } else if (ch === '{') {
    depth += 1;
  } else if (ch === '}') {
    depth -= 1;
    if (depth === 0) {
      end = i;
      break;
    }
  }
}

if (end < 0) {
  throw new Error('End brace not found');
}

const json = transcript.slice(start, end + 1);
JSON.parse(json);
fs.writeFileSync(out, json);
console.log(`Wrote ${out} (${json.length} bytes)`);

