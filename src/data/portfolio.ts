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
  night: { id: 'night', label: 'Night', description: 'Warm charcoal, amber instruments', base: '#100d0a', ink: '#f7efe4' },
  monsoon: { id: 'monsoon', label: 'Monsoon', description: 'Rain-soaked teal', base: '#05312f', ink: '#edfffb' },
  marigold: { id: 'marigold', label: 'Marigold', description: 'Festival yellow and plum', base: '#ffdc5e', ink: '#35104a' },
};

export const DEFAULT_THEME: ThemeId = 'night';

export function isThemeId(value: string | null): value is ThemeId {
  return value !== null && Object.hasOwn(THEMES, value);
}

export type LineColor = 'home' | 'red' | 'blue' | 'green' | 'violet' | 'orange' | 'yellow' | 'teal';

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
    'From a 12-service trading platform (TICKR) and an 8-service BNPL ledger (Deferra) to an 84.7K req/s Redis-compatible store (Verdis-Go), I build systems engineered for zero-drift reliability.',
  ],
  github: 'https://github.com/ricky16x',
  linkedin: 'https://linkedin.com/in/rickyxr',
  location: 'New Delhi, India',
  resumeUrl: '/assets/RounakDeyResume.pdf',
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
  /** Where it runs live, and what to call that link. */
  demo?: string;
  demoLabel?: string;
  startDate: string;
  endDate: string;
  notes: string;
  category: 'Distributed Systems' | 'Systems & Storage' | 'Security & Networking' | 'Web Apps' | 'OOP & Simulation';
}

