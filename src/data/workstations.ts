export type MonitorTab = 'Overview' | 'Architecture' | 'Tech Stack'

export interface WorkstationData {
  index: number
  id: 'maker' | 'reactorgrid' | 'jarvis' | 'mark8' | 'hyle'
  code: string
  shortName: string
  badge: 'FLAGSHIP' | 'PRODUCTION' | 'ACTIVE' | 'ARCHITECTURE' | 'LIVE'
  subtitle: string
  objective: string
  title: string
  overviewMetric: string
  stack: string[]
  overview: string
  architecture: {
    layers: { step: string; module: string; detail: string }[]
    boundaryNote: string
  }
  specs: { label: string; value: string }[]
  githubUrl: string
  liveUrl?: string
}

export const WORKSTATIONS: WorkstationData[] = [
  {
    index: 0,
    id: 'maker',
    code: 'DESK-01',
    shortName: 'M.A.K.E.R.',
    badge: 'FLAGSHIP',
    subtitle: 'Voice-Driven Parametric 3D CAD & Webcam Physics Studio',
    objective: 'Turn spoken ideas into watertight 3D CAD solids testable with webcam hand-tracked physics.',
    title: 'M.A.K.E.R. // Voice-Driven Parametric 3D CAD & Webcam Physics Studio',
    overviewMetric: '10⁻⁷ mm B-Rep • 60 FPS Rapier3D',
    stack: [
      'PyTorch',
      'Rust',
      'ONNX Runtime',
      'springrep',
      'Rapier3D',
      'wgpu',
      'Whisper',
      'Kokoro TTS',
    ],
    overview:
      'Autoregressive Text2CAD Transformer trained in PyTorch with execution-guided GRPO RL rewards; local whisper-rs + Kokoro voice control driving Rust’s springrep B-Rep kernel for watertight .step/.stl solids; 60 FPS wgpu + Rapier3D rigid-body simulator driven by quantized ONNX webcam 3D hand tracking.',
    architecture: {
      layers: [
        {
          step: '01',
          module: 'whisper-rs + Kokoro TTS',
          detail: 'Local voice-to-spec capture & spoken engineering feedback loop.',
        },
        {
          step: '02',
          module: 'PyTorch Text2CAD + GRPO',
          detail: 'Autoregressive sketch-and-extrude token synthesis with geometric RL rewards.',
        },
        {
          step: '03',
          module: 'springrep B-Rep Kernel',
          detail: 'Watertight manifold solid evaluation & .step/.stl export at 10⁻⁷ mm.',
        },
        {
          step: '04',
          module: 'wgpu + Rapier3D + ONNX',
          detail: '60 FPS rigid-body simulation controlled via webcam 3D hand pose.',
        },
      ],
      boundaryNote:
        'Execution-guided GRPO rewards penalize non-manifold B-Rep geometry directly during RL fine-tuning.',
    },
    specs: [
      { label: 'Geometric Tolerance', value: '10⁻⁷ mm' },
      { label: 'Physics Simulation', value: '60 FPS Rapier3D' },
      { label: 'RL Alignment', value: 'GRPO Execution Reward' },
      { label: 'Export Formats', value: 'Watertight .STEP / .STL' },
    ],
    githubUrl: 'https://github.com/HarishNeralla2006/MAKER',
  },
  {
    index: 1,
    id: 'reactorgrid',
    code: 'DESK-02',
    shortName: 'ReactorGrid',
    badge: 'PRODUCTION',
    subtitle: 'Isolated Code Execution Sandbox for AI Agents & Online Judges',
    objective: 'Run untrusted AI-generated and user code safely inside sub-120ms isolated Linux sandboxes.',
    title: 'ReactorGrid // Isolated Code Execution Sandbox for AI Agents & Judges',
    overviewMetric: 'seccomp-BPF • <120ms Teardown',
    stack: [
      'Rust',
      'Tokio',
      'Linux Namespaces',
      'cgroups v2',
      'seccomp',
      'Axum',
      'gRPC',
    ],
    overview:
      'Deterministic execution sandbox in Rust safely compiling and evaluating untrusted LLM-generated and user-submitted C++, Python, and Rust code via Linux namespaces, cgroups v2, seccomp syscall filters, and an async Tokio + gRPC worker pool.',
    architecture: {
      layers: [
        {
          step: '01',
          module: 'Axum / gRPC Gateway',
          detail: 'High-throughput multi-language submission ingress & streaming verdicts.',
        },
        {
          step: '02',
          module: 'Tokio Worker Pool',
          detail: 'Async cell scheduler managing ephemeral sandbox lifecycles.',
        },
        {
          step: '03',
          module: 'Namespaces + cgroups v2',
          detail: 'PID, NET, MNT, USER isolation with hard CPU/RSS memory caps.',
        },
        {
          step: '04',
          module: 'seccomp-BPF Filter',
          detail: 'Kernel syscall allowlist enforcing deterministic <120ms teardown.',
        },
      ],
      boundaryNote:
        'Zero-VM kernel isolation built for autonomous RL code verification & competitive online judges.',
    },
    specs: [
      { label: 'Kernel Isolation', value: 'PID / NET / MNT NS' },
      { label: 'Syscall Policy', value: 'seccomp BPF Enforced' },
      { label: 'Container Teardown', value: '< 120 ms' },
      { label: 'Supported Runtimes', value: 'C++ / Python / Rust' },
    ],
    githubUrl: 'https://github.com/HarishNeralla2006/ReactorGrid',
  },
  {
    index: 2,
    id: 'jarvis',
    code: 'DESK-03',
    shortName: 'J.A.R.V.I.S.',
    badge: 'ACTIVE',
    subtitle: 'Spatial Desktop HUD, Local Multimodal Agent & Founder Dossier',
    objective: 'Deliver a zero-API-bill local multimodal voice assistant with unified desktop HUD & tool control.',
    title: 'J.A.R.V.I.S. // Spatial Desktop HUD & Local Multimodal AI Agent',
    overviewMetric: '100% Local VLM • CGPA 9.78/10',
    stack: [
      'Rust',
      'wgpu',
      'egui',
      'mistralrs',
      'rmcp',
      'whisper-rs',
      'Kokoro TTS',
    ],
    overview:
      '100% local zero-cost spatial desktop HUD and voice co-pilot in Rust integrating quantized mistralrs VLM inference and rmcp (Model Context Protocol) tool orchestration for real-time screen-aware engineering assistance.',
    architecture: {
      layers: [
        {
          step: '01',
          module: 'Screen + whisper-rs Input',
          detail: 'Low-latency frame capture paired with local voice transcription.',
        },
        {
          step: '02',
          module: 'mistralrs VLM Runtime',
          detail: 'Quantized local vision-language inference with zero cloud API cost.',
        },
        {
          step: '03',
          module: 'rmcp Tool Orchestrator',
          detail: 'Model Context Protocol actions for terminal diagnostics & OS automation.',
        },
        {
          step: '04',
          module: 'wgpu + egui + Kokoro',
          detail: 'Hardware-accelerated translucent HUD overlay & neural TTS response.',
        },
      ],
      boundaryNote:
        '100% offline execution graph — zero API latency, zero token cost, full OS context awareness.',
    },
    specs: [
      { label: 'Inference Cost', value: '$0 / 100% Local' },
      { label: 'Overlay Engine', value: 'wgpu + egui' },
      { label: 'Tool Bus', value: 'rmcp (MCP)' },
      { label: 'Vision-Language', value: 'Quantized mistralrs' },
    ],
    githubUrl: 'https://github.com/HarishNeralla2006/JARVIS',
  },
  {
    index: 3,
    id: 'mark8',
    code: 'DESK-04',
    shortName: 'Mark-8',
    badge: 'ARCHITECTURE',
    subtitle: '8-Bit Microprocessor, Two-Pass Assembler & Cycle Emulator',
    objective: 'Design, assemble, and cycle-emulate a complete 8-bit Von Neumann CPU and instruction set from scratch.',
    title: 'Mark-8 // 8-Bit Microprocessor, Two-Pass Assembler & Emulator',
    overviewMetric: '16-Instruction ISA • Cycle-Exact',
    stack: [
      'C',
      'Rust',
      'Digital Logic',
      'Custom 16-Instruction ISA',
      'Assembly',
    ],
    overview:
      '8-bit Von Neumann processor with a custom 16-instruction ISA, multi-function ALU, status flags, hardwired control unit, two-pass symbol-resolving assembler, and cycle-accurate emulator.',
    architecture: {
      layers: [
        {
          step: '01',
          module: 'Assembly Source',
          detail: 'Custom 16-instruction mnemonics, labels, and immediate operands.',
        },
        {
          step: '02',
          module: 'Two-Pass Assembler',
          detail: 'Symbol-table resolution & label backpatching into 8-bit opcodes.',
        },
        {
          step: '03',
          module: 'Control Unit & ALU',
          detail: 'Fetch-Decode-Execute T-states, ACC arithmetic & Z/C/N flag updates.',
        },
        {
          step: '04',
          module: 'Bus & Register Probe',
          detail: 'Live inspection of ACC, PC, SP, status flags, and RAM bus.',
        },
      ],
      boundaryNote:
        'Deterministic hardware-software stack engineered from digital logic gates to assembler toolchain.',
    },
    specs: [
      { label: 'Bus Width', value: '8-Bit Von Neumann' },
      { label: 'ISA Opcodes', value: '16 Instructions' },
      { label: 'Assembler', value: 'Two-Pass Backpatch' },
      { label: 'Emulation', value: 'Cycle-Accurate C/Rust' },
    ],
    githubUrl: 'https://github.com/HarishNeralla2006/Mark-8',
  },
  {
    index: 4,
    id: 'hyle',
    code: 'DESK-05',
    shortName: 'Hyle',
    badge: 'LIVE',
    subtitle: '3D Knowledge Discovery & Dense Semantic Search Platform',
    objective: 'Map and explore semantic similarity neighborhoods in 3D space with sub-100ms vector search.',
    title: 'Hyle // 3D Knowledge Discovery & Semantic Search Platform',
    overviewMetric: 'TiDB Vector • hyle.vercel.app',
    stack: [
      'Next.js',
      'TypeScript',
      'Three.js',
      'React Three Fiber',
      'Transformers',
      'TiDB',
    ],
    overview:
      'Interactive 3D knowledge explorer featuring collision-aware spherical node layout, hierarchical topic expansion, and dense vector search powered by Transformer embeddings and TiDB Serverless.',
    architecture: {
      layers: [
        {
          step: '01',
          module: 'Next.js + Firebase Auth',
          detail: 'Authenticated query interface and persistent user knowledge workspaces.',
        },
        {
          step: '02',
          module: 'Transformer Embeddings',
          detail: 'Dense semantic encoding with multi-alias concept normalization.',
        },
        {
          step: '03',
          module: 'TiDB Serverless Vector',
          detail: 'Cosine similarity K-NN indexing for sub-100ms topic retrieval.',
        },
        {
          step: '04',
          module: 'Three.js / R3F Graph',
          detail: 'Collision-aware spherical layout with hierarchical branch expansion.',
        },
      ],
      boundaryNote:
        'Live production deployment combining dense vector retrieval with spatial 3D topic exploration.',
    },
    specs: [
      { label: 'Vector Engine', value: 'TiDB Serverless' },
      { label: 'Similarity Metric', value: 'Cosine Dense' },
      { label: '3D Graph Layout', value: 'Collision-Aware Sphere' },
      { label: 'Deployment', value: 'hyle.vercel.app' },
    ],
    githubUrl: 'https://github.com/HarishNeralla2006/Hyle',
    liveUrl: 'https://hyle.vercel.app',
  },
]

