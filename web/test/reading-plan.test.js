import test from 'node:test';
import assert from 'node:assert/strict';
import { readingPlan } from '../src/reading-plan.js';
import { skillsForCourse } from '../src/training.js';
import { newCourse } from '../src/storage.js';

test('reading topics match the exercise topics and link only to matching actual PDF pages', () => {
  const course = newCourse('Deep Learning', 'dl');
  course.documents = [{
    name: 'Slides.pdf',
    text: 'Side 1\nCourse schedule: convolution (AI), backpropagation (MAT).\n\nSide 7\nConvolution uses a small filter that computes a feature map from the input image.\n\nSide 9\nBackpropagation computes gradients by applying the chain rule backwards through the network.'
  }];
  const topics = readingPlan(course);
  assert.deepEqual(topics.map(t => t.id), skillsForCourse(course).map(t => t.id));
  const cnn = topics.find(t => t.id === 'concept-cnn'), backprop = topics.find(t => t.id === 'concept-backprop');
  assert.deepEqual(cnn.materials[0].references.map(r => r.page), [7]);
  assert.deepEqual(backprop.materials[0].references.map(r => r.page), [9]);
  assert.ok(course.documents[0].text.includes(cnn.materials[0].references[0].text));
  assert.ok(cnn.resources.every(r => r.url.startsWith('https://')));
});
test('a catalogue mention gets no invented explanatory excerpt or page number', () => {
  const topics = readingPlan({ documents: [{ name: 'Plan.txt', text: 'Course schedule: Neural networks (AI).\nBackpropagation (MAT).' }] });
  assert.ok(topics.length);
  assert.ok(topics.every(t => t.referenceCount === 0));
  assert.ok(topics.every(t => t.materials[0].references.length === 0));
});
test('text files have excerpts without invented page numbers and custom topics do not inherit unrelated web links', () => {
  const course = newCourse('Biology', 'bio');
  course.skills.push({ id: 'custom-dna', title: 'DNA replication' });
  course.documents = [{ name: 'Notes.txt', text: 'DNA replication produces a copy of the genetic information before a cell divides.' }];
  const custom = readingPlan(course).find(t => t.id === 'custom-dna');
  assert.equal(custom.materials[0].references[0].page, null);
  assert.deepEqual(custom.resources, []);
  const empty = readingPlan(newCourse('Empty', 'empty'));
  assert.deepEqual(empty, []);
});
test('every file beyond the former six-file limit participates; removed material and other courses do not leak into the plan', () => {
  const course = newCourse('Math', 'math');
  course.documents = Array.from({ length: 20 }, (_, i) => ({ name: `Notes-${i}.txt`, text: 'Gradient descent updates the model parameters to reduce the loss at every training step.' }));
  assert.equal(readingPlan(course).find(t => t.id === 'concept-gradient').materials.length, 20);
  course.documents.splice(0, 19);
  assert.deepEqual(readingPlan(course).find(t => t.id === 'concept-gradient').materials.map(m => m.name), ['Notes-19.txt']);
  const other = newCourse('Other', 'other');
  assert.deepEqual(readingPlan(other), []);
});
test('an unknown subject still offers its own reading material without invented external recommendations', () => {
  const topics = readingPlan({ documents: [{ name: 'History.txt', text: 'Industrialisation transforms production through the use of powered machinery in factories.' }] });
  assert.equal(topics[0].id, 'material-basics');
  assert.equal(topics[0].materials[0].name, 'History.txt');
  assert.ok(topics[0].referenceCount);
  assert.deepEqual(topics[0].resources, []);
});
test('AI Systems slides produce the six exam areas from their own modules', () => {
  const modules = [
    ['A.1', 'API Fundamentals', 'HTTP requests use a URL and send a response to the client.'],
    ['A.2', 'Interacting with APIs in Python', 'An API client sends HTTP requests and reads responses.'],
    ['A.3', 'API Server Fundamentals', 'FastAPI provides endpoints that accept requests from clients.'],
    ['A.4', 'AI API Servers', 'Authentication protects inference endpoints from unauthorized use.'],
    ['B.1', 'AI Hardware Infrastructure', 'A GPU uses parallel cores to accelerate AI workloads.'],
    ['B.2', 'Container Fundamentals', 'A container uses an image to run isolated software.'],
    ['B.3', 'Building AI-enabled Containers', 'A Dockerfile builds a container image for deployment.'],
    ['B.4', 'Cloud Deployment', 'A cloud virtual machine runs the server on remote hardware.'],
    ['B.5', 'Edge Deployment', 'Edge computing runs inference close to the data source.']
  ];
  const course = { name: 'AI Systemer', documents: modules.map(([id, title, body]) => ({ name: `${id}.pdf`, text: `AI Systems & Infrastructure\nModule ${id}: ${title}\nSide 1\n${body}` })) };
  const plan = readingPlan(course);
  assert.deepEqual(plan.map(topic => topic.title), ['API og HTTP', 'AI API-servere', 'AI-hardware', 'Containere og Docker', 'Cloud deployment', 'Edge og self-hosting']);
  assert.deepEqual(plan.find(topic => topic.id === 'concept-hardware').materials.map(material => material.name), ['B.1.pdf']);
  assert.ok(!plan.some(topic => topic.id === 'concept-networks'));
});
test('numbered lecture files stay in the correct exam area when PDF title extraction loses module markers', () => {
  const documents = Array.from({ length: 10 }, (_, index) => ({
    name: `main (${index + 1}).pdf`,
    text: 'AI Systems & Infrastructure\nThe API server uses Docker containers for cloud and edge deployment. A GPU runs inference.'
  }));
  const skills = skillsForCourse({ name: 'AI Systemer', documents });
  assert.deepEqual(skills.map(skill => skill.sources.length), [2, 2, 1, 2, 1, 1]);
  assert.ok(skills.every(skill => !skill.sources.includes('main (1).pdf')));
});
