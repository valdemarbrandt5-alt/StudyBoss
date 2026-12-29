import test from 'node:test';
import assert from 'node:assert/strict';
import { CONCEPT_QUESTIONS } from '../src/concepts.js';
import { lessonFor, lessonProgress, checkpointQuestions, resetCheckpoint, answerLesson, lessonStage, advanceLessonStage } from '../src/lessons.js';
import { parseGeneratedLesson } from '../src/generated-lesson.js';

test('every supported topic teaches exactly five valid questions', () => {
  for (const id of Object.keys(CONCEPT_QUESTIONS)) {
    const lesson = lessonFor(id);
    assert.equal(lesson.questions.length, 5, id);
    assert.ok(lesson.theory.length && lesson.example.answer);
    assert.equal(lesson.theory.length, 6, id);
    assert.ok(lesson.theory.map(section => section.text).join(' ').split(/\s+/).length >= 240, `${id}: substantial theory`);
    for (const question of lesson.questions) {
      assert.equal(question.choices.length, 4);
      assert.equal(new Set(question.choices).size, 4);
      assert.equal(question.choices[question.correctIndex], question.explanation);
    }
  }
  assert.equal(lessonFor('custom-topic'), null);
});

test('quiz records each answer only once and ends after five; course progress survives JSON storage', () => {
  let course = {}, id = 'concept-gradient';
  assert.equal(answerLesson(course, id, 0), false);
  lessonProgress(course, id).started = true;
  for (let index = 0; index < 5; index++) {
    const correct = lessonFor(id).questions[index].correctIndex;
    assert.equal(answerLesson(course, id, -1), false);
    assert.equal(answerLesson(course, id, index === 0 ? (correct + 1) % 4 : correct), true);
    assert.equal(answerLesson(course, id, correct), false);
    course.lessons[id].index++;
    course = JSON.parse(JSON.stringify(course));
  }
  assert.equal(answerLesson(course, id, 0), false);
  assert.equal(course.lessons[id].answers.length, 5);
  assert.equal(course.lessons[id].answers.filter(answer => answer.correct).length, 4);
  assert.equal(lessonProgress({}, id).answers.length, 0);
  assert.equal(lessonProgress(course, 'concept-cnn').answers.length, 0);
});
test('a material-generated lesson can be saved and used in both AI Systems and Deep Learning', () => {
  const raw = { theory: Array.from({ length: 3 }, (_, i) => ({ title: `Afsnit ${i + 1}`, text: 'Klienten sender en HTTP request til API-serveren, som behandler input og returnerer et svar til klienten.' })),
    example: { question: 'Hvad sender klienten?', answer: 'Klienten sender en HTTP request med input til serveren.' },
    questions: Array.from({ length: 5 }, (_, i) => ({ question: `Hvad sker der i trin ${i + 1}?`, choices: ['Klienten sender input', 'Serveren forsvinder', 'Der sendes ingen data', 'Netværket slukkes'], correctIndex: 0, explanation: 'Klienten sender input til API-serveren for at få et svar.' })) };
  const lesson = parseGeneratedLesson(JSON.stringify(raw));
  for (const id of ['concept-api-http', 'concept-networks']) {
    const course = { generatedLessons: { [id]: lesson } };
    assert.equal(lessonFor(id, course), lesson);
    assert.equal(lessonProgress(course, id).answers.length, 0);
    course.lessons[id].started = true;
    assert.equal(answerLesson(course, id, 0), true);
  }
  assert.throws(() => parseGeneratedLesson(JSON.stringify({ ...raw, questions: raw.questions.slice(0, 4) })));
});

test('AI Systems reading advances one checkpoint at a time and keeps each part separate', () => {
  const id = 'concept-api-http';
  const lesson = { version: 1, theory: [], example: {}, questions: Array.from({ length: 5 }, (_, i) => ({ question: `Question ${i}`, choices: ['A', 'B', 'C', 'D'], correctIndex: 0, explanation: 'A' })) };
  const course = { generatedLessonStages: { [id]: [lesson, lesson] }, lessonStageIndex: {} };
  assert.equal(lessonStage(course, id).total, 5);
  assert.equal(advanceLessonStage(course, id), false);
  const progress = lessonProgress(course, id); progress.started = true;
  for (let i = 0; i < 5; i++) { assert.equal(answerLesson(course, id, 0), true); progress.index++; }
  assert.equal(advanceLessonStage(course, id), true);
  assert.equal(lessonStage(course, id).index, 1);
  assert.equal(lessonProgress(course, id).index, 0);
  assert.equal(course.lessons[`${id}::part-0`].index, 5);
});

test('an existing completed reading remains completed before new parts', () => {
  const id = 'concept-api-http';
  const lesson = { version: 1, theory: [], example: {}, questions: Array.from({ length: 5 }, (_, i) => ({ question: `Question ${i}`, choices: ['A', 'B', 'C', 'D'], correctIndex: 0, explanation: 'A' })) };
  const course = { generatedLessons: { [id]: lesson }, lessons: { [id]: { version: 1, started: true, answers: Array.from({ length: 5 }, () => ({ choice: 0, correct: true })), index: 5 } } };
  assert.equal(lessonStage(course, id).total, 6);
  assert.equal(lessonProgress(course, id).index, 5);
  assert.equal(advanceLessonStage(course, id), true);
  assert.equal(lessonStage(course, id).plannedIndex, 0);
  assert.equal(course.lessons[id].index, 5);
});

test('a wrong checkpoint requires five fresh questions before the next reading part', () => {
  const id = 'concept-api-http';
  const questions = Array.from({ length: 5 }, (_, i) => ({ question: `Original ${i}`, choices: ['A', 'B', 'C', 'D'], correctIndex: 0, explanation: 'A' }));
  const course = { generatedLessonStages: { [id]: [{ version: 1, theory: [], example: {}, questions }] } };
  const progress = lessonProgress(course, id); progress.started = true;
  for (let i = 0; i < 5; i++) { assert.equal(answerLesson(course, id, i === 0 ? 1 : 0), true); progress.index++; }
  assert.equal(advanceLessonStage(course, id), false);
  const next = questions.map((item, i) => ({ ...item, question: `New ${i}` }));
  assert.equal(resetCheckpoint(course, id, next), true);
  assert.equal(checkpointQuestions(course, id)[0].question, 'New 0');
  assert.equal(progress.index, 0);
  assert.equal(progress.previousQuestions.length, 5);
  for (let i = 0; i < 5; i++) { assert.equal(answerLesson(course, id, 0), true); progress.index++; }
  assert.equal(advanceLessonStage(course, id), true);
});
