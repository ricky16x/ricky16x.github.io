export type ThemeId = 'day' | 'night' | 'monsoon' | 'marigold';

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  description: string;
  base: string;
  ink: string;
}

export const THEMES: Record<ThemeId, ThemeMeta> = {
  day: { id: 'day', label: 'Day', description: 'Bright and crisp', base: '#eaf1fb', ink: '#131b3a' },
  night: { id: 'night', label: 'Night', description: 'Deep indigo, glowing lines', base: '#0f1334', ink: '#f3f5ff' },
  monsoon: { id: 'monsoon', label: 'Monsoon', description: 'Rain-soaked teal', base: '#05312f', ink: '#edfffb' },
  marigold: { id: 'marigold', label: 'Marigold', description: 'Festival yellow and plum', base: '#ffdc5e', ink: '#35104a' },
};

// Themes saved by earlier versions of the site
const LEGACY_THEMES: Record<string, ThemeId> = {
  obsidian: 'night',
  midnight: 'monsoon',
  aurora: 'night',
  light: 'day',
};

export function normalizeTheme(saved: string | null): ThemeId | null {
  if (!saved) return null;
  if (Object.hasOwn(THEMES, saved)) return saved as ThemeId;
  return Object.hasOwn(LEGACY_THEMES, saved) ? LEGACY_THEMES[saved] : null;
}

export type LineColor = 'home' | 'red' | 'blue' | 'green' | 'violet' | 'orange' | 'yellow';

// Assembled at runtime to avoid plain-text scraping in static HTML
const EMAIL_PARTS = ['rounak23449', 'iiitd.ac.in'] as const;
const PHONE_PARTS = ['+91', '79825', '42472'] as const;

export function getEmail(): string {
  return `${EMAIL_PARTS[0]}@${EMAIL_PARTS[1]}`;
}

export function getPhone(): string {
  return PHONE_PARTS.join(' ');
}

export function getTelHref(): string {
  return `tel:${PHONE_PARTS.join('')}`;
}

export const PROFILE = {
  name: 'Rounak Dey',
  handle: 'ricky16x',
  title: 'Backend Engineer & Systems Builder',
  headline: 'Engineering high-throughput trading engines, distributed ledgers, and low-latency systems.',
  summary:
    'Computer Science undergraduate at IIIT Delhi focused on backend microservices, matching engines, distributed systems, database internals, and security research.',
  aboutParagraphs: [
    'I’m a Computer Science & Engineering undergraduate at IIIT Delhi (2023–2027) building software that handles concurrency, financial correctness, persistence, and observability under real load.',
    'From a 12-service trading platform (TICKR) and an 8-service BNPL ledger (Deferra) to a 79K req/s Redis-compatible store (Verdis-Go) and an A* NDSS 2027 paper submission, I build systems engineered for zero-drift reliability.',
  ],
  github: 'https://github.com/ricky16x',
  linkedin: 'https://linkedin.com/in/rickyxr',
  location: 'New Delhi, India',
  resumeUrl: './assets/RounakDeyResume.pdf',
  resumeUpdated: 'Dec 2026',
  status: 'IIIT Delhi B.Tech CSE ’27 • Ex-SWE Intern @ Vibrant Biosolutions',
  focus: 'Microservices, distributed ledgers, storage internals, and high-throughput backend systems.',
};

export interface ProjectMetric {
  label: string;
  value: string;
  detail?: string;
}

export interface ProjectArchitectureStep {
  title: string;
  detail: string;
}

export interface Project {
  id: string;
  line: LineColor;
  name: string;
  tagline: string;
  summary: string;
  description: string;
  stack: string[];
  features: string[];
  metrics: ProjectMetric[];
  architecture: ProjectArchitectureStep[];
  github: string;
  githubLabel?: string;
  demo?: string;
  startDate: string;
  endDate: string;
  notes: string;
  category: 'Distributed Systems' | 'Systems & Storage' | 'Security & Networking' | 'OOP & Simulation';
}

