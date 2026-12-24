import { memo, useState } from 'react'
import {
  Activity,
  Cpu,
  Database,
  Download,
  ExternalLink,
  FolderOpen,
  Globe,
  HardDrive,
  Maximize2,
  Minimize2,
  Network,
  Radio,
  Shield,
  Terminal,
} from 'lucide-react'
import type { MonitorTab, WorkstationData } from '../data/workstations'
import { GitHubIcon } from './BrandIcons'
import {
  FounderDossierPanel,
  HyleWidget,
  JarvisTelemetryWidget,
  MakerWidget,
  Mark8Widget,
  ReactorGridWidget,
} from './MonitorWidgets'
import { playHudSfx } from '../utils/sound'

interface MonitorScreenProps {
  station: WorkstationData
  isFocused: boolean
  is2DMode?: boolean
  sfxEnabled: boolean
  onFocus: () => void
  onResetOverview?: () => void
}

const TABS: MonitorTab[] = ['Overview', 'Architecture', 'Tech Stack']

const STATION_META: Record<
  WorkstationData['id'],
  {
    topCode: string
    addrHeader: string
    centerHeader: string
    alertLabel: string
    alertSub: string
    rows: [string, string, string][]
    ipBadge: string
    bookRows: [string, string][]
  }
> = {
  maker: {
    topCode: '209.054 - 10⁻⁷ MM [CAD-B-REP]',
    addrHeader: 'SOLID_TOPOLOGY_TREE',
    centerHeader: 'SPRINGREP_MANIFOLD // VER 12',
    alertLabel: 'GRPO RL // MANIFOLD ACTIVE',
    alertSub: 'TEXT2CAD EXECUTION REWARD',
    ipBadge: '10⁻⁷.MM.CAD',
    bookRows: [
      ['01_WHISPER.STT', 'LIVE'],
      ['02_PYTORCH.CAD', 'GRPO'],
      ['03_SPRINGREP.B', 'ACTIVE'],
      ['04_RAPIER3D.SIM', '60FPS'],
      ['05_KOKORO.TTS', 'SYNC'],
    ],
    rows: [
      ['VERTEX TOLERANCE', '1.0E-7 MM', '0.99%'],
      ['RIGID BODY STEP', '16.6 MS', '60HZ'],
      ['ONNX HAND POSE', 'INT8 QUANT', '0.84%'],
      ['EXPORT KERNEL', 'STEP / STL', 'WATER'],
    ],
  },
  reactorgrid: {
    topCode: '209.054 - 205.579.265.287 [ECI-5]',
    addrHeader: 'ISOLATED_NAMESPACES',
    centerHeader: 'SANDBOX_DHCP_ISOLATION',
    alertLabel: 'SECCOMP-BPF // JAIL ENFORCED',
    alertSub: 'UNTRUSTED SYSCALL INTERCEPT',
    ipBadge: '192.47.112.210',
    bookRows: [
      ['192.168.0.0/28', 'PID.NS'],
      ['192.168.0.8/28', 'NET.NS'],
      ['10.199.1.0/24', 'SECCOMP'],
      ['10.199.2.0/24', 'CGRP.V2'],
      ['10.199.5.0/24', 'TEARDN'],
    ],
    rows: [
      ['CONTAINER TEARDOWN', '< 120 MS', '0.84%'],
      ['SYSCALL FILTER', 'BPF ALLOW', '0 LEAK'],
      ['TOKIO POOL', 'ASYNC GRPC', '3.91%'],
      ['LANG RUNTIMES', 'CPP/PY/RS', 'READY'],
    ],
  },
  jarvis: {
    topCode: '00:81:00 11112 // LINEAR REGRESSION.V12',
    addrHeader: 'LOCAL_CONTEXT_BUS',
    centerHeader: 'MISTRALRS_CORE // HARIX R&D',
    alertLabel: 'LOCAL-ONLY // ZERO API BILL',
    alertSub: 'MISTRALRS VLM + RMCP ACTIVE',
    ipBadge: 'CGPA.9.78/10',
    bookRows: [
      ['DEV_PROFILE', 'HARISH'],
      ['INSTITUTION', 'SRM IST'],
      ['MODEL_BUS', 'RMCP'],
      ['VLM_ENGINE', 'MISTRAL'],
      ['VOICE_LOOP', 'WHISPER'],
    ],
    rows: [
      ['INFERENCE COST', '$0 / LOCAL', '100%'],
      ['HUD ENGINE', 'WGPU+EGUI', '60HZ'],
      ['TOOL BRIDGE', 'MCP RMCP', 'SYNC'],
      ['NEURAL VOICE', 'KOKORO+WSP', 'LIVE'],
    ],
  },
  mark8: {
    topCode: '602.136 - 702.577.135.988 [ISA-8]',
    addrHeader: 'MICROCODE_ROM_BANK',
    centerHeader: 'VON_NEUMANN_ALU // 8-BIT',
    alertLabel: 'OPCODES // Z/C/N BUS SYNC',
    alertSub: 'TWO-PASS BACKPATCH ACTIVE',
    ipBadge: '0x0C.ACC.BUS',
    bookRows: [
      ['0x00_LDA_IMM', 'FETCH'],
      ['0x02_ADD_ALU', 'EXEC'],
      ['0x03_PUSH_STK', 'ACTIVE'],
      ['0x04_SUB_ZFN', 'Z=0x1'],
      ['0x06_JZ_JMP', 'BRANCH'],
    ],
    rows: [
      ['ACCUMULATOR', '0x0C (12)', 'READY'],
      ['STACK PTR', '0xFF / FE', 'ALIGN'],
      ['OPCODE SET', '16 INSTR', 'EXACT'],
      ['CYCLE EMULATOR', 'C / RUST', '1.00X'],
    ],
  },
  hyle: {
    topCode: '814.205 - TiDB.VEC.100MS [R3F-3D]',
    addrHeader: 'SEMANTIC_INDEX_BOOK',
    centerHeader: 'SUBNETS_V.02 // 3D SPHERE',
    alertLabel: 'TiDB SERVERLESS // ONLINE',
    alertSub: 'COSINE K-NN RETRIEVAL <100MS',
    ipBadge: 'HYLE.VERCEL',
    bookRows: [
      ['VEC_CLUSTER', '0.98'],
      ['COSINE_SIM', '0.94'],
      ['TIDB_INDEX', 'ACTIVE'],
      ['EMBED_ENC', '0.91'],
      ['SPHERE_3D', '0.89'],
    ],
    rows: [
      ['VECTOR ENGINE', 'TIDB CLOUD', '9.84%'],
      ['SIMILARITY', 'COSINE K-NN', '<90MS'],
      ['FRONTEND 3D', 'R3F / THREE', '60FPS'],
      ['PRODUCTION', 'VERCEL APP', 'LIVE'],
    ],
  },
}

