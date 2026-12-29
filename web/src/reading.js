// Curated publisher links, not URLs invented by the local language model.
const google = 'https://developers.google.com/machine-learning/crash-course/';
const resource = (title, publisher, url) => ({ title, publisher, url, language: 'Engelsk' });
const neural = resource('Introduktion til neurale netværk', 'Google', google + 'neural-networks');
export const WEB_READING = {
  'concept-api-http': [
    resource('HTTP: klient, request og response', 'MDN', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview'),
    resource('Hvorfor HTTPS beskytter trafikken', 'Cloudflare', 'https://www.cloudflare.com/learning/ssl/what-is-https/')
  ],
  'concept-api-servers': [
    resource('FastAPI: request body og validering', 'FastAPI', 'https://fastapi.tiangolo.com/tutorial/body/'),
    resource('FastAPI: sikkerhed og API-nøgler', 'FastAPI', 'https://fastapi.tiangolo.com/tutorial/security/')
  ],
  'concept-hardware': [
    resource('CPU og GPU arbejder sammen', 'NVIDIA', 'https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html'),
    resource('Hvad er en TPU?', 'Google Cloud', 'https://cloud.google.com/tpu/docs/intro-to-tpu')
  ],
  'concept-containers': [
    resource('Image, container og lag', 'Docker', 'https://docs.docker.com/learn/content/what-is-a-container/'),
    resource('Sådan bygger en Dockerfile et image', 'Docker', 'https://docs.docker.com/build/concepts/dockerfile/')
  ],
  'concept-cloud': [
    resource('Hvad får du med en cloud-VM?', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/azure/virtual-machines/windows/overview'),
    resource('Hvordan HTTPS-certifikater udstedes', "Let's Encrypt", 'https://letsencrypt.org/how-it-works/')
  ],
  'concept-edge': [
    resource('Hvorfor køre beregning tæt på brugeren?', 'AWS', 'https://docs.aws.amazon.com/pdfs/whitepapers/latest/security-at-the-edge/security-at-the-edge.pdf'),
    resource('ARM64 og x86-64 container-images', 'Docker', 'https://docs.docker.com/build/building/multi-platform/')
  ],
  'concept-networks': [neural],
  'concept-gradient': [resource('Gradient descent forklaret', 'Google', google + 'linear-regression/gradient-descent')],
  'concept-backprop': [resource('Forward pass, backpropagation og beregningsgrafer', 'Dive into Deep Learning', 'https://d2l.ai/chapter_multilayer-perceptrons/backprop.html'), neural],
  'concept-cnn': [resource('Convolution på billeder', 'Dive into Deep Learning', 'https://d2l.ai/chapter_convolutional-neural-networks/conv-layer.html'), resource('Padding, stride og outputstørrelse', 'Dive into Deep Learning', 'https://d2l.ai/chapter_convolutional-neural-networks/padding-and-strides.html')],
  'concept-activations': [resource('ReLU, sigmoid og aktiveringsfunktioner', 'Google', google + 'neural-networks/activation-functions')],
  'concept-loss': [resource('Tabsfunktioner og MSE', 'Google', google + 'linear-regression/loss')],
  'concept-regularization': [resource('Overfitting og generalisering', 'Google', google + 'overfitting/overfitting')],
  'concept-algebra': [resource('Algebra og ligninger', 'Khan Academy', 'https://www.khanacademy.org/math/algebra')],
  'concept-probability': [resource('Sandsynlighed og statistik', 'Khan Academy', 'https://www.khanacademy.org/math/statistics-probability')],
  'concept-fractions': [resource('Brøkregning', 'Khan Academy', 'https://www.khanacademy.org/math/arithmetic/fraction-arithmetic')],
  'concept-derivatives': [resource('Differentialregning', 'Khan Academy', 'https://www.khanacademy.org/calculus')],
  'concept-photosynthesis': [resource('Fotosyntese – et overblik', 'OpenStax', 'https://openstax.org/books/biology-2e/pages/8-1-overview-of-photosynthesis')],
};
export const webReadingFor = skillId => WEB_READING[skillId] || [];