export const PROJECTS: Project[] = [
  {
    id: 'tickr',
    line: 'red',
    name: 'TICKR',
    tagline: '12-Service Trading & Market-Simulation Platform',
    summary:
      '12-service trading platform in Go & Next.js with a single-writer actor matching engine, fixed-point int64 arithmetic, and immutable double-entry PostgreSQL ledger.',
    description:
      'Engineered a 12-service trading and market-simulation platform with a single-writer actor matching engine, snapshot and ordered command-log crash recovery, fixed-point int64 arithmetic, and an immutable double-entry PostgreSQL ledger.',
    stack: ['Go', 'Next.js', 'PostgreSQL', 'Kafka', 'RabbitMQ', 'Redis', 'Docker'],
    features: [
      'Single-writer actor matching engine with snapshot & ordered command-log crash recovery and fixed-point int64 arithmetic',
      'Immutable double-entry PostgreSQL ledger with deadlock-free sorted FOR UPDATE balance reservations',
      'Key-sharded Kafka consumers across 15 topics fed by transactional outboxes and SHA-256 idempotency keys',
      'Publisher-confirmed RabbitMQ workers with dead-letter queue (DLQ) redrive pipelines',
    ],
    metrics: [
      { label: 'Architecture', value: '12 Services', detail: 'Go + Next.js + Docker' },
      { label: 'Event Mesh', value: '15 Topics', detail: 'Key-sharded Kafka' },
      { label: 'Precision', value: 'int64', detail: 'Fixed-point arithmetic' },
      { label: 'Reliability', value: 'DLQ + Outbox', detail: 'SHA-256 idempotency' },
    ],
    architecture: [
      {
        title: '1. Sorted Reservations',
        detail: 'Deadlock-free sorted FOR UPDATE locks reserve funds with SHA-256 idempotency keys.',
      },
      {
        title: '2. Single-Writer Actor',
        detail: 'Deterministic matching engine processes orders lock-free with int64 fixed-point math.',
      },
      {
        title: '3. Command Log & Ledger',
        detail: 'Ordered command-log + snapshots enable crash recovery alongside an immutable double-entry ledger.',
      },
      {
        title: '4. Kafka & RabbitMQ Mesh',
        detail: 'Transactional outbox fans out to 15 key-sharded Kafka topics and publisher-confirmed RabbitMQ DLQ workers.',
      },
    ],
    github: 'https://github.com/ricky16x/tickr',
    startDate: '2026',
    endDate: '2026',
    notes: '12-service distributed trading & market simulation built for deterministic matching and crash recovery.',
    category: 'Distributed Systems',
  },
  {
    id: 'deferra',
    line: 'blue',
    name: 'Deferra',
    tagline: '8-Service BNPL & Distributed Ledger Platform',
    summary:
      '8-service Buy Now, Pay Later platform in Go with a 15-rule credit scoring engine, double-entry ledger, and transactional outbox across 5 databases.',
    description:
      'Developed an 8-service BNPL platform with a 15-rule credit scoring system, double-entry ledger, idempotent transactions, transactional outbox, and SKIP LOCKED workers across 5 databases. Implemented EMI conversion, retroactive interest, and late fee calculations.',
    stack: ['Go', 'PostgreSQL', 'Kafka', 'Redis', 'Docker'],
    features: [
      '8-service microservice architecture spanning 5 isolated PostgreSQL databases',
      '15-rule credit scoring engine with EMI conversion, retroactive interest, and late fee calculations',
      'Double-entry ledger with idempotent transaction keys, transactional outbox, and SKIP LOCKED workers',
      'Load-tested across 100 merchants at 93.3 req/s with 329.84 ms p99 latency and zero errors',
    ],
    metrics: [
      { label: 'Architecture', value: '8 Services', detail: 'Across 5 databases' },
      { label: 'Load Test', value: '93.3 req/s', detail: '100 merchants, 0 errors' },
      { label: 'p99 Latency', value: '329.84 ms', detail: 'Under full load' },
      { label: 'Credit Engine', value: '15 Rules', detail: 'Double-entry ledger' },
    ],
    architecture: [
      {
        title: '1. Idempotent API & Scoring',
        detail: 'Requests pass idempotency checks and a 15-rule credit scoring pipeline before ledger writes.',
      },
      {
        title: '2. Double-Entry Ledger',
        detail: 'Balanced debit/credit entries guarantee financial invariants across EMI and fee mutations.',
      },
      {
        title: '3. Outbox + SKIP LOCKED',
        detail: 'Transactional outbox tables polled via PostgreSQL FOR UPDATE SKIP LOCKED prevent dual-write drift.',
      },
      {
        title: '4. Kafka Event Mesh',
        detail: 'Async domain events fan out to settlement, notification, and retroactive interest services.',
      },
    ],
    github: 'https://github.com/ricky16x',
    githubLabel: 'GitHub Profile',
    startDate: '2026',
    endDate: '2026',
    notes: 'Load-tested across 100 merchants at 93.3 req/s with 329.84 ms p99 latency and zero errors.',
    category: 'Distributed Systems',
  },
  {
    id: 'verdis-go',
    line: 'green',
    name: 'Verdis-Go',
    tagline: 'Redis-Compatible In-Memory Data Store',
    summary: 'Golang implementation of a Redis-compatible in-memory data store using the RESP protocol & Pub/Sub.',
    description:
      'Built a Redis-compatible in-memory data store in Go from scratch, implementing the RESP protocol, Pub/Sub, and 25+ commands across strings, lists, hashes, and sets, achieving 79K GET req/s and 77K SET req/s (50 clients).',
    stack: ['Go', 'TCP / RESP Protocol', 'Pub/Sub', 'AOF & RDB', 'Replication'],
    features: [
      'RESP protocol parser & serializer supporting 25+ commands across strings, lists, hashes, sets, and Pub/Sub',
      'Goroutine-per-client concurrency model with 16-way sharded, fine-grained locking (60–71K req/s @ 500 clients)',
      'AOF command logging and RDB snapshotting persistence with a measured 14% throughput cost',
      'Master-replica replication with full and partial resynchronization via replication backlog',
    ],
    metrics: [
      { label: 'GET Throughput', value: '79K req/s', detail: '50-client benchmark' },
      { label: 'SET Throughput', value: '77K req/s', detail: '50-client benchmark' },
      { label: '500 Clients', value: '60–71K/s', detail: '16-way sharded locks' },
      { label: 'Persistence Cost', value: '14%', detail: 'AOF / RDB overhead' },
    ],
    architecture: [
      {
        title: '1. RESP Wire Parser',
        detail: 'TCP stream reader decoding RESP arrays, bulk strings, integers, and Pub/Sub channels.',
      },
      {
        title: '2. 16-Way Sharded Store',
        detail: 'Keys hash into 16 independent shards with per-shard locks to eliminate global contention.',
      },
      {
        title: '3. Dual Persistence',
        detail: 'Append-Only File (AOF) logs mutating commands while RDB snapshots capture point-in-time state.',
      },
      {
        title: '4. Replication Backlog',
        detail: 'Master streams write commands to replicas and serves full/partial resyncs from a backlog.',
      },
    ],
    github: 'https://github.com/ricky16x/verdis-go',
    startDate: '2026',
    endDate: '2026',
    notes: 'Built from scratch in Go with FNV-1a 16-way sharded locking.',
    category: 'Systems & Storage',
  },
  {
    id: 'cipherchat',
    line: 'violet',
    name: 'CipherChat',
    tagline: 'End-to-End Encrypted Multi-Room Chat Platform',
    summary: 'Real-time encrypted client-server chat platform in C++17 with secure room-based communication.',
    description:
      'Built a real-time encrypted client-server chat platform in C++17 supporting secure multi-room communication over TCP. Implemented X25519 key exchange, HKDF-SHA256 key derivation, and AES-256-GCM authenticated encryption with AAD-bound per-room and per-session keys.',
    stack: ['C++17', 'POSIX Sockets', 'OpenSSL', 'X25519', 'AES-256-GCM'],
    features: [
      'X25519 ephemeral key exchange with HKDF-SHA256 session & room key derivation',
      'AES-256-GCM authenticated encryption with AAD-bound per-room and per-session keys',
      'Multithreaded server (accept thread + worker-per-client) with dynamic room management',
      'Encrypted message history replay over a custom length-prefixed binary framing protocol',
    ],
    metrics: [
      { label: 'Key Exchange', value: 'X25519', detail: 'Elliptic-curve DH' },
      { label: 'KDF', value: 'HKDF-SHA256', detail: 'Per-room & session' },
      { label: 'Cipher', value: 'AES-256-GCM', detail: 'AAD-bound AEAD' },
      { label: 'Transport', value: 'Binary TCP', detail: 'Worker-per-client' },
    ],
    architecture: [
      {
        title: '1. Handshake & Key Exchange',
        detail: 'Client and server negotiate ephemeral X25519 public keys over TCP to establish a shared secret.',
      },
      {
        title: '2. HKDF Key Hierarchy',
        detail: 'HKDF-SHA256 derives distinct per-session transport keys and per-room encryption keys.',
      },
      {
        title: '3. AEAD Framing',
        detail: 'Messages are serialized into a custom binary frame and sealed with AES-256-GCM + room metadata AAD.',
      },
      {
        title: '4. Multithreaded Broker',
        detail: 'Accept thread dispatches connections to worker threads managing room state and encrypted history replay.',
      },
    ],
    github: 'https://github.com/ricky16x/CipherChat',
    startDate: '2025',
    endDate: '2025',
    notes: 'Built with a custom binary framing protocol over TCP.',
    category: 'Security & Networking',
  },
  {
    id: 'pesky-birds',
    line: 'orange',
    name: 'Pesky Birds',
    tagline: '2D Physics-Based Destructible Game Engine',
    summary: '2D physics-based Angry Birds clone built in Java with LibGDX and Box2D.',
    description:
      'Developed a 2D physics-based Angry Birds clone using LibGDX and Box2D, featuring slingshot-driven projectile mechanics and collision-based destructible environments. Built multiple levels with progression, scoring, win/lose conditions, pause/resume, and a level-selector system.',
    stack: ['Java', 'LibGDX', 'Box2D', 'Gradle', 'OOP'],
    features: [
      'Slingshot-driven projectile mechanics with realistic impulse & trajectory physics',
      'Collision-based destructible blocks, structures, and dynamic entity health',
      'Multi-level progression, scoring, win/lose conditions, pause/resume, and level selector',
      'Modular OOP architecture using inheritance, polymorphism, abstraction, and encapsulation',
    ],
    metrics: [
      { label: 'Physics Engine', value: 'Box2D', detail: 'Rigid-body collisions' },
      { label: 'Framework', value: 'LibGDX', detail: 'Cross-platform Java' },
      { label: 'Architecture', value: 'Modular OOP', detail: 'GameObject + Renderable' },
      { label: 'Build', value: 'Gradle', detail: 'Multi-level suite' },
    ],
    architecture: [
      {
        title: '1. Entity Hierarchy',
        detail: 'Shared GameObject base class with polymorphic update() hooks and Renderable interface abstraction.',
      },
      {
        title: '2. Box2D Contact Listener',
        detail: 'Impulse thresholds translate collision forces into structural damage and destruction events.',
      },
      {
        title: '3. State & Level Manager',
        detail: 'Clean screen lifecycle handling level selection, active gameplay, pause/resume, and score tracking.',
      },
    ],
    github: 'https://github.com/ricky16x/AngryBirds',
    startDate: '2025',
    endDate: '2026',
    notes: 'Built as a modular game architecture with reusable game entities and render hooks.',
    category: 'OOP & Simulation',
  },
  {
    id: 'samosa-game',
    line: 'yellow',
    name: 'Samosa Game',
    tagline: 'Interactive Arcade Game Project',
    summary: 'Fast-paced interactive samosa-themed arcade game built for the browser.',
    description:
      'Built an interactive samosa-themed arcade game featuring responsive controls, score tracking, and smooth collision/animation loops.',
    stack: ['JavaScript', 'HTML5', 'CSS'],
    features: [
      'Responsive arcade gameplay loop with score tracking',
      'Interactive controls and collision handling',
      'Open-source repository hosted on GitHub',
    ],
    metrics: [
      { label: 'Genre', value: 'Arcade', detail: 'Browser game' },
      { label: 'Source', value: 'GitHub', detail: 'ricky16x/samosa-game' },
    ],
    architecture: [
      {
        title: '1. Game Loop',
        detail: 'Frame-driven update and render loop for responsive input handling.',
      },
      {
        title: '2. State & Scoring',
        detail: 'Tracks active game state, collisions, and player score.',
      },
    ],
    github: 'https://github.com/ricky16x/samosa-game',
    demo: 'https://delhi-exe.vercel.app',
    startDate: '2025',
    endDate: '2025',
    notes: 'Playable arcade project on GitHub.',
    category: 'OOP & Simulation',
  },
];