export const FOUNDER_DOSSIER = {
  name: 'Harish Neralla',
  role: 'Founder & Principal Systems Architect — Harix Industries',
  education:
    'B.Tech Computer Science & Engineering • SRM Institute of Science and Technology, Kattankulathur',
  cgpa: '9.78 / 10.0',
  phone: '+91-9150377936',
  coursework:
    'Data Structures & Algorithms, Operating Systems, Computer Organization & Architecture, Linear Algebra, PDEs, Probability & Statistics',
  certification: 'Stanford Online Machine Learning Specialization (3 Courses)',
  email: 'harishnerallastr@gmail.com',
  website: 'https://harixindustries.is-a.dev',
  github: 'https://github.com/HarishNeralla2006',
  linkedin: 'https://www.linkedin.com/in/harish-neralla-b8570733b',
  leetcode: 'https://leetcode.com/u/HarishNeralla2006',
  skillsMatrix: [
    {
      group: 'Languages & Algorithms',
      items: ['Python (DSA & ML)', 'Rust', 'C++ (CP)', 'C', 'Java', 'TypeScript', 'SQL'],
    },
    {
      group: 'AI / ML & RL',
      items: ['PyTorch', 'Multimodal VLMs', 'LLMs', 'Computer Vision', 'RL (PPO/GRPO)', 'LoRA/PEFT', 'INT8/FP16'],
    },
    {
      group: 'Systems & Edge',
      items: ['Namespaces', 'cgroups v2', 'seccomp', 'ONNX Runtime', 'Burn', 'mistralrs', 'rmcp', 'springrep', 'Custom ISA'],
    },
    {
      group: 'Graphics & Cloud',
      items: ['wgpu', 'Rapier3D', 'Three.js', 'Tokio', 'Axum', 'gRPC', 'FastAPI', 'Next.js', 'AWS', 'TiDB', 'PostgreSQL'],
    },
  ],
}

