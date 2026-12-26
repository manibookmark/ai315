import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { H1_CERTIFIED, H1_WORD_COUNT, H1_INT_EXPECTED, makeH1WebPrompt, makeH1AgentPrompt } from '../fingerprint/h1/questions.mjs';
import { isModelLikeSequence } from '../fingerprint/h1/parse.mjs';
import { counts as dubiasCounts, meta as dubiasMeta } from '../fingerprint/dubias/catalog.mjs';
import { meta as traceMeta, score as traceScore } from '../fingerprint/modeltrace/index.mjs';
import { compare } from '../fingerprint/compare.mjs';
import { QUESTIONS as T2_QUESTIONS, testText as t2Prompt } from '../chat/engine.mjs';
import { dotQuestion } from '../subscription/dot-check.js';
import { quickPrompt, gradeQuick } from '../subscription/quick-core.js';
import { makeTasks } from '../subscription/quick-tasks.js';
import { tasks as probeTasks } from '../probe-tasks/tasks.mjs';
import { BEHAVIORAL_TASKS, buildBehavioralTask, decodeBehavioralChoice } from '../probe-tasks/behavioral-tasks.mjs';

test('H1 题库（基础 64 词 + 版本扩展共 98 词 + 311 整数）与参考轮廓可离线加载', () => {
  const html = readFileSync(new URL('../prompts/h1-check.html', import.meta.url), 'utf8');
  assert.match(html, /98 道第一反应短词/);
  assert.match(html, /311 个取值范围为 1 至 355/);
  assert.equal(H1_WORD_COUNT, 64);
  assert.equal(H1_INT_EXPECTED, 311);
  assert.ok(H1_CERTIFIED.length >= 8);
  assert.match(makeH1WebPrompt(), /98 道第一反应短词/);
  assert.match(makeH1AgentPrompt(), /64 道第一反应短词/);
  assert.equal(isModelLikeSequence([1, 2, 3, 4, 5]), false);
  const profiles = JSON.parse(readFileSync(new URL('../fingerprint/h1/profiles.json', import.meta.url), 'utf8'));
  assert.ok(profiles && typeof profiles === 'object');
});

test('F1 Dubias 推理数据、ModelTrace 离线评分与多层比对器均可离线加载', async () => {
  assert.deepEqual(dubiasCounts, [311, 323, 331]);
  assert.ok(dubiasMeta.version);
  assert.ok(statSync(new URL('../fingerprint/dubias/upstream/shared_detector.bin', import.meta.url)).size > 1_000_000);
  assert.ok(traceMeta.version);
  assert.equal(typeof compare, 'function');
  const emptyCheck = await traceScore(['1,2,3', '4,5,6', '7,8,9']);
  assert.equal(emptyCheck.candidate, null);
});

test('T2 16 题辅助题组包含 12 偏好题 + 4 客观题', () => {
  assert.equal(T2_QUESTIONS.length, 16);
  assert.equal(T2_QUESTIONS.filter(q => q.kind === 'preference').length, 12);
  assert.equal(T2_QUESTIONS.filter(q => q.kind === 'objective').length, 4);
  assert.match(t2Prompt(), /16 道单选题/);
});

test('官方订阅快测：英文糖果题与 Q1 六题确定性生成器均可离线验算', () => {
  assert.match(dotQuestion, /opaque bag contains candies/i);
  const seed = 315;
  const qs = makeTasks(seed);
  assert.equal(qs.length, 6);
  const prompt = quickPrompt(seed);
  assert.match(prompt, /Q1-315-/);
  const answers = qs.map(q => q.answer).join(',');
  const graded = gradeQuick(`Q1-${seed}-${answers}`, seed);
  assert.equal(graded.bits, '111111');
});

test('AI315 Probe 原创 API 题库（快测 3 题 / 深测 8 题 / 行为对照 6 题）离线校验通过', () => {
  const quick = probeTasks('quick', '2026-12-26');
  const deep = probeTasks('deep', '2026-12-26');
  assert.equal(quick.length, 3);
  assert.equal(deep.length, 8);
  assert.equal(quick[0].check({ text: JSON.stringify({ name: 'glass', total: 14 }) }), true);
  assert.equal(quick[1].check({ text: '??' }), true);
  assert.equal(quick[2].check({ calls: [{ name: 'set_window', args: { branch: 'release', days: 7 } }] }), true);
  assert.equal(BEHAVIORAL_TASKS.length, 6);
  const t0 = buildBehavioralTask(0);
  assert.equal(t0.id, 'tab');
  assert.equal(decodeBehavioralChoice('A', 0), 0);
});