export interface ExperienceItem {
  id: string;
  line: LineColor;
  /** Inclusive months as YYYY-MM, used to draw the timeline. */
  start: string;
  end: string;
  role: string;
  org: string;
  location: string;
  period: string;
  badge: string;
  summary: string;
  highlights: string[];
  stack: string[];
  metrics: ProjectMetric[];
}

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: 'vibrant-biosolutions',
    line: 'green',
    start: '2026-05',
    end: '2026-08',
    role: 'Software Engineering Intern',
    org: 'Vibrant Biosolutions',
    location: 'Remote, Lucknow',
    period: 'May 2026 – Aug 2026',
    badge: 'Backend & APIs',
    summary:
      'Engineered Java & Spring Boot backend services and optimized PostgreSQL schemas for inventory, order, supplier, and catalog workflows.',
    highlights: [
      'Developed 12+ RESTful API endpoints using Java and Spring Boot across 4 business modules, supporting inventory tracking, order processing, supplier management, and chemical product catalogs.',
      'Designed and optimized 8+ PostgreSQL tables and 15+ SQL queries, reducing average query execution time by 20% through indexing and query optimization.',
      'Implemented CRUD operations, 10+ request validation rules, and centralized exception handling, improving data integrity across inventory, product, and order management workflows.',
    ],
    stack: ['Java', 'Spring Boot', 'PostgreSQL', 'SQL', 'Git', 'Postman'],
    metrics: [
      { label: 'REST Endpoints', value: '12+', detail: '4 business modules' },
      { label: 'Query Speedup', value: '20%', detail: '15+ SQL queries tuned' },
      { label: 'DB Schema', value: '8+ Tables', detail: 'PostgreSQL indexed' },
      { label: 'Validation', value: '10+ Rules', detail: 'Centralized exceptions' },
    ],
  },
  {
    id: 'nsl-iiitd',
    line: 'violet',
    start: '2025-08',
    end: '2026-10',
    role: 'Undergraduate Student Researcher',
    org: 'Network Security Lab, IIIT Delhi',
    location: 'New Delhi, India',
    period: 'Aug 2025 – Oct 2026',
    badge: 'NDSS 2027 Submission',
    summary:
      'Investigated dynamic behavioral analysis of Android malware on real devices, culminating in an A* conference paper submitted to NDSS 2027 (under review).',
    highlights: [
      'Conducted dynamic behavioral analysis of Android malware using the COMEX testbed across 11 real Android devices, collecting network, syscall, and CPU runtime data.',
      'Built a TF-IDF syscall feature pipeline (106K+ features, 19.5K samples) and trained an MLP classifier achieving 82.7% accuracy for malware detection.',
      'Co-authored an A* conference paper submitted to NDSS 2027 on dynamic behavioral analysis of Android malware using real devices (under review).',
    ],
    stack: ['Android / COMEX', 'Syscall Telemetry', 'TF-IDF', 'MLP', 'Python'],
    metrics: [
      { label: 'Real Devices', value: '11', detail: 'COMEX testbed' },
      { label: 'Syscall Samples', value: '19.5K', detail: '106K+ TF-IDF features' },
      { label: 'MLP Accuracy', value: '82.7%', detail: 'Malware detection' },
      { label: 'Publication', value: 'NDSS ’27', detail: 'A* paper under review' },
    ],
  },
];