export type PropArtifactId =
  | 'robot-arm'
  | 'exo-gantry'
  | 'tig-welder'
  | 'server-racks'
  | 'tv-hyle'

export type InteractivePropId =
  | PropArtifactId
  | 'extinguisher'
  | 'desk-coffee'
  | 'supercar'
  | 'bench-boot'
  | 'crates-tools'
  | 'equations-board'
  | 'lounge-prop'
  | 'jukebox-hifi'

export interface StudioPropQuip {
  label: string
  funMessages: string[]
  clueStep?: 1 | 2 | 3 | 4 | 5
  clueToken?: string
  nextHint?: string
  animMode?: 'hop' | 'spin' | 'wiggle'
}

export const MISSION_CLUE_TARGETS: {
  step: 1 | 2 | 3 | 4 | 5
  token: string
  propId: InteractivePropId
  label: string
}[] = [
  { step: 1, token: 'MK2', propId: 'extinguisher', label: 'Foam Extinguisher' },
  { step: 2, token: '978', propId: 'desk-coffee', label: 'Espresso / Smoothie' },
  { step: 3, token: 'BPF', propId: 'tig-welder', label: 'TIG 265 Welder' },
  { step: 4, token: 'TIDB', propId: 'server-racks', label: '42U Compute Racks' },
  { step: 5, token: 'EIGEN', propId: 'supercar', label: 'Malibu Supercars' },
]

