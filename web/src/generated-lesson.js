export const LESSON_SCHEMA = {
  type: 'object',
  properties: {
    theory: { type: 'array', minItems: 3, maxItems: 4, items: { type: 'object', properties: { title: { type: 'string' }, text: { type: 'string' } }, required: ['title', 'text'], additionalProperties: false } },
    example: { type: 'object', properties: { question: { type: 'string' }, answer: { type: 'string' } }, required: ['question', 'answer'], additionalProperties: false },
    questions: { type: 'array', minItems: 5, maxItems: 5, items: { type: 'object', properties: { question: { type: 'string' }, choices: { type: 'array', minItems: 4, maxItems: 4, items: { type: 'string' } }, correctIndex: { type: 'integer', minimum: 0, maximum: 3 }, explanation: { type: 'string' } }, required: ['question', 'choices', 'correctIndex', 'explanation'], additionalProperties: false } }
  },
  required: ['theory', 'example', 'questions'], additionalProperties: false
};

export function parseGeneratedLesson(text) {
  let value;
  try { value = JSON.parse(text); } catch { throw new Error('AI’en gav ikke et færdigt læseforløb. Prøv igen.'); }
  const validText = (item, min, max) => typeof item === 'string' && item.trim().length >= min && item.length <= max;
  if (!Array.isArray(value.theory) || value.theory.length < 3 || value.theory.length > 5
    || !value.theory.every(part => validText(part?.title, 4, 100) && validText(part?.text, 70, 900))
    || !validText(value.example?.question, 8, 250) || !validText(value.example?.answer, 20, 700)
    || !Array.isArray(value.questions) || value.questions.length !== 5
    || !value.questions.every(q => validText(q?.question, 8, 250) && Array.isArray(q.choices) && q.choices.length === 4
      && q.choices.every(choice => validText(choice, 2, 200)) && new Set(q.choices).size === 4
      && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4
      && validText(q.explanation, 12, 500))) throw new Error('AI’en gav et ufuldstændigt læseforløb. Prøv igen.');
  return { version: 1, theory: value.theory, example: value.example, questions: value.questions };
}