export const EDUCATION = [
  {
    degree: 'Bachelor of Technology in Computer Science & Engineering',
    school: 'Indraprastha Institute of Information Technology (IIIT Delhi)',
    period: '2023 – 2027',
    location: 'New Delhi, India',
  },
];

export interface SkillGroup {
  category: string;
  items: string[];
}

export const SKILL_GROUPS: SkillGroup[] = [
  {
    category: 'Languages',
    items: ['Java', 'C/C++', 'Go', 'SQL'],
  },
  {
    category: 'Backend Development',
    items: ['RESTful APIs', 'Spring Boot', 'Microservices', 'System Design'],
  },
  {
    category: 'Databases',
    items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'DynamoDB'],
  },
  {
    category: 'Developer & Infra Tools',
    items: ['Git', 'Docker', 'Linux', 'Kafka', 'Kubernetes', 'RabbitMQ', 'Elasticsearch'],
  },
  {
    category: 'AI Development Tools',
    items: ['Google Antigravity', 'GitHub Copilot', 'Claude Code'],
  },
  {
    category: 'Core CS',
    items: [
      'Data Structures & Algorithms',
      'Object-Oriented Programming',
      'Operating Systems',
      'DBMS',
      'Computer Networks',
    ],
  },
];

export const CORE_STRENGTHS = [
  'Microservices, RESTful APIs, and Spring Boot / Go backend architecture',
  'Distributed ledgers, idempotency, transactional outbox, and SKIP LOCKED workers',
  'Database indexing, SQL query optimization, and in-memory storage internals',
  'Concurrency, TCP/RESP binary protocols, and crash-safe persistence',
  'Dynamic systems security analysis and fault-tolerant engineering',
];