export const STUDIO_PROP_QUIPS: Record<InteractivePropId, StudioPropQuip> = {
  'robot-arm': {
    label: 'Big Dum-E · Kinematic CAD Cell',
    funMessages: [
      'Dum-E almost welded Harish’s espresso cup to an STM32 board—right before executing 10⁻⁷mm M.A.K.E.R. B-Rep cuts!',
      'Dum-E passes butter… and runs PyTorch GRPO reinforcement rewards at 60 FPS Rapier3D.',
    ],
    animMode: 'wiggle',
  },
  'exo-gantry': {
    label: 'Mark-II Brushed Chrome Suit',
    funMessages: [
      'Mark-II: "How’d you solve the icing problem?" Harish: "Quantized INT4 mistralrs loops & 9.78 CGPA discipline."',
      '179k Draco-compressed triangles held together by 26 braided cables and zero cloud API bills!',
    ],
    animMode: 'wiggle',
  },
  'tig-welder': {
    label: 'Precision TIG 265 · Argon Cylinder',
    funMessages: [
      '265A high-frequency arc welding—still safer than debugging raw C pointers on Harish’s 8-bit Mark-8 CPU.',
      'Warning: Green Argon tank is for shielding titanium welds, NOT refilling Dum-E’s fire extinguisher.',
    ],
    clueStep: 3,
    clueToken: 'BPF',
    nextHint: 'Clue 4 hides in the 42U Sandbox Server Racks!',
    animMode: 'wiggle',
  },
  'server-racks': {
    label: '42U Compute Cluster · ReactorGrid',
    funMessages: [
      'seccomp-BPF jails firing <120ms teardowns so rogue LLM C++ code can’t turn this lab into Ultron.',
      'ReactorGrid Linux namespaces running hotter than a Malibu sunset—zero syscalls leaked!',
    ],
    clueStep: 4,
    clueToken: 'TIDB',
    nextHint: 'Final Clue 5 waits beside the Malibu Supercars!',
    animMode: 'hop',
  },
  'tv-hyle': {
    label: 'Smart Lounge TV · Live API Broadcast',
    funMessages: [
      'Streaming 24/7 Live HLS Cinema + Anime while Hyle queries TiDB Serverless vectors in <90ms!',
    ],
  },
  extinguisher: {
    label: 'Emergency Fire Extinguisher',
    funMessages: [
      'Dum-E’s #1 Emotional Support Prop: Mandatory safety equipment whenever Tony & Harish prototype at 3 AM!',
    ],
    clueStep: 1,
    clueToken: 'MK2',
    nextHint: 'Clue 2 waits on the Command Desk Espresso / Walnut Box!',
    animMode: 'wiggle',
  },
  'desk-coffee': {
    label: 'Desk Espresso · Dark Walnut Case',
    funMessages: [
      'Rocket-Fuel Espresso (Zero chlorophyll poisoning!): Powers late-night Rust, TypeScript & 3 Courses of Stanford ML!',
    ],
    clueStep: 2,
    clueToken: '978',
    nextHint: 'Clue 3 hides on the Precision TIG 265 Welder dial!',
    animMode: 'hop',
  },
  supercar: {
    label: 'Malibu Supercar Fleet',
    funMessages: [
      'Twin-turbo horsepower for Malibu coast runs—though Harish still brags faster about C++ Competitive Programming.',
      'Headlight check clean! No Dum-E fender scratches recorded this week.',
    ],
    clueStep: 5,
    clueToken: 'EIGEN',
    nextHint: 'ALL 5 CLUES FOUND! Hit the Illuminated Table to run Time-Loop Overdrive!',
    animMode: 'hop',
  },
  'bench-boot': {
    label: 'Mark-II Flight Boot Test Rig',
    funMessages: [
      'Flight Test #04: "10% thrust? Check. Survived crash landing into a piano—still easier than Dynamic Programming."',
    ],
    animMode: 'wiggle',
  },
  'crates-tools': {
    label: 'Stark Expo Crates & Snap-On Drawer',
    funMessages: [
      'Inventory Stencil: "Howard Stark ’74 Alloy Scraps + Harish’s Spare Mechanical Keyboard Switches."',
    ],
    animMode: 'hop',
  },
  'equations-board': {
    label: 'Inverted Möbius Glass Blueprint',
    funMessages: [
      'Stark Equation Check: Eigenvalues inverted! Click the cyan Drafting Table next to launch the 3D Time Machine!',
    ],
    animMode: 'wiggle',
  },
  'lounge-prop': {
    label: 'Tony Trophy Poster & Aviation Propeller',
    funMessages: [
      'Malibu Aviation Propeller & Suit Poster: "Always keep something spinning at 60 FPS in the background."',
    ],
    animMode: 'spin',
  },
  'jukebox-hifi': {
    label: 'Wurlitzer 1015 Hi-Fi Jukebox',
    funMessages: [
      'Now Spinning: AC/DC "Shoot to Thrill" — officially endorsed for marathon Hackathon deploys!',
    ],
    animMode: 'hop',
  },
}

