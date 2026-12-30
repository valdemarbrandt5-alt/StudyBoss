import { lessonFor, lessonProgress, checkpointQuestions, resetCheckpoint, answerLesson, lessonStage, advanceLessonStage } from './lessons.js';
import { lessonCoverage } from './lesson-coverage.js';
import { needsMissingContext } from './lesson-checkpoints.js';

export function createLessonView({ activeCourse, persist, showPage, renderText, generateLesson, generateQuiz, generateExam, replaceExamQuestion, gradeExam, practiceOral }) {
  const page = document.createElement('section'); page.id = 'page-lesson'; page.className = 'page'; page.hidden = true;
  const panel = document.getElementById('course-panel'); panel.insertBefore(page, panel.querySelector('footer'));
  let selectedId, selectedTitle;
  let generating = false;
  let generationError = '';
  let showExam = false;
  const element = (tag, text, parent, className = '') => {
    const node = document.createElement(tag); node.className = className;
    if (text) renderText(node, text); parent.append(node); return node;
  };
  const button = (text, parent, action, className = 'secondary') => {
    const node = element('button', text, parent, className); node.type = 'button'; node.onclick = action; return node;
  };
  function render() {
    const course = activeCourse(); if (!course) return;
    const stage = lessonStage(course, selectedId), lesson = lessonFor(selectedId, course);
    const progress = lesson ? lessonProgress(course, selectedId) : null; page.replaceChildren();
    window.scrollTo({ top: 0, behavior: 'instant' });
    button('← Tilbage til læseplanen', page, () => showPage('chat'));
    element('p', 'LÆS · FORSTÅ · PRØV SELV', page, 'eyebrow');
    const heading = element('h1', selectedTitle, page); heading.tabIndex = -1;
    if (showExam) { renderExam(course); return; }
    const coverage = lessonCoverage(selectedId);
    if (coverage) {
      const scope = element('section', '', page, 'card');
      element('h2', `Læsedel ${stage.index + 1} af ${stage.total}`, scope);
      element('p', stage.title, scope);
      element('p', 'Læs denne del og svar på fem spørgsmål. Derefter fortsætter du til næste del af samme emne.', scope, 'hint');
      if (stage.index > 0) button('← Forrige læsedel', scope, () => { course.lessonStageIndex[selectedId] = stage.index - 1; persist(); render(); });
    }
    if (lesson && !stage?.legacy) button('Lav denne læsedel igen med lokal AI', page, () => createAiLesson(), 'secondary').disabled = generating;
    if (generationError) element('p', generationError, page, 'hint');
    if (!lesson) {
      element('p', generating ? 'AI’en laver denne læsedel …' : 'Lav teori, et eksempel og fem spørgsmål til denne læsedel ud fra dit materiale.', page, 'hint');
      button(generating ? 'Arbejder …' : 'Lav denne læsedel med lokal AI →', page, () => createAiLesson(), 'primary').disabled = generating;
      return;
    }
    const wordCount = lesson.theory.reduce((count, section) => count + section.text.split(/\s+/).length, 0);
    element('p', `Teori, gennemregnede eksempler og fem spørgsmål · ca. ${Math.max(2, Math.ceil(wordCount / 160))} min. læsning. Forløbet gemmes i dette fag.`, page, 'hint');
    const theory = document.createElement(progress.started ? 'details' : 'section'); theory.className = 'card'; page.append(theory);
    element(progress.started ? 'summary' : 'h2', 'Teori og eksempel', theory);
    const contents = element('nav', '', theory, 'lesson-contents'); contents.setAttribute('aria-label', 'Afsnit i teorien');
    for (const [index, paragraph] of lesson.theory.entries()) {
      const link = element('a', paragraph.title, contents); link.href = `#lesson-section-${index}`;
    }
    for (const [index, paragraph] of lesson.theory.entries()) {
      const section = element('section', '', theory); section.id = `lesson-section-${index}`;
      element('h3', paragraph.title, section); element('p', paragraph.text, section);
    }
    element('h3', 'Et eksempel', theory); element('p', lesson.example.question, theory); element('p', lesson.example.answer, theory);
    element('p', 'Teorien forklarer emnets grundbegreber. Brug også dit undervisningsmateriale og læselinkene i læseplanen til at gå videre.', theory, 'hint');
    if (!progress.started) {
      button('Jeg har læst teorien · Start de 5 spørgsmål →', page, () => { progress.started = true; persist(); render(); }, 'primary'); return;
    }
    const quiz = element('section', '', page, 'card lesson-quiz');
    const questions = checkpointQuestions(course, selectedId);
    if (progress.index >= 5) {
      const correct = progress.answers.filter(answer => answer.correct).length;
      element('h2', `Quizzen er færdig · ${correct} af 5 rigtige i dette forløb`, quiz);
      element('p', correct === 5 ? 'Du klarede denne læsedel og kan fortsætte.' : 'Læs forklaringerne. Derefter får du fem nye spørgsmål om samme læsedel, så du skal forstå stoffet frem for at huske facit.', quiz);
      for (const [index, question] of questions.entries()) {
        element('h3', `${progress.answers[index]?.correct ? '✓' : '↻'} ${question.question}`, quiz);
        element('p', `Rigtigt svar: ${question.choices[question.correctIndex]}`, quiz);
        element('p', question.explanation, quiz);
      }
      if (correct < 5) button(generating ? 'Laver nye spørgsmål …' : 'Prøv fem nye spørgsmål →', quiz, () => createNewQuiz(lesson, progress), 'primary').disabled = generating;
      else if (stage && stage.index < stage.total - 1) button('Læs næste del af emnet →', quiz, () => { if (advanceLessonStage(course, selectedId)) { persist(); render(); if (!lessonFor(selectedId, course)) createAiLesson(); } }, 'primary');
      else if (stage) button('Start 5 svære eksamensspørgsmål →', quiz, () => { showExam = true; render(); if (!course.examCheckpoints?.[selectedId]) createExam(); }, 'primary');
      else button('Øv mundtligt på engelsk →', quiz, () => practiceOral(selectedTitle));
      return;
    }
    const index = progress.index, question = questions[index], answer = progress.answers[index];
    element('p', `Spørgsmål ${index + 1} af 5`, quiz, 'eyebrow');
    element('h2', question.question, quiz);
    const form = element('form', '', quiz), group = element('fieldset', '', form);
    element('legend', 'Vælg ét svar', group);
    question.choices.forEach((choice, number) => {
      const label = element('label', '', group, 'choice-option');
      if (answer && number === question.correctIndex) label.classList.add('correct-answer');
      if (answer && number === answer.choice && !answer.correct) label.classList.add('incorrect-answer');
      const radio = document.createElement('input'); radio.type = 'radio'; radio.name = 'lesson-choice'; radio.value = String(number); radio.required = true;
      radio.disabled = !!answer; radio.checked = answer?.choice === number; label.append(radio); element('span', choice, label);
      if (answer && number === question.correctIndex) element('strong', '✓ Rigtigt svar', label, 'answer-indicator');
      else if (answer && number === answer.choice) element('strong', 'Dit svar', label, 'answer-indicator');
    });
    if (!answer) {
      const submit = element('button', 'Se svar →', form, 'primary'); submit.type = 'submit';
      form.onsubmit = event => { event.preventDefault(); const choice = Number(new FormData(form).get('lesson-choice')); if (answerLesson(course, selectedId, choice)) { persist(); render(); } };
    } else {
      const feedback = element('div', '', quiz, 'worked-solution'); feedback.setAttribute('role', 'status');
      element('h3', answer.correct ? '✓ Rigtigt' : 'Ikke helt · her er forklaringen', feedback);
      element('p', `Rigtigt svar: ${question.choices[question.correctIndex]}`, feedback);
      element('p', question.explanation, feedback);
      button(index === 4 ? 'Se dit resultat →' : 'Næste spørgsmål →', quiz, () => { progress.index++; persist(); render(); }, 'primary');
    }
    heading.focus({ preventScroll: true });
  }
  async function createNewQuiz(lesson, progress) {
    if (generating) return;
    const id = selectedId, course = activeCourse();
    const previous = [...(progress.previousQuestions || []), ...checkpointQuestions(course, id).map(item => item.question)];
    generating = true; generationError = ''; render();
    try {
      const questions = await generateQuiz(id, selectedTitle, lesson, previous);
      if (activeCourse() !== course || selectedId !== id) return;
      resetCheckpoint(course, id, questions); persist();
    } catch (error) { generationError = error.message || 'Nye spørgsmål kunne ikke laves. Prøv igen.'; }
    finally { generating = false; if (selectedId === id) render(); }
  }
  function renderExam(course) {
    button('← Til læsedelen', page, () => { showExam = false; render(); });
    const panel = element('section', '', page, 'card lesson-quiz');
    element('h2', 'Fem svære eksamensspørgsmål', panel);
    element('p', 'Svar med dine egne ord på engelsk. Den lokale AI giver vejledende feedback på fagligt indhold og viser et eksempel på et svar.', panel, 'hint');
    if (generationError) element('p', generationError, panel, 'hint');
    const exam = course.examCheckpoints?.[selectedId];
    if (!exam) { button(generating ? 'Laver spørgsmål …' : 'Lav eksamensspørgsmål →', panel, createExam, 'primary').disabled = generating; return; }
    if (exam.index >= 5) {
      const correct = exam.answers.filter(item => item?.grade?.correct).length;
      element('h3', `${correct} af 5 fagligt dækkende svar`, panel);
      for (const [index, item] of exam.questions.entries()) {
        element('h3', `${index + 1}. ${item.question}`, panel);
        element('p', `Dit svar: ${exam.answers[index]?.answer || ''}`, panel);
        element('p', `Feedback: ${exam.answers[index]?.grade?.feedback || ''}`, panel);
        element('p', `Eksempelsvar: ${exam.answers[index]?.grade?.modelAnswer || ''}`, panel);
      }
      button('Øv videre mundtligt på engelsk →', panel, () => practiceOral(selectedTitle), 'primary');
      return;
    }
    const index = exam.index, question = exam.questions[index], answered = exam.answers[index];
    element('p', `Eksamensspørgsmål ${index + 1} af 5`, panel, 'eyebrow');
    element('h3', question.question, panel);
    if (!answered) {
      if (needsMissingContext(question.question)) element('p', 'Dette spørgsmål ser ud til at henvise til kode eller et eksempel, som ikke vises. Du kan få et nyt spørgsmål om samme område.', panel, 'hint');
      button(generating ? 'Laver nyt spørgsmål …' : needsMissingContext(question.question) ? 'Spørgsmålet mangler kontekst · Lav et nyt' : 'Lav et andet spørgsmål', panel, () => replaceCurrentExamQuestion(course, exam, index, answer.value), 'secondary').disabled = generating;
    }
    if (answered) {
      element('p', `Dit svar: ${answered.answer}`, panel);
      element('p', `Feedback: ${answered.grade.feedback}`, panel);
      element('p', `Eksempelsvar: ${answered.grade.modelAnswer}`, panel);
      button(index === 4 ? 'Se samlet resultat →' : 'Næste eksamensspørgsmål →', panel, () => { exam.index++; persist(); render(); }, 'primary');
      return;
    }
    const form = element('form', '', panel);
    const answer = document.createElement('textarea'); answer.required = true; answer.rows = 7; answer.maxLength = 800; answer.placeholder = 'Write your answer in English…'; answer.value = exam.draft || ''; form.append(answer);
    const submit = element('button', generating ? 'Vurderer svar …' : 'Få feedback →', form, 'primary'); submit.type = 'submit'; submit.disabled = generating;
    form.onsubmit = async event => {
      event.preventDefault(); if (generating || !answer.value.trim()) return;
      const id = selectedId;
      exam.draft = answer.value.trim(); persist(); generating = true; generationError = ''; submit.disabled = true;
      try {
        const grade = await gradeExam(selectedTitle, question.question, question.expectedAnswer, exam.draft);
        if (activeCourse() !== course || selectedId !== id) return;
        exam.answers[index] = { answer: exam.draft, grade }; exam.draft = ''; persist();
      } catch (error) { generationError = error.message || 'Feedback kunne ikke laves. Prøv igen.'; }
      finally { generating = false; render(); }
    };
  }
  async function replaceCurrentExamQuestion(course, exam, index, draft) {
    if (generating) return;
    const id = selectedId, title = selectedTitle;
    const previous = [...(exam.replacedQuestions || []), ...exam.questions.map(item => item.question)];
    exam.draft = draft; persist();
    generating = true; generationError = ''; render();
    try {
      const question = await replaceExamQuestion(id, title, index, previous);
      if (activeCourse() !== course || selectedId !== id || exam.index !== index) return;
      exam.replacedQuestions ??= []; exam.replacedQuestions.push(exam.questions[index].question);
      exam.questions[index] = question; exam.draft = ''; persist();
    } catch (error) { generationError = error.message || 'Et nyt spørgsmål kunne ikke laves. Prøv igen.'; }
    finally { generating = false; if (selectedId === id) render(); }
  }
  async function createExam() {
    if (generating) return;
    const id = selectedId, course = activeCourse(); generating = true; generationError = ''; render();
    try {
      const questions = await generateExam(id, selectedTitle);
      if (activeCourse() !== course || selectedId !== id) return;
      course.examCheckpoints ??= {}; course.examCheckpoints[id] = { questions, answers: [], index: 0, draft: '' }; persist();
    } catch (error) { generationError = error.message || 'Eksamensspørgsmål kunne ikke laves. Prøv igen.'; }
    finally { generating = false; if (selectedId === id) render(); }
  }
  async function createAiLesson() {
    if (generating) return;
    const id = selectedId, course = activeCourse(), stage = lessonStage(course, id);
    if (stage?.legacy) return;
    generating = true; generationError = ''; render();
    try {
      const lesson = await generateLesson(id, selectedTitle, stage?.plannedIndex);
      if (activeCourse() !== course) return;
      if (stage) { course.generatedLessonStages ??= {}; (course.generatedLessonStages[id] ??= [])[stage.plannedIndex] = lesson; }
      else { course.generatedLessons ??= {}; course.generatedLessons[id] = lesson; }
      course.lessons ??= {}; delete course.lessons[stage?.key || id]; persist();
    } catch (error) { generationError = error.message || 'Forløbet kunne ikke laves. Prøv igen.'; }
    finally { generating = false; if (selectedId === id) render(); }
  }
  return (id, title) => { selectedId = id; selectedTitle = title; showExam = false; generationError = ''; showPage('lesson'); render(); };
}