export interface Achievement {
  title: string;
  metric: string;
  badge: string;
  detail: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    title: 'LeetCode',
    metric: '2003',
    badge: 'Knight • 350+ Solved',
    detail: 'Solved 350+ algorithmic problems, achieving a highest rating of 2003 (Knight).',
  },
  {
    title: 'NDSS 2027 Research',
    metric: 'A* Paper',
    badge: 'Under Review',
    detail:
      'Co-authored an A* conference paper submitted to NDSS 2027 on dynamic behavioral analysis of Android malware using real devices.',
  },
  {
    title: 'JEE Main 2023',
    metric: 'Top 1%',
    badge: '1M+ Candidates',
    detail: 'Secured a position in the top 1% of over 1 million candidates nationwide.',
  },
  {
    title: 'JEE Advanced 2023',
    metric: 'AIR 11,800',
    badge: 'National Rank',
    detail: 'Placed among the top-performing engineering aspirants across India.',
  },
];

export const FORTUNE_QUOTES = [
  '“The best backend systems are boring in the right way: predictable, resilient, and fast.”',
  '“A database is not just a store; it is a contract for correctness under load.”',
  '“If your system breaks when traffic doubles, it is not a system yet — it is a prototype.”',
  '“Latency is a product feature, and reliability is the only sustainable growth strategy.”',
  '“Idempotency and transactional outboxes turn distributed chaos into boring reliability.”',
  '“Graceful degradation beats heroic debugging when the outage window is already open.”',
  '“Ship the boring thing well, then optimize the bottleneck with evidence.”',
];