export interface PropArtifactDetail {
  id: PropArtifactId
  propLabel: string
  projectTitle: string
  tagline: string
  funNote: string
  highlightMetrics: { label: string; value: string }[]
  details: string
  stack: string[]
  monitorIndex?: number
  githubUrl?: string
  liveUrl?: string
}

export const PROP_ARTIFACTS: Record<PropArtifactId, PropArtifactDetail> = {
  'robot-arm': {
    id: 'robot-arm',
    propLabel: 'Machinist Cell · Dum-E, Bench Vice & Extinguisher',
    projectTitle: 'M.A.K.E.R. Kinematic CAD & B-Rep Synthesizer',
    tagline: 'Voice-Driven Parametric 3D CAD & Webcam Physics Studio',
    funNote:
      'Dum-E Log #42: Safety extinguisher sits one step away after Dum-E almost welded Harish’s vintage blowtorch to a Rapier3D joint during a reinforcement learning reward spike.',
    highlightMetrics: [
      { label: 'B-Rep Precision', value: '10⁻⁷ mm' },
      { label: 'Physics Rate', value: '60 FPS Rapier3D' },
      { label: 'Policy Learning', value: 'GRPO RL Reward' },
      { label: 'Hand Tracking', value: 'Quantized ONNX' },
    ],
    details:
      'Couples local whisper-rs STT & Kokoro TTS with a PyTorch Text2CAD Transformer fine-tuned via execution-guided GRPO RL rewards, emitting watertight .step/.stl solids via Rust’s springrep kernel.',
    stack: ['PyTorch', 'Rust', 'springrep', 'Rapier3D', 'wgpu', 'ONNX Runtime'],
    monitorIndex: 0,
    githubUrl: 'https://github.com/HarishNeralla2006/MAKER',
  },
  'exo-gantry': {
    id: 'exo-gantry',
    propLabel: 'Mark-II Chrome Chassis · Perforated Armor Turntable',
    projectTitle: 'J.A.R.V.I.S. & Mark-II Flight Architecture',
    tagline: '100% Local Spatial Co-Pilot & Mirror-Chrome Exo-Suit',
    funNote:
      'Mark-II Diagnostic: 179k Draco-compressed triangles · 0% high-altitude icing fault. Runs quantized mistralrs VLM + rmcp tool orchestration locally with $0 cloud API bills.',
    highlightMetrics: [
      { label: 'Runtime Cost', value: '$0 / Offline' },
      { label: 'VLM Engine', value: 'mistralrs (INT4)' },
      { label: 'Tool Protocol', value: 'rmcp (MCP)' },
      { label: 'HUD Pipeline', value: 'wgpu + egui' },
    ],
    details:
      'Low-latency local voice + screen-aware assistant integrating quantized mistralrs vision-language inference and rmcp tool orchestration to diagnose terminal errors and automate OS workflows.',
    stack: ['Rust', 'wgpu', 'egui', 'mistralrs', 'rmcp', 'whisper-rs'],
    monitorIndex: 2,
    githubUrl: 'https://github.com/HarishNeralla2006/JARVIS',
  },
  'tig-welder': {
    id: 'tig-welder',
    propLabel: 'Precision TIG 265, Tool Chest & Retro Multimeter',
    projectTitle: 'Mark-8 8-Bit Microprocessor & Toolchain',
    tagline: 'Custom 16-Instruction ISA, Two-Pass Assembler & Emulator',
    funNote:
      'Lab Bench Note: If an 8-bit Von Neumann CPU has only 16 opcodes and 256 bytes of RAM, at least it never suffers from node_modules bloat. Still checks voltage with the analog multimeter.',
    highlightMetrics: [
      { label: 'Architecture', value: '8-Bit Von Neumann' },
      { label: 'Instruction Set', value: '16 Opcodes' },
      { label: 'Assembler', value: '2-Pass Backpatch' },
      { label: 'Verification', value: 'Cycle-Accurate' },
    ],
    details:
      'Hardwired control-unit micro-operations, multi-function ALU with Z/C/N status flags, symbol-resolving two-pass assembler, and live RAM/register/stack bus probe built in C & Rust.',
    stack: ['C', 'Rust', 'Custom ISA', 'Digital Logic', 'Assembly'],
    monitorIndex: 3,
    githubUrl: 'https://github.com/HarishNeralla2006/Mark-8',
  },
  'server-racks': {
    id: 'server-racks',
    propLabel: '42U Compute Cluster · Back Workshop Array',
    projectTitle: 'ReactorGrid Isolated Sandbox',
    tagline: 'Kernel-Isolated Code Execution Cluster for AI Agents',
    funNote:
      'Sysadmin Secret: Built Linux namespaces + seccomp-BPF jails from scratch because running arbitrary LLM-generated C++ code bare-metal is basically inviting Dum-E into production.',
    highlightMetrics: [
      { label: 'Isolation', value: 'NS + cgroups v2' },
      { label: 'Syscall Guard', value: 'seccomp-BPF' },
      { label: 'Teardown', value: '< 120 ms' },
      { label: 'RPC Mesh', value: 'Tokio + Axum gRPC' },
    ],
    details:
      'Deterministic Rust container runtime safely compiling and benchmarking untrusted C++, Python, and Rust code under strict memory/CPU quotas for automated RL verification and online judges.',
    stack: ['Rust', 'Tokio', 'cgroups v2', 'seccomp', 'Axum', 'gRPC'],
    monitorIndex: 1,
    githubUrl: 'https://github.com/HarishNeralla2006/ReactorGrid',
  },
  'tv-hyle': {
    id: 'tv-hyle',
    propLabel: 'Malibu Living Lounge · 60" Live Broadcast TV',
    projectTitle: 'Smart Lounge TV · 24/7 Live Movies & Entertainment',
    tagline: '5 Live HLS Movie, Action, Classic Cinema & Anime Broadcast Channels',
    funNote:
      'Tap "Sit on Sofa" to watch real-time 24/7 live entertainment TV broadcasts (50 Cent Action, AMC Thrillers, ARTFLIX Classics, Aniplus Anime & Absolute Reality) via iptv-org Live API!',
    highlightMetrics: [
      { label: 'Broadcasts', value: '5 Live HLS TV' },
      { label: 'Live API', value: 'iptv-org API' },
      { label: 'Vector Project', value: 'Hyle (TiDB)' },
      { label: 'Controls', value: 'Remote / Audio' },
    ],
    details:
      'Streams live HLS broadcast feeds over Hls.js directly onto the 3D Sony lounge display alongside Harish’s Hyle 3D semantic explorer.',
    stack: ['Hls.js', 'Three.js', 'iptv-org API', 'TiDB Vector', 'VideoTexture'],
    monitorIndex: 4,
    githubUrl: 'https://github.com/HarishNeralla2006/Hyle',
    liveUrl: 'https://hyle.vercel.app',
  },
}
