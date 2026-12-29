// Exam areas are broader than one lecture or one five-question quiz.
export const LESSON_COVERAGE = {
  'concept-api-http': [
    'IP addresses, DNS, domain names, URLs and ports',
    'HTTP requests and responses: method, path, headers, body and status codes',
    'GET versus POST, errors, timeouts and API key handling',
    'Sending images and receiving streaming responses with SSE',
    'Apply the whole exchange to an AI API client'
  ],
  'concept-api-servers': [
    'FastAPI endpoints, path/query parameters, versioning and Pydantic validation',
    'Image preprocessing and model inference; load the model once',
    'Async I/O versus CPU-heavy inference',
    'API key authentication, database logging and rate limiting',
    'Apply the design and its limitations to a real AI server'
  ],
  'concept-hardware': [
    'Von Neumann CPU, memory, I/O and buses',
    'Sequential versus parallel computing and why AI benefits',
    'Memory latency versus bandwidth',
    'CPU, GPU, TPU and NPU differences',
    'Choose hardware for training, inference, cloud and edge'
  ],
  'concept-containers': [
    'Image versus container, OCI and the Docker ecosystem',
    'Image layers, writable layer, Dockerfile and build caching',
    'Port mapping, volumes, configuration and secrets',
    'Packaging code, model weights and persistent data',
    'Containers versus virtual machines and GPU passthrough'
  ],
  'concept-cloud': [
    'Cloud economics and virtualization',
    'VM versus managed container service and GPU instances',
    'Firewall, domain, DNS and A records',
    'HTTPS, certificate authority and reverse proxy',
    'Choose and justify a public AI API deployment'
  ],
  'concept-edge': [
    'Edge versus cloud and self-hosting: latency, bandwidth, privacy, offline use',
    'Raspberry Pi, Jetson, old laptop and home server choices',
    'x86-64 versus ARM64 and multi-architecture images',
    'NAT, CGNAT, port forwarding, dynamic DNS and VPN tunnel',
    'Backups and the 3-2-1 rule'
  ]
};

export function lessonCoverage(id) { return LESSON_COVERAGE[id] || null; }