export const TERMINAL_COMMANDS = [
  { command: 'help', description: 'Display all available commands' },
  { command: 'whoami', description: 'Display name and professional title' },
  { command: 'about', description: 'Display engineering introduction' },
  { command: 'skills', description: 'List technical skills by category' },
  { command: 'projects', description: 'List all featured projects' },
  { command: 'project <name>', description: 'Inspect a project (e.g. project tickr)' },
  { command: 'experience', description: 'Display internship & research experience' },
  { command: 'education', description: 'Display academic background' },
  { command: 'achievements', description: 'Display LeetCode, NDSS paper & exam ranks' },
  { command: 'contact', description: 'Show email, phone, GitHub, and LinkedIn' },
  { command: 'github', description: 'Open GitHub profile' },
  { command: 'linkedin', description: 'Open LinkedIn profile' },
  { command: 'resume', description: 'Open RounakDeyResume.pdf' },
  { command: 'neofetch', description: 'Display system-style profile summary' },
  { command: 'fortune', description: 'Print a backend engineering proverb' },
  { command: 'theme <name>', description: 'Switch theme: day | night | monsoon | marigold' },
  { command: 'sudo hire-me', description: 'Run hiring readiness check' },
  { command: 'copy', description: 'Copy contact card to clipboard' },
  { command: 'meow', description: 'Meet the portfolio cat' },
  { command: 'cd <page>', description: 'Navigate: overview | projects | experience | about' },
  { command: 'ls', description: 'List portfolio routes & files' },
  { command: 'cat <file>', description: 'Read a file listed by ls' },
  { command: 'pwd', description: 'Print simulated working directory' },
  { command: 'date', description: 'Print current date and time' },
  { command: 'clear', description: 'Clear terminal output' },
  { command: 'exit', description: 'Close terminal' },
];