function CenterDiagnosticGraphic({ id }: { id: WorkstationData['id'] }) {
  if (id === 'jarvis') {
    // Signature J.A.R.V.I.S. thoracic skeleton / arc-reactor scan from d263b98e.jpg
    return (
      <svg viewBox="0 0 280 200" className="h-full w-full">
        <g stroke="#22d3ee" strokeOpacity="0.28" strokeWidth="1" fill="none">
          <path d="M90,26 Q140,14 190,26 L216,66 L212,155 L68,155 L64,66 Z" />
          <path d="M94,58 Q140,48 186,58 M90,74 Q140,64 190,74 M94,90 Q140,80 186,90 M102,106 Q140,98 178,106" />
          <line x1="140" y1="22" x2="140" y2="180" strokeDasharray="3 3" />
          <line x1="20" y1="92" x2="260" y2="92" stroke="#38bdf8" strokeOpacity="0.2" />
        </g>
        <g className="animate-hud-cw">
          <circle cx="140" cy="92" r="48" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="18 8 6 8" />
          <circle cx="140" cy="92" r="38" fill="none" stroke="#ef4444" strokeWidth="4" strokeDasharray="24 14" strokeOpacity="0.85" />
        </g>
        <g className="animate-hud-ccw">
          <circle cx="140" cy="92" r="26" fill="none" stroke="#a5f3fc" strokeWidth="2.5" strokeDasharray="12 6" />
          <circle cx="140" cy="92" r="14" fill="rgba(34,211,238,0.22)" stroke="#f87171" strokeWidth="1.5" />
        </g>
        <line x1="55" y1="54" x2="106" y2="78" stroke="#e0f2fe" strokeWidth="1" />
        <rect x="26" y="46" width="38" height="10" fill="#0e4a5e" stroke="#67e8f9" strokeWidth="0.7" />
        <text x="45" y="53.5" textAnchor="middle" fill="#ecfeff" fontSize="6" fontFamily="monospace">
          CORE.MK2
        </text>
        <line x1="178" y1="78" x2="225" y2="48" stroke="#e0f2fe" strokeWidth="1" />
        <rect x="215" y="40" width="46" height="10" fill="#0e4a5e" stroke="#67e8f9" strokeWidth="0.7" />
        <text x="238" y="47.5" textAnchor="middle" fill="#ecfeff" fontSize="6" fontFamily="monospace">
          INT4 VLM
        </text>
      </svg>
    )
  }

  if (id === 'reactorgrid') {
    // 4b5c0767.jpg stacked subnet telemetry + live syscall throughput bars
    return (
      <svg viewBox="0 0 280 200" className="h-full w-full">
        {[0, 1, 2, 3, 4].map((i) => {
          const y = 22 + i * 33
          const isHighlight = i === 2
          return (
            <g key={i}>
              <rect
                x="14"
                y={y}
                width="252"
                height="24"
                fill={isHighlight ? 'rgba(220,38,38,0.45)' : 'rgba(6,36,52,0.75)'}
                stroke={isHighlight ? '#f87171' : '#0ea5e9'}
                strokeOpacity={isHighlight ? 0.9 : 0.45}
                strokeWidth="1"
              />
              <rect x="20" y={y + 6} width="12" height="12" fill={isHighlight ? '#fca5a5' : '#22d3ee'} fillOpacity="0.8" />
              <rect x="42" y={y + 8} width={110 + (i % 3) * 28} height="3" fill="#bae6fd" fillOpacity="0.65" />
              <rect x="42" y={y + 14} width={70 + (i % 2) * 45} height="2" fill="#38bdf8" fillOpacity="0.45" />
              <text x="256" y={y + 15} textAnchor="end" fill="#e0f2fe" fontSize="7" fontFamily="monospace">
                {isHighlight ? 'BPF:ACTIVE' : `NS.0${i + 1}:OK`}
              </text>
            </g>
          )
        })}
        <path
          d="M20,186 L65,172 L110,180 L160,162 L210,174 L260,155"
          fill="none"
          stroke="#67e8f9"
          strokeWidth="1.5"
        />
      </svg>
    )
  }

  if (id === 'maker') {
    // Rotating parametric B-Rep wireframe schematic
    return (
      <svg viewBox="0 0 280 200" className="h-full w-full">
        <line x1="20" y1="100" x2="260" y2="100" stroke="#164e63" strokeDasharray="4 3" />
        <line x1="140" y1="12" x2="140" y2="188" stroke="#164e63" strokeDasharray="4 3" />
        <g className="animate-hud-cw">
          <circle cx="140" cy="100" r="68" fill="none" stroke="#22d3ee" strokeOpacity="0.45" strokeDasharray="10 6" />
          <polygon points="82,62 198,62 214,100 176,144 102,144 66,100" fill="none" stroke="#67e8f9" strokeWidth="1.8" />
          <polygon points="104,76 176,76 186,100 162,126 116,126 94,100" fill="none" stroke="#f87171" strokeWidth="1.2" />
          <line x1="82" y1="62" x2="104" y2="76" stroke="#22d3ee" />
          <line x1="198" y1="62" x2="176" y2="76" stroke="#22d3ee" />
          <line x1="176" y1="144" x2="162" y2="126" stroke="#22d3ee" />
          <line x1="102" y1="144" x2="116" y2="126" stroke="#22d3ee" />
        </g>
        <g className="animate-hud-ccw">
          <circle cx="140" cy="100" r="32" fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="16 8" />
        </g>
        <text x="16" y="24" fill="#a5f3fc" fontSize="8" fontFamily="monospace">
          B-REP TOL: 1.0e-7MM
        </text>
        <text x="264" y="186" textAnchor="end" fill="#fbbf24" fontSize="8" fontFamily="monospace">
          RAPIER3D // 60HZ
        </text>
      </svg>
    )
  }

  if (id === 'mark8') {
    // 8-Bit ALU Bus & Logic Signal Waveforms (d263b98e top-right + ALU block)
    return (
      <svg viewBox="0 0 280 200" className="h-full w-full">
        <rect x="88" y="42" width="104" height="82" fill="rgba(14,74,94,0.4)" stroke="#67e8f9" strokeWidth="1.5" />
        <text x="140" y="68" textAnchor="middle" fill="#ecfeff" fontSize="11" fontWeight="bold" fontFamily="monospace">
          ALU-8B
        </text>
        <text x="140" y="88" textAnchor="middle" fill="#67e8f9" fontSize="8" fontFamily="monospace">
          ACC 0x0C // SP 0xFE
        </text>
        <text x="140" y="106" textAnchor="middle" fill="#fbbf24" fontSize="8" fontFamily="monospace">
          FLAGS [Z:0 C:0 N:0]
        </text>
        {[0, 1, 2, 3].map((b) => (
          <g key={b}>
            <line x1="18" y1={52 + b * 20} x2="88" y2={52 + b * 20} stroke="#22d3ee" strokeWidth="1.5" />
            <line x1="192" y1={52 + b * 20} x2="262" y2={52 + b * 20} stroke={b === 1 ? '#ef4444' : '#38bdf8'} strokeWidth="1.5" />
          </g>
        ))}
        <polyline
          points="16,176 42,176 42,148 76,148 76,176 112,176 112,148 156,148 156,176 196,176 196,148 232,148 232,176 264,176"
          fill="none"
          stroke="#67e8f9"
          strokeWidth="1.6"
        />
      </svg>
    )
  }

  // Hyle 3D Knowledge & Global Semantic Vector Mesh (4b5c0767 lower globe/polyhedron look)
  return (
    <svg viewBox="0 0 280 200" className="h-full w-full">
      <ellipse cx="140" cy="95" rx="95" ry="52" fill="rgba(8,51,68,0.35)" stroke="#22d3ee" strokeOpacity="0.4" />
      <ellipse cx="140" cy="95" rx="45" ry="52" fill="none" stroke="#22d3ee" strokeOpacity="0.3" />
      <line x1="45" y1="95" x2="235" y2="95" stroke="#22d3ee" strokeOpacity="0.3" />
      <g stroke="#38bdf8" strokeWidth="1.2">
        <line x1="140" y1="95" x2="72" y2="68" />
        <line x1="140" y1="95" x2="206" y2="62" />
        <line x1="140" y1="95" x2="90" y2="128" />
        <line x1="140" y1="95" x2="194" y2="128" />
      </g>
      {[
        [140, 95, '#ef4444', 7],
        [72, 68, '#67e8f9', 5],
        [206, 62, '#67e8f9', 5],
        [90, 128, '#fbbf24', 5],
        [194, 128, '#67e8f9', 5],
      ].map(([cx, cy, fill, r], i) => (
        <circle key={i} cx={cx as number} cy={cy as number} r={r as number} fill={fill as string} stroke="#ecfeff" strokeWidth="1.2" />
      ))}
      <text x="140" y="176" textAnchor="middle" fill="#a5f3fc" fontSize="8" fontFamily="monospace">
        TIDB VECTOR K-NN // COSINE CLUSTER MESH
      </text>
    </svg>
  )
}

