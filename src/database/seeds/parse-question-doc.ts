import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { DesignQuestionSeed, DsaQuestionSeed } from './types';
import { parseCsv } from './csv.util';

const SOURCE_FILE = resolve(process.cwd(), 'StepUp_Complete_Question_Database.txt');
const DSA_ENRICHED_CSV_DEFAULT = resolve(process.cwd(), 'DSA_Question_Bank_Enriched.csv');

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function extractSection(content: string, startMarker: string, endMarker: string): string {
  const start = content.indexOf(startMarker);
  const end = content.indexOf(endMarker, start + startMarker.length);
  if (start === -1 || end === -1 || end <= start) {
    return '';
  }
  return content.slice(start, end);
}

function parseDesignEntries(section: string, category: DesignQuestionSeed['category']): DesignQuestionSeed[] {
  const entries: DesignQuestionSeed[] = [];
  const regex =
    /\n\d+\.\s(.+)\nDifficulty:\s(Easy|Medium|Hard)\s+\|\s+ID:\s([a-z0-9-]+)\n([\s\S]*?)(?=\n\d+\.\s|\n[A-Za-z].+\(\d+ questions\)|\nDSA:|\nData Schemas|$)/g;

  const seen = new Set<string>();
  let match: RegExpExecArray | null = regex.exec(section);
  while (match) {
    const [, title, difficulty, externalId, descriptionRaw] = match;
    const description = descriptionRaw.trim().replace(/\s+/g, ' ');
    const normalizedBaseId = `${category.toLowerCase()}-${externalId}`;
    const id = seen.has(normalizedBaseId)
      ? `${normalizedBaseId}-${slugify(title).slice(0, 16)}`
      : normalizedBaseId;

    seen.add(id);
    entries.push({
      id,
      title: title.trim(),
      category,
      difficulty: difficulty as DesignQuestionSeed['difficulty'],
      description,
    });
    match = regex.exec(section);
  }

  return entries;
}

function splitList(raw: string): string[] {
  return raw
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

function splitSemicolonList(raw: string): string[] {
  return raw
    .split(';')
    .map((x) => x.trim())
    .filter(Boolean);
}

export function parseEnrichedDsaCsv(csvText: string): DsaQuestionSeed[] {
  const rows = parseCsv(csvText);
  if (rows.length === 0) return [];
  const header = rows[0]!.map((h) => h.trim());
  const idx = (name: string): number => header.findIndex((h) => h === name);

  const iSno = idx('S.No');
  const iPatterns = idx('Patterns');
  const iDifficulty = idx('Difficulty');
  const iTitle = idx('Title');
  const iDesc = idx('Problem Description');
  const iInput = idx('Input');
  const iOutput = idx('Output');
  const iConstraints = idx('Constraints');
  const iTags = idx('Tags');
  const iHints = idx('Hints');
  const iEx1 = idx('Sample Example 1');
  const iEx2 = idx('Sample Example 2');
  const iTcIn = idx('Test Case Inputs');
  const iTcOut = idx('Test Case Outputs');
  const iNotes = idx('Important Notes');
  const iTime = idx('Time Complexity');
  const iSpace = idx('Space Complexity');
  const iMemory = idx('Memory Complexity');

  const required = [iSno, iPatterns, iDifficulty, iTitle].every((v) => v >= 0);
  if (!required) return [];

  const entries: DsaQuestionSeed[] = [];
  for (const row of rows.slice(1)) {
    const sno = row[iSno]?.trim() ?? '';
    if (!/^\d+$/.test(sno)) continue;
    const title = (row[iTitle] ?? '').trim();
    const difficulty = (row[iDifficulty] ?? '').trim() as DsaQuestionSeed['difficulty'];
    if (!['Easy', 'Medium', 'Hard'].includes(difficulty)) continue;

    entries.push({
      externalId: `dsa-${sno}`,
      title,
      difficulty,
      patterns: splitList(row[iPatterns] ?? ''),
      tags: splitList(row[iTags] ?? ''),
      problemDescription: (row[iDesc] ?? '').trim(),
      inputDescription: (row[iInput] ?? '').trim(),
      outputDescription: (row[iOutput] ?? '').trim(),
      constraints: (row[iConstraints] ?? '').trim(),
      hints: (row[iHints] ?? '').trim(),
      sampleExamples: [row[iEx1] ?? '', row[iEx2] ?? ''].map((x) => x.trim()).filter(Boolean),
      testCaseInputs: splitSemicolonList(row[iTcIn] ?? ''),
      testCaseOutputs: splitSemicolonList(row[iTcOut] ?? ''),
      importantNotes: (row[iNotes] ?? '').trim(),
      timeComplexity: (row[iTime] ?? '').trim() || null,
      spaceComplexity: (row[iSpace] ?? '').trim() || null,
      memoryComplexity: (row[iMemory] ?? '').trim() || null,
    });
  }
  return entries;
}

export function parseQuestionDoc(): {
  designQuestions: DesignQuestionSeed[];
  dsaQuestions: DsaQuestionSeed[];
} {
  const content = readFileSync(SOURCE_FILE, 'utf-8');
  const hld = extractSection(content, 'High-Level Design (HLD)', 'Low-Level Design (LLD)');
  const lld = extractSection(content, 'Low-Level Design (LLD)', 'Database Design');
  const db = extractSection(content, 'Database Design', 'Technical Depth');
  const td = extractSection(content, 'Technical Depth', 'STAR Stories');
  const star = extractSection(content, 'STAR Stories', 'DSA: Two Pointers');
  const designQuestions: DesignQuestionSeed[] = [
    ...parseDesignEntries(hld, 'HLD'),
    ...parseDesignEntries(lld, 'LLD'),
    ...parseDesignEntries(db, 'DB'),
    ...parseDesignEntries(td, 'TD'),
    ...parseDesignEntries(star, 'STAR'),
  ];

  let dsaQuestions: DsaQuestionSeed[] = [];
  try {
    const hasExplicitPath = Boolean(process.env.DSA_ENRICHED_CSV_PATH);
    const csvPath = hasExplicitPath
      ? resolve(process.cwd(), process.env.DSA_ENRICHED_CSV_PATH!)
      : DSA_ENRICHED_CSV_DEFAULT;

    if (!existsSync(csvPath)) {
      if (hasExplicitPath) {
        throw new Error(`DSA_ENRICHED_CSV_PATH not found: ${csvPath}`);
      }
      // Keep design seeding working, but make it obvious why DSA import is empty.
      console.warn(
        `[db:seed] Enriched DSA CSV not found at ${csvPath}. Copy your file into backend/ or set DSA_ENRICHED_CSV_PATH.`,
      );
      return { designQuestions, dsaQuestions: [] };
    }

    const csv = readFileSync(csvPath, 'utf-8');
    dsaQuestions = parseEnrichedDsaCsv(csv);
  } catch (error) {
    console.error('[db:seed] Failed to load enriched DSA CSV.', error);
    throw error;
  }
  return { designQuestions, dsaQuestions };
}