// Single-source-of-truth derived helpers (prevents content drift)
export function getNeofetchLines(themeLabel: string): string[] {
  const edu = EDUCATION[0];
  const exp = EXPERIENCES[0];
  const res = EXPERIENCES[1];
  const lc = ACHIEVEMENTS[0];
  const flagships = PROJECTS.slice(0, 3)
    .map((p) => `${p.name} (${p.metrics[0]?.value ?? p.startDate})`)
    .join(' • ');

  return [
    `${PROFILE.handle}@iiitd`,
    '--------------',
    `Role:     ${PROFILE.title}`,
    `Edu:      ${edu.school} (${edu.period})`,
    `Intern:   ${exp.role} @ ${exp.org} (${exp.period})`,
    `Research: ${res.org} (${res.badge})`,
    `Projects: ${flagships}`,
    `Rating:   ${lc.title} ${lc.metric} (${lc.badge})`,
    `Theme:    ${themeLabel}`,
  ];
}

export function getHireCheckLines(): string[] {
  const tickr = PROJECTS[0];
  const verdis = PROJECTS[2];
  const exp = EXPERIENCES[0];
  const lc = ACHIEVEMENTS[0];
  return [
    `✓ ${tickr.name}: ${tickr.tagline} (${tickr.metrics[1].value})`,
    `✓ ${verdis.name}: ${verdis.metrics[0].value} GET, ${verdis.metrics[1].value} SET`,
    `✓ ${exp.org}: ${exp.metrics[0].value} REST endpoints, ${exp.metrics[1].value} SQL speedup`,
    `✓ ${lc.title} ${lc.metric} (${lc.badge}) • ${ACHIEVEMENTS[1].title} (${ACHIEVEMENTS[1].badge})`,
    `Reach out: ${getEmail()} | ${getPhone()}`,
  ];
}