function ProjectObjectiveAnim({ id }: { id: WorkstationData['id'] }) {
  if (id === 'maker') {
    return (
      <div className="relative flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-cyan-300/20 bg-cyan-950/30">
        <div className="animate-hud-scan pointer-events-none absolute inset-x-0 top-0 h-px bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
        <svg viewBox="0 0 80 50" className="h-10 w-16">
          <g className="animate-hud-cw">
            <polygon points="40,8 60,18 60,34 40,42 20,34 20,18" fill="none" stroke="#67e8f9" strokeWidth="1.4" />
            <line x1="40" y1="8" x2="40" y2="42" stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="1" />
          </g>
          <circle cx="40" cy="25" r="5" className="animate-hud-breathe" fill="#67e8f9" fillOpacity="0.28" stroke="#a5f3fc" strokeWidth="1" />
        </svg>
      </div>
    )
  }
  if (id === 'reactorgrid') {
    return (
      <div className="relative flex h-14 w-24 shrink-0 items-center justify-center rounded-xl border border-emerald-300/20 bg-emerald-950/25">
        <svg viewBox="0 0 84 44" className="h-10 w-20">
          <line x1="18" y1="22" x2="66" y2="22" stroke="#34d399" strokeWidth="1.5" strokeDasharray="4 4" className="animate-hud-flow" />
          {[16, 42, 68].map((cx, i) => (
            <g key={cx} className={i === 1 ? 'animate-hud-breathe' : ''}>
              <rect x={cx - 8} y="12" width="16" height="20" rx="3" fill="rgba(16,185,129,0.14)" stroke="#6ee7b7" strokeWidth="1.2" />
              <circle cx={cx} cy="22" r="2.2" fill="#a7f3d0" />
            </g>
          ))}
        </svg>
      </div>
    )
  }
  if (id === 'jarvis') {
    return (
      <div className="relative flex h-14 w-24 shrink-0 items-center justify-center rounded-xl border border-sky-300/25 bg-sky-950/30">
        <svg viewBox="0 0 60 60" className="h-12 w-12">
          <g className="animate-hud-cw">
            <circle cx="30" cy="30" r="21" fill="none" stroke="#38bdf8" strokeWidth="1.3" strokeDasharray="9 5" />
          </g>
          <g className="animate-hud-ccw">
            <circle cx="30" cy="30" r="14" fill="none" stroke="#a5f3fc" strokeWidth="2" strokeDasharray="6 4" />
          </g>
          <circle cx="30" cy="30" r="6" className="animate-hud-breathe" fill="#bae6fd" fillOpacity="0.8" />
        </svg>
      </div>
    )
  }
  if (id === 'mark8') {
    return (
      <div className="relative flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-300/20 bg-amber-950/20">
        <svg viewBox="0 0 110 40" className="h-9 w-24">
          <path
            className="animate-hud-wave"
            d="M0,28 L12,28 L12,12 L24,12 L24,28 L36,28 L36,12 L48,12 L48,28 L60,28 L60,12 L72,12 L72,28 L84,28 L84,12 L96,12 L96,28 L108,28 L108,12 L120,12"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.8"
          />
        </svg>
      </div>
    )
  }
  return (
    <div className="relative flex h-14 w-24 shrink-0 items-center justify-center rounded-xl border border-indigo-300/20 bg-indigo-950/25">
      <svg viewBox="0 0 84 48" className="h-10 w-20">
        <line x1="42" y1="24" x2="18" y2="14" stroke="#67e8f9" strokeOpacity="0.5" strokeWidth="1" />
        <line x1="42" y1="24" x2="66" y2="13" stroke="#67e8f9" strokeOpacity="0.5" strokeWidth="1" />
        <line x1="42" y1="24" x2="22" y2="36" stroke="#818cf8" strokeOpacity="0.5" strokeWidth="1" />
        <line x1="42" y1="24" x2="64" y2="37" stroke="#67e8f9" strokeOpacity="0.5" strokeWidth="1" />
        <g className="animate-hud-breathe">
          <circle cx="42" cy="24" r="5" fill="#67e8f9" />
        </g>
        <circle cx="18" cy="14" r="3" fill="#a5b4fc" />
        <circle cx="66" cy="13" r="3" fill="#bae6fd" />
        <circle cx="22" cy="36" r="2.8" fill="#818cf8" />
        <circle cx="64" cy="37" r="3.2" fill="#34d399" />
      </svg>
    </div>
  )
}

