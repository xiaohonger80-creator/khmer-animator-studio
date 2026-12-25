import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inferEmotionFromText, stripEmotionTagsAndExtractProsody } from '../lib/builtin-tts.js';
import { normalizeKhmerForTts } from '../lib/khmer-tts-normalizer.js';
import { computeGeminiCacheKey } from '../lib/gemini-tts.js';

test('inferEmotionFromText detects Khmer context & punctuation emotions', () => {
  assert.equal(inferEmotionFromText('ជួយផង មានខ្មោច!'), 'scared');
  assert.equal(inferEmotionFromText('អូហូ ស្អាតណាស់!'), 'surprised');
  assert.equal(inferEmotionFromText('តើអ្នកទៅណា?'), 'curious');
  assert.equal(inferEmotionFromText('ឈប់ភ្លាម!'), 'angry');
  assert.equal(inferEmotionFromText('ខ្ញុំហត់ណាស់...'), 'dizzy');
  assert.equal(inferEmotionFromText('សួស្តី។'), '');
});

test('stripEmotionTagsAndExtractProsody applies native Edge prosody & manual offsets', () => {
  const scared = stripEmotionTagsAndExtractProsody('ជួយផង មានខ្មោច!', '', 'Aoede', null, false);
  assert.equal(scared.voice, 'km-KH-SreymomNeural');
  assert.equal(scared.emotion, 'scared');
  assert.match(scared.pitchStr, /^\+\d+Hz$/);
  assert.match(scared.rateStr, /^\+\d+%$/);

  const narrator = stripEmotionTagsAndExtractProsody('តើអ្នកដឹងទេ?', '', 'Charon', null, true);
  assert.equal(narrator.voice, 'km-KH-PisethNeural');
  assert.equal(narrator.pitchStr, '+5Hz');

  const tuned = stripEmotionTagsAndExtractProsody('សួស្តី។', '', 'Charon', null, false, { rateOffset: 10, pitchOffset: -5 });
  assert.equal(tuned.rateStr, '+10%');
  assert.equal(tuned.pitchStr, '-5Hz');
});

test('normalizeKhmerForTts expands Lek Too, abbreviations, and currency cleanly', () => {
  const out = normalizeKhmerForTts('តម្លៃ $50 និង ។ល។');
  assert.ok(out.includes('ដុល្លារ'));
  assert.ok(out.includes('ផ្សេង'));

  const rep = normalizeKhmerForTts('លឿនៗ');
  assert.ok(!rep.includes('ៗ'));
});

test('computeGeminiCacheKey is deterministic and isolates rate/pitch offsets', () => {
  const k1 = computeGeminiCacheKey({ text: 'សួស្តី', voice: 'Aoede', provider: 'unlimited' });
  const k2 = computeGeminiCacheKey({ text: 'សួស្តី', voice: 'Aoede', provider: 'unlimited' });
  const k3 = computeGeminiCacheKey({ text: 'សួស្តី', voice: 'Aoede', provider: 'unlimited', rateOffset: 8 });
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
});

test('package.json is valid and includes test & desktop scripts', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(typeof pkg.scripts.start, 'string');
  assert.equal(typeof pkg.scripts.desktop, 'string');
  assert.equal(typeof pkg.scripts.test, 'string');
});
