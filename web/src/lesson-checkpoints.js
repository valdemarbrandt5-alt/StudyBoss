export const QUIZ_SCHEMA = {
  type: 'object', properties: { questions: { type: 'array', minItems: 5, maxItems: 5, items: {
    type: 'object', properties: { question: { type: 'string' }, choices: { type: 'array', minItems: 4, maxItems: 4, items: { type: 'string' } }, correctIndex: { type: 'integer', minimum: 0, maximum: 3 }, explanation: { type: 'string' } },
    required: ['question', 'choices', 'correctIndex', 'explanation'], additionalProperties: false
  } } }, required: ['questions'], additionalProperties: false
};

export const EXAM_SCHEMA = {
  type: 'object', properties: { questions: { type: 'array', minItems: 5, maxItems: 5, items: {
    type: 'object', properties: { question: { type: 'string' }, expectedAnswer: { type: 'string' } },
    required: ['question', 'expectedAnswer'], additionalProperties: false
  } } }, required: ['questions'], additionalProperties: false
};

export const EXAM_SINGLE_SCHEMA = {
  type: 'object', properties: { question: { type: 'string' }, expectedAnswer: { type: 'string' } },
  required: ['question', 'expectedAnswer'], additionalProperties: false
};

export const EXAM_GRADE_SCHEMA = {
  type: 'object', properties: { correct: { type: 'boolean' }, feedback: { type: 'string' }, modelAnswer: { type: 'string' } },
  required: ['correct', 'feedback', 'modelAnswer'], additionalProperties: false
};

const key = value => String(value).toLocaleLowerCase('da').replace(/[^\p{L}\p{N}]/gu, '');
const valid = (value, min, max) => typeof value === 'string' && value.trim().length >= min && value.length <= max;
export const needsMissingContext = question => /\b(?:provided|shown|above|below|attached|following|displayed|in the example|in the code snippet|in the lecture)\b/i.test(question);
const validExamQuestion = q => valid(q?.question, 15, 350) && valid(q.expectedAnswer, 40, 1000) && !needsMissingContext(q.question);

export function parseQuiz(text, previous = []) {
  let value; try { value = JSON.parse(text); } catch { throw new Error('AI’en gav ikke fem færdige spørgsmål.'); }
  const questions = value?.questions;
  if (!Array.isArray(questions) || questions.length !== 5 || !questions.every(q =>
    valid(q?.question, 8, 250) && Array.isArray(q.choices) && q.choices.length === 4
    && q.choices.every(choice => valid(choice, 2, 200)) && new Set(q.choices.map(key)).size === 4
    && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4
    && valid(q.explanation, 12, 500))) throw new Error('AI’en gav ikke fem brugbare spørgsmål.');
  const seen = new Set(previous.map(key));
  for (const q of questions) { const normalized = key(q.question); if (seen.has(normalized)) throw new Error('AI’en gentog et tidligere spørgsmål.'); seen.add(normalized); }
  return questions;
}

export function parseExam(text) {
  let value; try { value = JSON.parse(text); } catch { throw new Error('AI’en gav ikke fem færdige eksamensspørgsmål.'); }
  const questions = value?.questions;
  if (!Array.isArray(questions) || questions.length !== 5 || !questions.every(validExamQuestion)
    || new Set(questions.map(q => key(q.question))).size !== 5) throw new Error('AI’en gav ikke fem brugbare eksamensspørgsmål.');
  return questions;
}

export function parseExamQuestion(text, previous = []) {
  let value; try { value = JSON.parse(text); } catch { throw new Error('AI’en gav ikke et færdigt spørgsmål.'); }
  if (!validExamQuestion(value) || previous.some(question => key(question) === key(value.question))) throw new Error('AI’en gav ikke et selvstændigt nyt spørgsmål.');
  return value;
}

export function parseExamGrade(text) {
  let value; try { value = JSON.parse(text); } catch { throw new Error('Feedbacken blev ikke færdig.'); }
  if (typeof value?.correct !== 'boolean' || !valid(value.feedback, 8, 500) || !valid(value.modelAnswer, 20, 1000)) throw new Error('Feedbacken var ufuldstændig.');
  return value;
}
