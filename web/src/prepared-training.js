import { parseNewQuestion, questionKey } from './learning.js';
import { finishAIQuestion, levelKey } from './difficulty.js';

export const TRAINING_BATCH_SCHEMA = {
  type: 'object',
  properties: { questions: { type: 'array', items: { type: 'object', properties: {
    question: { type: 'string' }, answer: { type: 'string' },
    choices: { type: 'array', items: { type: 'string' } }, correctIndex: { type: 'integer' },
    steps: { type: 'array', items: { type: 'string' } }
  }, required: ['question', 'answer'], additionalProperties: false } } },
  required: ['questions'], additionalProperties: false
};

export function parsePreparedTraining(text, course, skillId, level) {
  let value;
  try { value = JSON.parse(text); } catch { throw new Error('AI’en gav ikke færdige træningsopgaver.'); }
  if (!Array.isArray(value.questions) || value.questions.length < 1 || value.questions.length > 4) throw new Error('AI’en gav et forkert antal træningsopgaver.');
  const seen = new Set((course.questionHistory?.[skillId] || []).map(item => questionKey(skillId, item.question)));
  const existing = course.preparedQuestions?.[levelKey(skillId,level)] || [];
  for (const item of existing) seen.add(questionKey(skillId, item.question));
  const results = [];
  for (const raw of value.questions) {
    const parsed = parseNewQuestion(JSON.stringify(raw), course, skillId);
    const item = finishAIQuestion(parsed, raw, level, []);
    const key = questionKey(skillId, item.question);
    if (seen.has(key)) continue;
    seen.add(key); results.push(item);
  }
  if (!results.length) throw new Error('AI’en gentog kun opgaver, du allerede har.');
  return results;
}

export function takePreparedQuestion(course, skillId, level) {
  const key = levelKey(skillId,level);
  const queue = course.preparedQuestions?.[key];
  if (!queue?.length) return null;
  return queue.shift();
}
