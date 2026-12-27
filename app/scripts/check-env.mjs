#!/usr/bin/env node
// Pre-flight check: fails fast when a required AI key is missing.
//
//   npm run check:env
//
// Reads app/.env.local (git-ignored) for local development, so the same keys the
// Next.js server uses are the ones checked. Only variable NAMES are printed — never
// a value.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const envFile = path.join(process.cwd(), '.env.local');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim();
  }
}

const required = {
  OPENROUTER_API_KEY: 'text AI (classification + formal letters)',
  GROQ_API_KEY_1: 'image analysis (primary provider)',
};

const optional = {
  GROQ_API_KEY_2: 'Groq fallback key 2',
  GROQ_API_KEY_3: 'Groq fallback key 3',
  GOOGLE_API_KEY: 'Gemini fallback for image analysis',
};

let missing = 0;

console.log(`Checking ${envFile} + process.env\n`);

for (const [key, purpose] of Object.entries(required)) {
  if (process.env[key]) {
    console.log(`  ok       ${key.padEnd(20)} ${purpose}`);
  } else {
    missing += 1;
    console.log(`  MISSING  ${key.padEnd(20)} ${purpose}`);
  }
}

for (const [key, purpose] of Object.entries(optional)) {
  console.log(`  ${process.env[key] ? 'ok      ' : 'unset   '}  ${key.padEnd(20)} ${purpose} (optional)`);
}

console.log('');
if (missing > 0) {
  console.error(`${missing} required variable(s) missing — copy app/.env.local.example to app/.env.local and fill them in.`);
  process.exit(1);
}
console.log('All required environment variables are present.');
