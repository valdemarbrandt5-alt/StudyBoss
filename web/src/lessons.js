import { CONCEPT_QUESTIONS } from './concepts.js';

import { LESSON_THEORY } from './lesson-theory.js';
import { lessonCoverage } from './lesson-coverage.js';

export function lessonStage(course, id) {
  const coverage = lessonCoverage(id);
  if (!course || !coverage) return null;
  const legacy = !!course.generatedLessons?.[id];
  const total = coverage.length + Number(legacy);
  const index = Math.min(Math.max(0, course.lessonStageIndex?.[id] || 0), total - 1);
  if (legacy && index === 0) return { index, total, title: 'Din tidligere læsedel', key: id, legacy: true, lesson: course.generatedLessons[id] };
  const plannedIndex = index - Number(legacy);
  return { index, total, plannedIndex, title: coverage[plannedIndex], key: `${id}::part-${plannedIndex}`, legacy: false, lesson: course.generatedLessonStages?.[id]?.[plannedIndex] || null };
}

// Lessons deliberately share the established beginner references, so every quiz
// answer is taught here. They do not depend on an AI download or PDF fragments.
export function lessonFor(id, course) {
  const stage = lessonStage(course, id);
  if (stage) return stage.lesson;
  if (course?.generatedLessons?.[id]) return course.generatedLessons[id];
  const bank = CONCEPT_QUESTIONS[id]; if (!bank) return null;
  const selected = bank.slice(0, 5);
  const theory = LESSON_THEORY[id];
  const exampleIndex = { 'concept-networks': 8, 'concept-gradient': 6, 'concept-backprop': 9, 'concept-cnn': 8, 'concept-activations': 2, 'concept-loss': 4, 'concept-regularization': 9, 'concept-photosynthesis': 6 };
  const example = bank[exampleIndex[id] ?? 5];
  const questions = selected.map((item, index) => {
    const distractors = [...new Set(bank.map(other => other.answer))].filter(answer => answer !== item.answer).slice(0, 3);
    const choices = [...distractors]; choices.splice(index % 4, 0, item.answer);
    return { question: item.question, choices, correctIndex: index % 4, explanation: item.answer };
  });
  return { version: 1, theory, example, questions };
}

export function lessonProgress(course, id) {
  const lesson = lessonFor(id, course); if (!lesson) return null;
  course.lessons ??= {};
  const key = lessonStage(course, id)?.key || id;
  const saved = course.lessons[key];
  if (!saved || saved.version !== lesson.version || !Array.isArray(saved.answers)) {
    course.lessons[key] = { version: lesson.version, started: false, answers: [], index: 0 };
  }
  return course.lessons[key];
}

export function checkpointQuestions(course, id) {
  const progress = lessonProgress(course, id);
  return progress?.questions || lessonFor(id, course)?.questions || [];
}

export function resetCheckpoint(course, id, questions) {
  const progress = lessonProgress(course, id);
  if (!progress || !Array.isArray(questions) || questions.length !== 5) return false;
  const previousQuestions = [...(progress.previousQuestions || []), ...checkpointQuestions(course, id).map(item => item.question)];
  Object.assign(progress, { started: true, answers: [], index: 0, questions, previousQuestions });
  return true;
}

export function advanceLessonStage(course, id) {
  const stage = lessonStage(course, id), progress = lessonProgress(course, id);
  if (!stage || !progress || progress.index < 5 || progress.answers.filter(answer => answer.correct).length !== 5 || stage.index >= stage.total - 1) return false;
  course.lessonStageIndex ??= {}; course.lessonStageIndex[id] = stage.index + 1;
  return true;
}

export function answerLesson(course, id, choice) {
  const lesson = lessonFor(id, course), progress = lessonProgress(course, id);
  if (!progress?.started || progress.index >= 5 || progress.answers[progress.index]) return false;
  const question = checkpointQuestions(course, id)[progress.index];
  if (!Number.isInteger(choice) || choice < 0 || choice >= question.choices.length) return false;
  progress.answers.push({ choice, correct: choice === question.correctIndex });
  return true;
}