export const MonitorScreen = memo(function MonitorScreen({
  station,
  isFocused,
  is2DMode = false,
  sfxEnabled,
  onFocus,
  onResetOverview,
}: MonitorScreenProps) {
  const [activeTab, setActiveTab] = useState<MonitorTab>('Overview')
  const [selectedBookIdx, setSelectedBookIdx] = useState(2)
  const [showFounderModal, setShowFounderModal] = useState(false)
  const interactive = isFocused || is2DMode
  const meta = STATION_META[station.id]

  if (!interactive) {
    // Rich Full-Template Stark Engineering HUD Visible Directly on All 5 Glass Monitors!
    return (
      <div
        onClick={onFocus}
        className="holo-screen holo-idle blueprint-grid relative flex h-full w-full cursor-pointer flex-col overflow-hidden text-cyan-50 select-none"
      >
        <div className="holo-scanlines pointer-events-none absolute inset-0 opacity-60" />

        {/* Corner Crosshair Framing Ticks */}
        <span className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-cyan-300" />
        <span className="pointer-events-none absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-cyan-300" />
        <span className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-cyan-300" />
        <span className="pointer-events-none absolute right-0 bottom-0 h-3 w-3 border-r-2 border-b-2 border-cyan-300" />

        {/* Top Stark Telemetry Header Bar */}
        <header className="relative z-10 flex items-center justify-between border-b border-cyan-400/50 bg-[#072a3a]/40 px-5 py-2.5">
          <div className="flex items-center gap-3">
            <FolderOpen className="h-5 w-5 text-cyan-300" />
            <span className="font-mono text-sm font-bold tracking-widest text-cyan-100">
              {station.code} // {station.shortName.toUpperCase()}
            </span>
            <span className="bg-cyan-500/20 px-2.5 py-0.5 font-mono text-xs text-cyan-100">
              {meta.topCode}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="text-cyan-200/85">MON. 02 09</span>
            <span className="border border-cyan-300/60 bg-cyan-500/25 px-3 py-1 text-xs font-bold tracking-wider text-white">
              INSPECT
            </span>
          </div>
        </header>

        {/* 3-Column Stark Template Content */}
        <div className="relative z-10 grid flex-1 grid-cols-12 gap-3.5 p-4">
          {/* Left Pane: Address / Module Directory */}
          <div className="hud-pane col-span-3 flex flex-col">
            <div className="hud-header-strip px-3 py-2 font-mono text-xs font-bold tracking-wider text-white uppercase">
              {meta.addrHeader}
            </div>
            <div className="flex-1 space-y-1.5 p-2.5 font-mono text-sm">
              {meta.bookRows.map(([k, v], i) => (
                <div
                  key={k}
                  className={`flex items-center justify-between border px-2.5 py-2 ${
                    i === 2
                      ? 'border-amber-400/75 bg-[#a16207]/55 font-bold text-amber-100'
                      : 'border-cyan-500/25 bg-[#041824]/35 text-cyan-100/95'
                  }`}
                >
                  <span className="truncate">{k}</span>
                  <span className="text-xs opacity-90">{v}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-cyan-500/30 bg-[#03121b]/45 px-3 py-2.5 font-mono text-xs text-cyan-200">
              <div className="text-[11px] text-cyan-300/75">ACTIVE SUBNET ID</div>
              <div className="text-sm font-bold tracking-wide text-white">{meta.ipBadge}</div>
            </div>
          </div>

          {/* Center Pane: Custom Project Holographic Schematic */}
          <div className="hud-pane col-span-5 flex flex-col">
            <div className="hud-header-strip flex items-center justify-between px-3.5 py-2 font-mono text-xs font-bold tracking-wider text-white">
              <span>{meta.centerHeader}</span>
              <span className="text-cyan-200">{station.badge}</span>
            </div>
            <div className="flex-1 p-2">
              <CenterDiagnosticGraphic id={station.id} />
            </div>
            <div className="border-t border-cyan-500/30 bg-[#03121b]/45 px-3.5 py-2">
              <div className="truncate text-base font-bold tracking-wide text-white uppercase">
                {station.subtitle}
              </div>
            </div>
          </div>

          {/* Right Pane: Crimson Callout Alert Banner + Telemetry Diagnostics Matrix */}
          <div className="col-span-4 flex flex-col gap-3">
            <div className="hud-alert-banner px-3.5 py-3">
              <div className="font-mono text-sm font-bold tracking-wider text-white uppercase">
                ! {meta.alertLabel}
              </div>
              <div className="mt-0.5 font-mono text-xs text-red-100/95">
                {meta.alertSub}
              </div>
            </div>

            <div className="hud-pane flex flex-1 flex-col">
              <div className="hud-header-strip px-3 py-2 font-mono text-xs font-bold tracking-wider text-white">
                SYSTEM_RECOGNITION // SPEC BUS
              </div>
              <div className="flex-1 space-y-1.5 p-2.5 font-mono text-xs">
                {meta.rows.map(([label, val, pct]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between border border-cyan-500/20 bg-[#03131e]/35 px-3 py-2"
                  >
                    <span className="truncate text-cyan-200/85">{label}</span>
                    <span className="text-sm font-bold text-white">{val}</span>
                    <span className="text-cyan-300">{pct}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Micro HUD Toolbar Strip */}
        <footer className="relative z-10 flex items-center justify-between border-t border-cyan-400/45 bg-[#031018]/45 px-5 py-2 font-mono text-xs text-cyan-200/90">
          <div className="flex items-center gap-4">
            <Cpu className="h-3.5 w-3.5" />
            <Activity className="h-3.5 w-3.5" />
            <HardDrive className="h-3.5 w-3.5" />
            <Network className="h-3.5 w-3.5" />
            <Radio className="h-3.5 w-3.5" />
            <span>{station.overviewMetric}</span>
          </div>
          <span>VER 6.0 // HARIX LABS</span>
        </footer>
      </div>
    )
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-cyan-300/22 bg-gradient-to-br from-[#061826]/92 via-[#030e17]/94 to-[#02080e]/96 text-cyan-50 shadow-[0_28px_90px_rgba(0,0,0,0.78)] backdrop-blur-xl select-none"
    >
      {/* Top luminous gradient hairline */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/80 to-transparent" />

      {/* Minimal Futuristic Header */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-300 shadow-[0_0_10px_#67e8f9]" />
          <span className="font-mono text-[10px] tracking-[0.2em] text-cyan-300/85 uppercase">
            {station.code}
          </span>
          <span className="h-3 w-px bg-white/15" />
          <span className="truncate text-sm font-semibold tracking-tight text-white sm:text-base">
            {station.shortName}
          </span>
          <span className="hidden rounded-full border border-emerald-400/30 bg-emerald-400/12 px-2 py-0.5 font-mono text-[9.5px] tracking-wider text-emerald-200 sm:inline-block">
            {station.badge}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {station.id === 'jarvis' && (
            <a
              href="/HarishNerallaResume.pdf"
              download="Harish_Neralla_Resume.pdf"
              onClick={() => playHudSfx('focus', sfxEnabled)}
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 font-mono text-[11px] font-bold tracking-wider text-slate-950 shadow-[0_0_24px_rgba(103,232,249,0.4)] transition-transform hover:scale-[1.03] hover:bg-cyan-100 sm:px-5 sm:py-2 sm:text-xs"
            >
              <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> DOWNLOAD RESUME
            </a>
          )}
          {station.liveUrl && (
            <a
              href={station.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-cyan-300/25 bg-cyan-400/12 px-3 py-1 font-mono text-[10px] font-medium text-cyan-100 transition-colors hover:bg-cyan-400/22"
            >
              LIVE <ExternalLink className="h-3 w-3" />
            </a>
          )}
          <a
            href={station.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 font-mono text-[10px] font-medium text-white/80 transition-colors hover:bg-white/12 hover:text-white"
          >
            <GitHubIcon className="h-3 w-3" /> CODE
          </a>
          {is2DMode ? (
            <button
              type="button"
              onClick={onFocus}
              className="inline-flex items-center gap-1 rounded-full bg-cyan-400/20 px-3 py-1 font-mono text-[10px] font-medium text-cyan-100 hover:bg-cyan-400/32"
            >
              <Maximize2 className="h-3 w-3" /> FOCUS
            </button>
          ) : (
            onResetOverview && (
              <button
                type="button"
                onClick={onResetOverview}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-[10px] font-medium text-white/90 hover:bg-white/20"
              >
                <Minimize2 className="h-3 w-3" /> CLOSE
              </button>
            )
          )}
        </div>
      </header>

      {/* Project Objective Hero Strip with Custom Micro-Animation */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/8 bg-white/[0.025] px-4 py-3 sm:flex-nowrap sm:px-6">
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[9.5px] tracking-[0.2em] text-cyan-300/75 uppercase">
            Project Objective
          </div>
          <p className="mt-1 text-xs leading-snug font-medium text-white/92 sm:text-[13.5px]">
            {station.objective}
          </p>
          {station.id === 'jarvis' && (
            <a
              href="/HarishNerallaResume.pdf"
              download="Harish_Neralla_Resume.pdf"
              onClick={() => playHudSfx('focus', sfxEnabled)}
              className="mt-2.5 inline-flex items-center gap-2 rounded-lg border border-cyan-300/50 bg-cyan-400/18 px-3.5 py-1.5 font-mono text-[10.5px] font-bold tracking-wider text-white transition-colors hover:bg-cyan-400/30"
            >
              <Download className="h-3.5 w-3.5 text-cyan-200" /> HARISH_NERALLA_RESUME.PDF · DOWNLOAD
            </a>
          )}
        </div>
        <ProjectObjectiveAnim id={station.id} />
      </div>

      {/* Minimal Underline Tab Strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-4 sm:px-6">
        <div className="flex items-center gap-4 overflow-x-auto">
          {TABS.map((tab) => {
            const active = !showFounderModal && activeTab === tab
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  playHudSfx('tick', sfxEnabled)
                  setShowFounderModal(false)
                  setActiveTab(tab)
                }}
                className={`border-b-2 py-2.5 font-mono text-[10.5px] tracking-widest uppercase transition-colors ${
                  active
                    ? 'border-cyan-300 text-white'
                    : 'border-transparent text-white/45 hover:text-white/80'
                }`}
              >
                {tab}
              </button>
            )
          })}
          {station.id === 'jarvis' && (
            <button
              type="button"
              onClick={() => {
                playHudSfx('focus', sfxEnabled)
                setShowFounderModal((prev) => !prev)
              }}
              className={`border-b-2 py-2.5 font-mono text-[10.5px] tracking-widest uppercase transition-colors ${
                showFounderModal
                  ? 'border-amber-300 text-amber-200'
                  : 'border-transparent text-amber-200/55 hover:text-amber-200'
              }`}
            >
              Founder
            </button>
          )}
        </div>

        <span className="hidden font-mono text-[10px] text-white/45 md:inline">{station.overviewMetric}</span>
      </div>

      {/* Responsive Minimal Console Body */}
      <div className="holo-scroll relative z-10 flex-1 overflow-y-auto p-4 sm:p-6">
        {showFounderModal ? (
          <FounderDossierPanel sfxEnabled={sfxEnabled} />
        ) : activeTab === 'Overview' ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            {/* Left Minimal Directory */}
            <div className="flex flex-col gap-3 md:col-span-4">
              <div className="font-mono text-[10px] tracking-[0.16em] text-white/40 uppercase">
                {meta.addrHeader}
              </div>
              <div className="divide-y divide-white/8 rounded-xl border border-white/10 bg-white/[0.02] font-mono text-[11px]">
                {meta.bookRows.map(([k, v], i) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      playHudSfx('tick', sfxEnabled)
                      setSelectedBookIdx(i)
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left transition-colors ${
                      selectedBookIdx === i
                        ? 'bg-cyan-400/12 text-cyan-100'
                        : 'text-white/65 hover:bg-white/[0.04] hover:text-white'
                    }`}
                  >
                    <span className="truncate pr-2">{k}</span>
                    <span className="text-[9.5px] tracking-wider text-cyan-300/75">{v}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-white/60">
                {station.overview}
              </p>
            </div>

            {/* Right Interactive Module & Key Metrics */}
            <div className="flex flex-col gap-4 md:col-span-8">
              <div className="flex items-center justify-between rounded-xl border border-cyan-300/18 bg-cyan-400/[0.05] px-3.5 py-2">
                <span className="font-mono text-[10.5px] font-medium tracking-wider text-cyan-100 uppercase">
                  {meta.alertLabel}
                </span>
                <span className="hidden font-mono text-[10px] text-cyan-200/60 sm:inline">{meta.alertSub}</span>
              </div>

              {station.id === 'maker' && <MakerWidget sfxEnabled={sfxEnabled} />}
              {station.id === 'reactorgrid' && <ReactorGridWidget sfxEnabled={sfxEnabled} />}
              {station.id === 'jarvis' && <JarvisTelemetryWidget />}
              {station.id === 'mark8' && <Mark8Widget sfxEnabled={sfxEnabled} />}
              {station.id === 'hyle' && <HyleWidget sfxEnabled={sfxEnabled} />}

              <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3 font-mono sm:grid-cols-4">
                {station.specs.map((spec) => (
                  <div key={spec.label} className="min-w-0">
                    <div className="truncate text-[9.5px] tracking-wider text-white/40 uppercase">{spec.label}</div>
                    <div className="mt-0.5 truncate text-xs font-semibold text-white/95">{spec.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : activeTab === 'Architecture' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {station.architecture.layers.map((layer) => (
                <div
                  key={layer.step}
                  className="rounded-xl border border-white/10 bg-white/[0.025] p-3.5"
                >
                  <div className="font-mono text-[10px] tracking-widest text-cyan-300/80 uppercase">
                    {layer.step} · {layer.module}
                  </div>
                  <div className="mt-1.5 text-xs leading-relaxed text-white/75">
                    {layer.detail}
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-cyan-300/18 bg-cyan-400/[0.05] px-4 py-2.5 font-mono text-[11px] text-cyan-100/90">
              {station.architecture.boundaryNote}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {station.stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-white/14 bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] text-white/85"
                >
                  {tech}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4 font-mono sm:grid-cols-4">
              {station.specs.map((spec) => (
                <div key={spec.label}>
                  <div className="text-[9.5px] tracking-wider text-white/40 uppercase">{spec.label}</div>
                  <div className="mt-1 text-xs font-semibold text-white">{spec.value}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Minimal Micro Footer */}
      <footer className="relative z-10 flex items-center justify-between border-t border-white/8 px-4 py-2 font-mono text-[9.5px] tracking-wider text-white/40 sm:px-6">
        <div className="flex items-center gap-3">
          <Terminal className="h-3 w-3" />
          <Shield className="h-3 w-3" />
          <Database className="h-3 w-3" />
          <Globe className="h-3 w-3" />
          <span>{meta.ipBadge}</span>
        </div>
        <span>HARIX · {station.code}</span>
      </footer>
    </div>
  )
})
