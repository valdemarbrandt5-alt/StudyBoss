import test from 'node:test';
import assert from 'node:assert/strict';
import { newCourse, normalizeWorkspace } from '../src/storage.js';
import { parsePreparedTraining, takePreparedQuestion } from '../src/prepared-training.js';

test('batch questions are saved for later without marking study progress', () => {
  const course = newCourse('AI Systemer', 'systems');
  const raw = { questions: [1, 2, 3].map(n => ({ question: `Hvad gør en API-server i trin ${n}?`, answer: `Den modtager en request og sender et svar i trin ${n}.` })) };
  course.preparedQuestions['concept-api-servers'] = parsePreparedTraining(JSON.stringify(raw), course, 'concept-api-servers', 'easy');
  const restored = normalizeWorkspace(JSON.parse(JSON.stringify({version:1,activeId:course.id,courses:[course]}))).courses[0];
  assert.equal(restored.attempts.length, 0);
  assert.equal(restored.preparedQuestions['concept-api-servers'].length, 3);
  assert.equal(takePreparedQuestion(restored, 'concept-api-servers', 'easy').question, raw.questions[0].question);
  assert.equal(restored.preparedQuestions['concept-api-servers'].length, 2);
  assert.equal(restored.attempts.length, 0);
});

test('batch parsing rejects missing answers and duplicate questions', () => {
  const course = newCourse('AI Systemer', 'systems');
  assert.throws(() => parsePreparedTraining(JSON.stringify({questions:[{question:'Hvad gør serveren?'}]}),course,'concept-api-servers','easy'));
  const repeated = {questions:[{question:'Hvad gør serveren med en request?',answer:'Den behandler den.'},{question:'Hvad gør serveren med en request?',answer:'Den behandler den.'}]};
  assert.equal(parsePreparedTraining(JSON.stringify(repeated),course,'concept-api-servers','easy').length,1);
});
test('prepared multiple choice retains four options and an answer key', () => {
  const course = newCourse('AI Systemer', 'systems');
  const raw = {questions:[{question:'Hvad gør en HTTP request?',answer:'Den beder serveren om at udføre en handling.',choices:['Den beder serveren om en handling','Den slukker netværket','Den er altid et billede','Den er et operativsystem'],correctIndex:0,steps:['Klienten starter requesten.','Serveren sender et response.']}]};
  const [item] = parsePreparedTraining(JSON.stringify(raw),course,'concept-api-http','medium');
  course.preparedQuestions['concept-api-http::medium']=[item];
  assert.equal(takePreparedQuestion(course,'concept-api-http','medium').choices.length,4);
  assert.equal(item.correctIndex,0);
  assert.equal(course.attempts.length,0);
});