export const PROJECTS: Project[] = [
  {
    id: 'tickr',
    line: 'red',
    name: 'TICKR',
    tagline: '12-Service Trading & Market-Simulation Platform',
    summary:
      '12-service trading platform in Go, C++20 and Next.js with one matching worker per instrument, fixed-point int64 arithmetic, and an immutable double-entry PostgreSQL ledger.',
    description:
      'Engineered a 12-service trading and market-simulation platform with a single-writer actor matching engine, snapshot and ordered command-log crash recovery, fixed-point int64 arithmetic, and an immutable double-entry PostgreSQL ledger.',
    stack: ['Go', 'C++20', 'Next.js', 'PostgreSQL', 'MongoDB', 'Kafka', 'RabbitMQ', 'Redis', 'gRPC', 'Docker', 'Kubernetes'],
    features: [
      'Single-writer actor matching engine with snapshot & ordered command-log crash recovery and fixed-point int64 arithmetic',
      'Immutable double-entry PostgreSQL ledger with deadlock-free sorted FOR UPDATE balance reservations',
      '15 Kafka topics, with orders and trades published through transactional outboxes and settled by idempotent consumers',
      'Publisher-confirmed RabbitMQ workers with dead-letter queue (DLQ) redrive pipelines',
      'Simulated NSE and US exchanges with 16 stocks and six market scenarios',
      'C++20 analytics service with technical indicators, risk metrics and strategy backtests, stored in MongoDB',
      'Prometheus, Grafana and Jaeger monitoring, with load, crash-recovery and ledger-integrity checks',
    ],
    metrics: [
      { label: 'Architecture', value: '12 Services', detail: '11 in Go, 1 in C++20' },
      { label: 'Event Mesh', value: '15 Topics', detail: 'Key-sharded Kafka' },
      { label: 'Matching Core', value: '3.8 µs', detail: 'Per order in memory, before the database commit' },
      { label: 'Reliability', value: 'DLQ + Outbox', detail: 'SHA-256 idempotency' },
    ],
    architecture: [
      {
        title: '1. Sorted Reservations',
        detail: 'Deadlock-free sorted FOR UPDATE locks reserve funds with SHA-256 idempotency keys.',
      },
      {
        title: '2. Single-Writer Actor',
        detail: 'One worker per instrument handles orders strictly in sequence, with int64 fixed-point math.',
      },
      {
        title: '3. Command Log & Ledger',
        detail: 'Ordered command-log + snapshots enable crash recovery alongside an immutable double-entry ledger.',
      },
      {
        title: '4. Kafka & RabbitMQ Mesh',
        detail: 'Outboxes publish orders and trades to Kafka for settlement, while RabbitMQ workers handle notifications and portfolio snapshots.',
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
      'Developed an 8-service BNPL platform with a 15-rule credit scoring system, double-entry ledger, idempotent transactions, and transactional outbox across 5 databases. Implemented EMI conversion, retroactive interest, and late fee calculations.',
    stack: ['Go', 'PostgreSQL', 'Kafka', 'Redis', 'Docker'],
    features: [
      '8-service microservice architecture spanning 5 isolated PostgreSQL databases',
      '15-rule credit scoring engine with EMI conversion, retroactive interest, and late fee calculations',
      'Crash-safe funding: a recovery worker finishes half-done loans, and ledger keys stop any payout happening twice',
      'Append-only double-entry ledger, with events relayed to Kafka through a transactional outbox',
      'Shop requests signed with HMAC-SHA256 and protected against replay',
      'Operations dashboard with live metrics, an order inspector, clock controls and fault injection',
      '16-check verifier that reconciles loans, payments and the ledger across databases',
    ],
    metrics: [
      { label: 'Architecture', value: '8 Services', detail: 'Across 5 databases' },
      { label: 'p99 Latency', value: '94.7 ms', detail: 'Application call, 460-order local run' },
      { label: 'Verifier', value: '16 Checks', detail: 'Across the databases' },
      { label: 'Credit Engine', value: '15 Rules', detail: 'Double-entry ledger' },
    ],
    architecture: [
      {
        title: '1. Idempotent API & Scoring',
        detail: 'Signed requests pass replay and idempotency checks, then a 15-rule scorecard decides and prices the offer.',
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
        detail: 'Loan events feed the operations dashboard, and missed payments and defaults are reported to the simulated credit bureau.',
      },
    ],
    github: 'https://github.com/ricky16x/deferra',
    startDate: '2026',
    endDate: '2026',
    notes: 'Local load run: 20 simulated shops, 460 orders in 12 s, 94.7 ms p99 on the application call, zero errors.',
    category: 'Distributed Systems',
  },
  {
    id: 'verdis-go',
    line: 'green',
    name: 'Verdis-Go',
    tagline: 'Redis-Compatible In-Memory Data Store',
    summary: 'Golang implementation of a Redis-compatible in-memory data store using the RESP protocol & Pub/Sub.',
    description:
      'Built a Redis-compatible in-memory data store in Go from scratch, implementing the RESP protocol, Pub/Sub, and 40+ commands across strings, lists, hashes, and sets. It serves 84.7K GET req/s and 82.4K SET req/s with 50 clients, using only the Go standard library.',
    stack: ['Go', 'TCP / RESP Protocol', 'Pub/Sub', 'AOF & RDB', 'Replication'],
    features: [
      'RESP protocol parser & serializer supporting 40+ commands across strings, lists, hashes, sets, and Pub/Sub',
      'Goroutine-per-client concurrency model with 16-way sharded, fine-grained locking (72–77K req/s @ 500 clients)',
      'AOF command logging with background compaction, plus RDB snapshots, at about 4% of SET throughput by default',
      'Master-replica replication with full and partial resynchronization via replication backlog',
    ],
    metrics: [
      { label: 'GET Throughput', value: '84.7K req/s', detail: '50-client benchmark' },
      { label: 'SET Throughput', value: '82.4K req/s', detail: '50-client benchmark' },
      { label: 'Pipelined SET', value: '969K req/s', detail: '16 commands per batch' },
      { label: 'Persistence Cost', value: '~4%', detail: 'AOF, synced every second' },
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
    tagline: 'Encrypted Multi-Room Chat over TCP',
    summary: 'Real-time chat server and client in C++17, encrypted on the wire with a separate key for every room.',
    description:
      'A real-time multi-room chat server and client in C++17, built as a Computer Networks course project. Traffic is protected with X25519 key exchange, HKDF-SHA256 key derivation and AES-256-GCM. The server is a trusted relay that holds the room keys, so this is encryption in transit, not end-to-end.',
    stack: ['C++17', 'POSIX Sockets', 'OpenSSL', 'X25519', 'AES-256-GCM'],
    features: [
      'X25519 ephemeral key exchange, with HKDF-SHA256 deriving a control key for each connection',
      'AES-256-GCM authenticated encryption with AAD-bound per-room and per-session keys',
      'Multithreaded server (accept thread + worker-per-client) with dynamic room management',
      'Encrypted message history replay over a custom length-prefixed binary framing protocol',
    ],
    metrics: [
      { label: 'Key Exchange', value: 'X25519', detail: 'Elliptic-curve DH' },
      { label: 'KDF', value: 'HKDF-SHA256', detail: 'Key per connection' },
      { label: 'Cipher', value: 'AES-256-GCM', detail: 'AAD-bound AEAD' },
      { label: 'Transport', value: 'Binary TCP', detail: 'Worker-per-client' },
    ],
    architecture: [
      {
        title: '1. Handshake & Key Exchange',
        detail: 'Client and server negotiate ephemeral X25519 public keys over TCP to establish a shared secret.',
      },
      {
        title: '2. Session & Room Keys',
        detail: 'HKDF-SHA256 derives a control key for each connection, which carries a random 256-bit key for each room.',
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
    id: 'four-by-six',
    line: 'teal',
    name: 'Four by Six',
    tagline: 'Portrait Photo Cropper That Runs in Your Browser',
    summary: 'Turns any photo, even a sideways HEIC, into a 4:6 portrait JPEG under 2 MB. Nothing is uploaded.',
    description:
      'Drop in a photo and get a 4:6 portrait, ready to print or send. It crops the photo, keeps it under 2 MB and downloads it, all inside the browser, so the photo never leaves your device.',
    stack: ['TypeScript', 'Vite', 'CSS', 'Web Worker', 'WebAssembly', 'Vitest', 'GitHub Actions'],
    features: [
      'Finds the real format from the file’s bytes, not its name',
      'Opens HEIC in any browser: the decoder loads in a Web Worker, and only when the browser can’t do it',
      'Turns a sideways photo once, by letting the decoder do it. Applying the EXIF tag as well could turn it twice',
      'Shrinks large photos to 4096 px in the worker, then shuts it down to free the memory',
      'Lowers quality first and pixels last, and always stays under 2 MB',
      'Drag, pinch, zoom, rotate and keyboard controls',
      '39 unit tests, and 21 test files checked in Chromium, Firefox and WebKit',
    ],
    metrics: [
      { label: 'Output', value: '< 2 MB', detail: 'JPEG, up to 1200 × 1800' },
      { label: 'Uploads', value: '0', detail: 'It all runs in the browser' },
      { label: 'Large Photo', value: '5–7 s', detail: '13 MB, 48 MP sideways HEIC on my computer' },
      { label: 'Unit Tests', value: '39', detail: 'Plus checks in 3 browsers' },
    ],
    architecture: [
      {
        title: '1. Identify',
        detail: 'The first bytes say what the file really is. Names and types are often wrong for HEIC.',
      },
      {
        title: '2. Decode',
        detail: 'The browser’s own decoder goes first. If it can’t open a HEIC, a Web Worker loads libheif, compiled to WebAssembly.',
      },
      {
        title: '3. Crop',
        detail: 'It takes the largest 4:6 area and keeps more of the top of tall photos, where heads usually are. It doesn’t look for faces, so you can move it.',
      },
      {
        title: '4. Compress',
        detail: 'Quality drops step by step until the file is under 2 MB. Pixels are only reduced if that isn’t enough.',
      },
    ],
    github: 'https://github.com/ricky16x/portrait-crop',
    demo: 'https://ricky16x.github.io/portrait-crop/',
    demoLabel: 'Open the app',
    startDate: '2026',
    endDate: '2026',
    notes: 'Live on GitHub Pages, with no backend and no UI framework.',
    category: 'Web Apps',
  },
  {
    id: 'pesky-birds',
    line: 'orange',
    name: 'Pesky Birds',
    tagline: 'Slingshot Physics Game in Java',
    summary: 'An Angry Birds-style physics game in Java, with three levels, breakable structures and saved progress.',
    description:
      'An Angry Birds-style game made with LibGDX and Box2D for an Advanced Programming course. Drag the slingshot, follow the predicted path and knock down wood, ice and rock structures to clear the pigs.',
    stack: ['Java', 'LibGDX', 'Box2D', 'Gradle', 'OOP'],
    features: [
      'Slingshot launches with a predicted flight path',
      'Three birds, three sizes of pig, and structures of wood, ice and rock',
      'Collision damage scaled by impact speed, so structures break apart',
      'Three levels that unlock in order, with scoring, pause and resume, and win and lose screens',
      'Saved games, so a level can be picked up later',
    ],
    metrics: [
      { label: 'Physics Engine', value: 'Box2D', detail: 'Rigid-body collisions' },
      { label: 'Framework', value: 'LibGDX', detail: 'Desktop Java' },
      { label: 'Levels', value: '3', detail: 'Unlocked in order' },
      { label: 'Materials', value: '3', detail: 'Wood, ice and rock' },
    ],
    architecture: [
      {
        title: '1. Shared Base Classes',
        detail: 'Red, Chuck and Bomb extend Birds. Pigs and solid objects follow the same pattern.',
      },
      {
        title: '2. Contact Listener',
        detail: 'A Box2D contact listener turns impact speed into damage and queues broken bodies for removal.',
      },
      {
        title: '3. Screens & Saves',
        detail: 'Each screen handles one part of the game, and serialized state brings a saved level back.',
      },
    ],
    github: 'https://github.com/ricky16x/AngryBirds',
    startDate: '2024',
    endDate: '2024',
    notes: 'Advanced Programming course project, autumn 2024.',
    category: 'OOP & Simulation',
  },
  {
    id: 'samosa-game',
    line: 'yellow',
    name: 'Samosa Run',
    tagline: 'Pixel-Art Delivery Game Set in Delhi',
    summary: 'Dodge autos, cows and baraats from Uttam Nagar to India Gate, and deliver while the samosas are hot.',
    description:
      'An endless three-lane runner through Delhi. Your heat bar is your life: it cools all the time, drops when you crash, and warms up with chai and deliveries. Written in TypeScript with no game engine and no framework.',
    stack: ['TypeScript', 'HTML5 Canvas', 'CSS', 'Web Audio', 'Vite', 'Go', 'Vercel'],
    features: [
      'Six Delhi stops and ten kinds of traffic, from DTC buses to wrong-side e-rickshaws',
      'Traffic is checked before it appears, so there is always a way through',
      'Missions that pay samosas, which buy rides in the garage',
      'Every in-game sprite is drawn in code, and all music and sound is generated in the browser',
      'Touch and keyboard controls, plus a short guided first ride',
      'Leaderboard function in Go, with scores kept on your device when no shared store is connected',
    ],
    metrics: [
      { label: 'Route', value: '6 Stops', detail: 'Uttam Nagar to India Gate' },
      { label: 'Hazards', value: '10', detail: 'Cows and baraats included' },
      { label: 'Audio Files', value: '0', detail: 'All sound is generated' },
      { label: 'Frameworks', value: '0', detail: 'Plain TypeScript' },
    ],
    architecture: [
      {
        title: '1. Game Loop',
        detail: 'Each frame moves the road, reads touch or keys and draws the scene on a canvas.',
      },
      {
        title: '2. Fair Traffic',
        detail: 'Before a vehicle appears, the game looks for a clear route from the rider’s lane past everything on the road.',
      },
      {
        title: '3. Code-Drawn Art & Sound',
        detail: 'Sprites are pixel art written in code, and Web Audio plays the music and effects.',
      },
      {
        title: '4. Go Leaderboard',
        detail: 'A small Go function on Vercel checks each score and can save it to Redis.',
      },
    ],
    github: 'https://github.com/ricky16x/samosa-game',
    demo: 'https://delhi-exe.vercel.app',
    demoLabel: 'Play it',
    startDate: '2026',
    endDate: '2026',
    notes: 'Playable in the browser on phones and laptops.',
    category: 'OOP & Simulation',
  },
];

export interface SmallWork {
  name: string;
  detail: string;
  status: string;
  url: string;
}

/** Changes sent to projects other people run. Their status and link are read live from GitHub, never written here. */
export const OPEN_SOURCE: { name: string; detail: string; repo: string }[] = [
  {
    name: 'BleachBit',
    detail:
      'The Linux AppImage would not open on Ubuntu 24.04 and Mint 22. My fix rebuilds it on a compatible base, shows the real error, and tests that the window opens.',
    repo: 'bleachbit/bleachbit',
  },
  {
    name: 'JustDeleteMe',
    detail: 'Added and corrected account-deletion instructions in a public directory, including the NordVPN, Surfshark and ProtonVPN entries.',
    repo: 'jdm-contrib/jdm',
  },
];

/** Fixes worth reading about on the Open source page. The status of each is read live, never written here. */
export const FIXES: { pull: string; issue: string; figure: 'glibc' | 'receiver' | 'sizes' | 'history'; reporter: 'me' | 'someone else'; about: string; broken: string; fix: string }[] = [
  {
    pull: 'https://github.com/bleachbit/bleachbit/pull/2575',
    issue: 'https://github.com/bleachbit/bleachbit/issues/2568',
    figure: 'glibc',
    reporter: 'someone else',
    about: 'System cleaner for Windows and Linux',
    broken: 'The Linux AppImage would not open its window on Ubuntu 24.04 or Mint 22, and the error it gave blamed the wrong thing.',
    fix: 'Built it on Ubuntu 24.04, so its libraries load there. It now shows the real error, and the build fails if the window can’t open.',
  },
  {
    pull: 'https://github.com/pgmoneta/pgmoneta/pull/1995',
    issue: 'https://github.com/pgmoneta/pgmoneta/issues/1993',
    figure: 'receiver',
    reporter: 'me',
    about: 'Backup and restore for PostgreSQL',
    broken: 'If the process receiving the write-ahead log was killed, it never restarted. The status still said it was streaming while the database’s disk filled up.',
    fix: 'Clears the dead process’s ID, so the next timer run starts a new receiver. A new test kills the receiver and waits for it to come back.',
  },
  {
    pull: 'https://github.com/pgmoneta/pgmoneta/pull/2061',
    issue: 'https://github.com/pgmoneta/pgmoneta/issues/2060',
    figure: 'sizes',
    reporter: 'me',
    about: 'Backup and restore for PostgreSQL',
    broken: 'A backup size metric went negative, or to zero, above 2 GB. A 64-bit size was being written as a 32-bit number.',
    fix: 'Writes signed 64-bit values. Signed, because the difference is negative when a backup shrinks.',
  },
  {
    pull: 'https://github.com/kalil0321/reverse-api-engineer/pull/219',
    issue: 'https://github.com/kalil0321/reverse-api-engineer/issues/218',
    figure: 'history',
    reporter: 'me',
    about: 'Turns a website into a typed API client',
    broken: 'A damaged history file was silently overwritten, two sessions could erase each other’s runs, and a failed follow-up threw away finished work.',
    fix: 'Sets the damaged file aside, merges what other sessions saved, and keeps the last finished result. Each fix has a regression test.',
  },
];

/** What each project is, for the open source timeline. A project missing here just shows its owner. */
export const REPO_NOTES: Record<string, string> = {
  'bleachbit/bleachbit': 'System cleaner for Windows and Linux',
  'pgmoneta/pgmoneta': 'Backup and restore for PostgreSQL',
  'kalil0321/reverse-api-engineer': 'Turns a website into a typed API client',
  'ClearURLs/Rules': 'Rules that strip tracking from links',
  'blueman-project/blueman': 'Bluetooth manager for Linux',
  'ente/ente': 'End-to-end encrypted cloud',
  'mailvelope/mailvelope': 'OpenPGP encryption for webmail',
  'jdm-contrib/jdm': 'Direct links to delete your accounts',
  'vmonaco/kloak': 'Hides the way you type',
  'KevCui/animepahe-dl': 'Command-line video downloader',
  'nathom/streamrip': 'Scriptable music downloader',
  'techlore/VPN-reviews': 'Community-driven VPN reviews',
  'iv-org/invidious': 'Alternative front end to YouTube',
  'NamelessDevelopers/EliminaBot': 'Discord bot that tidies up after bots',
};

/** Operating Systems course assignments. */
export const COURSEWORK: SmallWork[] = [
  {
    name: 'Unix shell',
    detail: 'Runs commands, pipes and background jobs, and reports each command’s process ID and run time.',
    status: 'C',
    url: 'https://github.com/ricky16x/CShell-OS',
  },
  {
    name: 'Lazy ELF loader',
    detail: 'Runs 32-bit programs and loads each 4 KB page only when a segmentation fault shows it’s needed.',
    status: 'C',
    url: 'https://github.com/ricky16x/SimpleSmartLoader',
  },
  {
    name: 'Parallel-for library',
    detail: 'Splits one- and two-dimensional loops across Pthreads, with the loop body passed as a C++ lambda.',
    status: 'C++',
    url: 'https://github.com/ricky16x/SimpleMultiThreader',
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
  /** How often the detector is right with each signal, as a percentage. */
  comparison?: { name: string; accuracy: number }[];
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
    badge: 'Android Malware Analysis',
    summary:
      'Studied how Android malware behaves by running it on real phones, from rebuilding the testbed to combining system call, network and Binder data in one detector.',
    highlights: [
      'Re-engineered the COMEX testbed into independent runners on shared network storage, because one frozen phone could stall the rest and traces of about 291 MB per app kept filling the disks. It has now run 104,416 apps on real devices.',
      'Built a six-stage pipeline that turns Perfetto traces into graphs of which process called which, restoring names that the kernel cuts at 15 characters. Also fixed packet parsing that was corrupting HTTP features from Android captures.',
      'Trained an MLP on system calls from every process an app starts (106K+ TF-IDF features, 19.5K samples), reaching 82.7% accuracy. On the 72K-app benchmark, combining all three signals reaches 96%.',
    ],
    stack: ['Python', 'Perfetto', 'Binder IPC', 'strace', 'Zeek', 'TF-IDF', 'XGBoost', 'NFS'],
    metrics: [
      { label: 'App Runs', value: '104K+', detail: '81% lasted the full 60 seconds' },
      { label: 'Real Devices', value: '11', detail: 'COMEX testbed' },
      { label: 'Malware Detection', value: '96%', detail: 'Accuracy, 72K-app benchmark' },
      { label: 'Family Accuracy', value: '84%', detail: 'Across 30 malware families' },
    ],
    comparison: [
      { name: 'System calls', accuracy: 89 },
      { name: 'Network traffic', accuracy: 92 },
      { name: 'Calls between apps', accuracy: 92 },
      { name: 'All three', accuracy: 96 },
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

/** Only what shows up in my repositories, the internship or the research. */
export const SKILL_GROUPS: SkillGroup[] = [
  { category: 'Languages', items: ['Go', 'C++', 'TypeScript', 'Java', 'Python', 'C', 'SQL'] },
  { category: 'Backend', items: ['gRPC', 'REST APIs', 'WebSockets', 'Spring Boot', 'FastAPI'] },
  { category: 'Data', items: ['PostgreSQL', 'Redis', 'MongoDB', 'Kafka', 'RabbitMQ'] },
  { category: 'Systems', items: ['TCP sockets', 'Redis protocol', 'Pub/Sub', 'Replication', 'Persistence', 'OpenSSL', 'WebAssembly'] },
  { category: 'Frontend', items: ['React', 'Next.js', 'Tailwind CSS', 'Vite', 'Canvas'] },
  { category: 'Games', items: ['LibGDX', 'Box2D', 'Web Audio'] },
  { category: 'Running it', items: ['Docker', 'Kubernetes', 'GitHub Actions', 'Prometheus', 'Grafana', 'OpenTelemetry', 'Linux', 'Git'] },
  { category: 'Machine learning', items: ['PyTorch', 'scikit-learn', 'XGBoost'] },
];

/** What each piece of work used. Every item is one of the skills above. */
export const SKILL_USES: { name: string; line: LineColor; items: string[] }[] = [
  {
    name: 'TICKR',
    line: 'red',
    items: [
      'Go', 'C++', 'TypeScript', 'Python', 'SQL', 'gRPC', 'REST APIs', 'WebSockets', 'PostgreSQL', 'Redis', 'MongoDB', 'Kafka', 'RabbitMQ',
      'React', 'Next.js', 'Docker', 'Kubernetes', 'GitHub Actions', 'Prometheus', 'Grafana', 'OpenTelemetry', 'Git',
    ],
  },
  {
    name: 'Deferra',
    line: 'blue',
    items: ['Go', 'TypeScript', 'SQL', 'REST APIs', 'WebSockets', 'PostgreSQL', 'Redis', 'Kafka', 'Docker', 'GitHub Actions', 'Git'],
  },
  { name: 'Verdis-Go', line: 'green', items: ['Go', 'TCP sockets', 'Redis protocol', 'Pub/Sub', 'Replication', 'Persistence', 'Linux', 'Git'] },
  { name: 'CipherChat', line: 'violet', items: ['C++', 'TCP sockets', 'OpenSSL', 'Linux', 'Git'] },
  { name: 'Four by Six', line: 'teal', items: ['TypeScript', 'WebAssembly', 'Vite', 'Canvas', 'GitHub Actions', 'Git'] },
  { name: 'Samosa Run', line: 'yellow', items: ['TypeScript', 'Go', 'Vite', 'Canvas', 'Web Audio', 'Git'] },
  { name: 'Pesky Birds', line: 'orange', items: ['Java', 'LibGDX', 'Box2D', 'Git'] },
  { name: 'This site', line: 'home', items: ['TypeScript', 'React', 'Tailwind CSS', 'Vite', 'Canvas', 'Web Audio', 'GitHub Actions', 'Git'] },
  { name: 'Internship', line: 'green', items: ['Java', 'SQL', 'Spring Boot', 'REST APIs', 'PostgreSQL', 'Git'] },
  { name: 'Research', line: 'violet', items: ['Python', 'XGBoost', 'Linux'] },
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
    title: 'JEE Main 2023',
    metric: 'AIR 11,214',
    badge: '99.05 Percentile',
    detail: 'All India Rank 11,214 among over 1 million candidates.',
  },
  {
    title: 'JEE Advanced 2023',
    metric: 'AIR 11,800',
    badge: 'National Rank',
    detail: 'All India Rank 11,800 among engineering aspirants across India.',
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
  { command: 'achievements', description: 'Display LeetCode rating & exam ranks' },
  { command: 'contact', description: 'Show email, phone, GitHub, and LinkedIn' },
  { command: 'github', description: 'Open GitHub profile' },
  { command: 'linkedin', description: 'Open LinkedIn profile' },
  { command: 'resume', description: 'Open RounakDeyResume.pdf' },
  { command: 'neofetch', description: 'Display system-style profile summary' },
  { command: 'fortune', description: 'Print a backend engineering proverb' },
  { command: 'play <game>', description: 'Play one of the six hangar games' },
  { command: 'fact', description: 'Print an aviation story with a software moral' },
  { command: 'weather <city>', description: 'Live weather anywhere (near you if left blank)' },
  { command: 'radio <text>', description: 'Spell something in the radio alphabet' },
  { command: 'squawk <code>', description: 'Look up a transponder code (e.g. squawk 7600)' },
  { command: 'ip', description: 'Your IP address, network and where it seems to be' },
  { command: 'whois <ip>', description: 'Who an IP address belongs to (e.g. whois 1.1.1.1)' },
  { command: 'ping', description: 'Round trips to the edge server sending you this site' },
  { command: 'traceroute', description: 'The route this page took to reach you' },
  { command: 'ipcalc <cidr>', description: 'Work out a subnet (e.g. ipcalc 10.0.4.77/26)' },
  { command: 'theme <name>', description: 'Switch theme: day | night | monsoon | marigold' },
  { command: 'sudo hire-me', description: 'Run hiring readiness check' },
  { command: 'copy', description: 'Copy contact card to clipboard' },
  { command: 'meow', description: 'Meet the portfolio cat' },
  { command: 'cd <page>', description: 'Navigate: overview | projects | open-source | experience | about | hangar' },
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
    `✓ ${lc.title} ${lc.metric} (${lc.badge}) • ${ACHIEVEMENTS[1].title} (${ACHIEVEMENTS[1].metric})`,
    `Reach out: ${getEmail()} | ${getPhone()}`,
  ];
}
