import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQuiz, parseExam, parseExamQuestion, parseExamGrade, needsMissingContext } from '../src/lesson-checkpoints.js';

test('a retry quiz needs five distinct questions that were not asked before', () => {
  const questions = Array.from({ length: 5 }, (_, i) => ({ question: `Hvordan virker trin ${i + 1}?`, choices: ['Første svar', 'Andet svar', 'Tredje svar', 'Fjerde svar'], correctIndex: 0, explanation: 'Det første svar er korrekt i dette trin.' }));
  assert.equal(parseQuiz(JSON.stringify({ questions }), ['Hvad er et API?']).length, 5);
  assert.throws(() => parseQuiz(JSON.stringify({ questions }), [questions[0].question]));
  assert.throws(() => parseQuiz(JSON.stringify({ questions: questions.slice(0, 4) }), []));
});

test('final exam needs five open questions and usable reference answers', () => {
  const questions = Array.from({ length: 5 }, (_, i) => ({ question: `Explain how system component ${i + 1} works in an AI deployment.`, expectedAnswer: 'It performs a defined role in the system and connects to the other components through a clear interface.' }));
  assert.equal(parseExam(JSON.stringify({ questions })).length, 5);
  assert.throws(() => parseExam(JSON.stringify({ questions: questions.slice(0, 4) })));
  assert.equal(parseExamGrade(JSON.stringify({ correct: true, feedback: 'Clear technical explanation.', modelAnswer: 'The component has a defined role and a documented interface.' })).correct, true);
});

test('exam questions cannot refer to missing code or figures', () => {
  const expectedAnswer = 'The Authorization header carries the API credential so the server can check whether this client has access.';
  const bad = { question: 'Analyze the URL in the provided requests.post call and explain its protocol version.', expectedAnswer };
  const good = { question: 'Explain what the Authorization header does when a client sends an API request.', expectedAnswer };
  assert.equal(needsMissingContext(bad.question), true);
  assert.throws(() => parseExamQuestion(JSON.stringify(bad)));
  assert.deepEqual(parseExamQuestion(JSON.stringify(good), [bad.question]), good);
});
