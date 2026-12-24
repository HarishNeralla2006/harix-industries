import { useState } from 'react'
import {
  Check,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Mail,
  Play,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from 'lucide-react'
import { FOUNDER_DOSSIER } from '../data/workstations'
import { GitHubIcon, LinkedInIcon } from './BrandIcons'
import { playHudSfx } from '../utils/sound'

interface WidgetProps {
  sfxEnabled: boolean
}

/* 1. M.A.K.E.R. — Sharp Stark Wireframe Parametric B-Rep Preview (Zero interval React churn) */
export function MakerWidget({ sfxEnabled }: WidgetProps) {
  const [wireframeMode, setWireframeMode] = useState<'B-REP' | 'STRESS'>('B-REP')
  const strokeColor = wireframeMode === 'B-REP' ? '#67e8f9' : '#f59e0b'

  return (
    <div className="hud-pane">
      <div className="hud-header-strip flex items-center justify-between px-2.5 py-1">
        <span className="font-mono text-[10px] font-bold tracking-widest text-white uppercase">
          SPRINGREP_B-REP_CAD // {wireframeMode}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            playHudSfx('tick', sfxEnabled)
            setWireframeMode((m) => (m === 'B-REP' ? 'STRESS' : 'B-REP'))
          }}
          className="border border-cyan-300/60 bg-cyan-500/20 px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-wider text-cyan-100 uppercase hover:bg-cyan-400/35"
        >
          MODE: {wireframeMode}
        </button>
      </div>

      <div className="grid grid-cols-12 items-center gap-2.5 p-2.5">
        <div className="col-span-6 flex items-center justify-center border border-cyan-500/30 bg-[#020b12] py-1">
          <svg viewBox="0 0 190 116" className="h-24 w-full">
            <line x1="12" y1="58" x2="178" y2="58" stroke="#0e3a4d" strokeDasharray="3 3" />
            <line x1="95" y1="8" x2="95" y2="108" stroke="#0e3a4d" strokeDasharray="3 3" />
            <g className="animate-hud-cw">
              <circle cx="95" cy="58" r="46" fill="none" stroke="#164e63" strokeWidth="1" strokeDasharray="8 6" />
              <polygon
                points="55,34 135,34 146,58 118,86 68,86 44,58"
                fill="none"
                stroke={strokeColor}
                strokeWidth="1.5"
              />
              <polygon
                points="70,44 120,44 128,58 108,74 78,74 62,58"
                fill="none"
                stroke="#f87171"
                strokeWidth="1"
              />
              <line x1="55" y1="34" x2="70" y2="44" stroke={strokeColor} strokeWidth="1" />
              <line x1="135" y1="34" x2="120" y2="44" stroke={strokeColor} strokeWidth="1" />
              <line x1="118" y1="86" x2="108" y2="74" stroke={strokeColor} strokeWidth="1" />
              <line x1="68" y1="86" x2="78" y2="74" stroke={strokeColor} strokeWidth="1" />
            </g>
            <g className="animate-hud-ccw">
              <circle cx="95" cy="58" r="24" fill="none" stroke="#22d3ee" strokeWidth="1.6" strokeDasharray="16 8" />
            </g>
          </svg>
        </div>

        <div className="col-span-6 space-y-1 font-mono text-[10px]">
          <div className="flex justify-between border border-cyan-500/25 bg-[#04141e] px-2 py-1">
            <span className="text-cyan-300/65 uppercase">TOLERANCE</span>
            <span className="font-bold text-cyan-100">10⁻⁷ MM</span>
          </div>
          <div className="flex justify-between border border-cyan-500/25 bg-[#04141e] px-2 py-1">
            <span className="text-cyan-300/65 uppercase">PHYSICS</span>
            <span className="font-bold text-emerald-300">60 FPS RAPIER</span>
          </div>
          <div className="flex justify-between border border-amber-400/50 bg-[#a16207]/35 px-2 py-1">
            <span className="text-amber-200 uppercase">RL POLICY</span>
            <span className="font-bold text-amber-100">GRPO PASS</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/* 2. ReactorGrid — Kernel Isolation Telemetry & Sandbox Test */
export function ReactorGridWidget({ sfxEnabled }: WidgetProps) {
  const [status, setStatus] = useState<'RUNNING' | 'VERIFIED'>('VERIFIED')
  const [latency, setLatency] = useState(84)

  const runCheck = () => {
    playHudSfx('tick', sfxEnabled)
    setStatus('RUNNING')
    window.setTimeout(() => {
      setLatency(68 + Math.floor(Math.random() * 36))
      setStatus('VERIFIED')
    }, 420)
  }

  return (
    <div className="hud-pane">
      <div className="hud-header-strip flex items-center justify-between px-2.5 py-1">
        <span className="font-mono text-[10px] font-bold tracking-widest text-white uppercase">
          KERNEL_SANDBOX_TELEMETRY // V.04
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            runCheck()
          }}
          className="inline-flex items-center gap-1 border border-cyan-300/65 bg-cyan-500/25 px-2.5 py-0.5 font-mono text-[9.5px] font-bold text-white uppercase hover:bg-cyan-400/40"
        >
          <Play className="h-2.5 w-2.5" />
          {status === 'RUNNING' ? 'ISOLATING...' : 'RUN CHECK'}
        </button>
      </div>

      <div className="space-y-2 p-2.5">
        <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
          <div className="border border-cyan-500/25 bg-[#04141e] p-1.5">
            <div className="text-[9px] text-cyan-300/60">NAMESPACES</div>
            <div className="mt-0.5 font-bold text-cyan-100">PID/NET/MNT</div>
          </div>
          <div className="border border-cyan-500/25 bg-[#04141e] p-1.5">
            <div className="text-[9px] text-cyan-300/60">SECCOMP BPF</div>
            <div className="mt-0.5 font-bold text-emerald-300">ENFORCED</div>
          </div>
          <div className="border border-amber-400/50 bg-[#a16207]/30 p-1.5">
            <div className="text-[9px] text-amber-200/80">TEARDOWN</div>
            <div className="mt-0.5 font-bold text-amber-100">{latency} MS</div>
          </div>
        </div>

        <div className="border border-cyan-500/30 bg-[#020a10] px-2.5 py-1.5 font-mono text-[10px]">
          {status === 'RUNNING' ? (
            <span className="text-amber-300">
              &gt; unshare(CLONE_NEWPID | CLONE_NEWNET) • cgroups v2 quota...
            </span>
          ) : (
            <span className="text-cyan-200">
              &gt; [PASS] Cell isolated &amp; torn down in {latency}ms • 0 syscalls leaked
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

/* 3. J.A.R.V.I.S. — Radial Counter-Rotating Arc Reactor Telemetry */
export function JarvisTelemetryWidget() {
  return (
    <div className="hud-pane">
      <div className="hud-header-strip flex items-center justify-between px-2.5 py-1 font-mono text-[10px]">
        <span className="font-bold tracking-widest text-white uppercase">
          RADIAL_HUD // MISTRALRS + RMCP
        </span>
        <span className="bg-red-600/80 px-1.5 py-0.5 font-bold text-white">100% LOCAL</span>
      </div>
      <div className="flex items-center gap-3 p-2.5">
        <svg viewBox="0 0 80 80" className="h-14 w-14 shrink-0 border border-cyan-500/25 bg-[#020b12]">
          <circle cx="40" cy="40" r="34" fill="none" stroke="#083344" strokeWidth="1.5" />
          <circle
            cx="40"
            cy="40"
            r="27"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3"
            strokeDasharray="24 12 8 12"
            className="animate-hud-cw"
          />
          <circle
            cx="40"
            cy="40"
            r="17"
            fill="none"
            stroke="#ef4444"
            strokeWidth="2.4"
            strokeDasharray="16 9"
            className="animate-hud-ccw"
          />
          <circle cx="40" cy="40" r="4" fill="#a5f3fc" />
        </svg>

        <div className="grid flex-1 grid-cols-2 gap-1.5 font-mono text-[10px]">
          <div className="border border-cyan-500/25 bg-[#04141e] px-2 py-1">
            <span className="text-cyan-400/70">VLM:</span>{' '}
            <span className="font-bold text-cyan-100">mistralrs</span>
          </div>
          <div className="border border-cyan-500/25 bg-[#04141e] px-2 py-1">
            <span className="text-cyan-400/70">MCP:</span>{' '}
            <span className="font-bold text-emerald-300">rmcp</span>
          </div>
          <div className="border border-cyan-500/25 bg-[#04141e] px-2 py-1">
            <span className="text-cyan-400/70">STT:</span>{' '}
            <span className="font-bold text-cyan-100">whisper-rs</span>
          </div>
          <div className="border border-amber-400/50 bg-[#a16207]/30 px-2 py-1">
            <span className="text-amber-200/80">TTS:</span>{' '}
            <span className="font-bold text-amber-100">Kokoro</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function FounderDossierPanel({ sfxEnabled }: WidgetProps) {
  const [copied, setCopied] = useState(false)

  const copyEmail = async () => {
    playHudSfx('tick', sfxEnabled)
    try {
      await navigator.clipboard.writeText(FOUNDER_DOSSIER.email)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="hud-pane">
        <div className="hud-header-strip flex items-center justify-between px-2.5 py-1">
          <span className="font-mono text-[10px] font-bold tracking-widest text-white uppercase">
            ARCHITECT_DOSSIER // {FOUNDER_DOSSIER.name.toUpperCase()}
          </span>
          <span className="bg-amber-600/80 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
            CGPA {FOUNDER_DOSSIER.cgpa}
          </span>
        </div>
        <div className="p-2.5">
          <p className="text-xs text-cyan-100/90">{FOUNDER_DOSSIER.education}</p>
          <div className="mt-1.5 inline-flex items-center gap-1.5 border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] text-cyan-100">
            <ShieldCheck className="h-3 w-3 text-cyan-300" />
            {FOUNDER_DOSSIER.certification}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {FOUNDER_DOSSIER.skillsMatrix.map((group) => (
          <div key={group.group} className="hud-pane p-2">
            <div className="mb-1 border-b border-cyan-500/25 pb-0.5 font-mono text-[9.5px] font-bold text-cyan-300 uppercase">
              {group.group}
            </div>
            <div className="flex flex-wrap gap-1">
              {group.items.map((item) => (
                <span
                  key={item}
                  className="border border-cyan-500/25 bg-[#031018] px-1.5 py-0.5 font-mono text-[9px] text-cyan-100/90"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <a
          href="/HarishNerallaResume.pdf"
          download="Harish_Neralla_Resume.pdf"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1.5 rounded bg-white px-3 py-1 font-mono text-[10.5px] font-bold text-slate-950 hover:bg-cyan-100"
        >
          <Download className="h-3 w-3" /> DOWNLOAD RESUME
        </a>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            void copyEmail()
          }}
          className="inline-flex items-center gap-1.5 border border-cyan-400/60 bg-cyan-500/20 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-100 hover:bg-cyan-400/35"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-300" /> : <Mail className="h-3 w-3" />}
          <span>{copied ? 'COPIED' : FOUNDER_DOSSIER.email}</span>
          {!copied && <Copy className="h-2.5 w-2.5 opacity-80" />}
        </button>

        <a
          href={FOUNDER_DOSSIER.github}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 border border-cyan-500/35 bg-[#04141e] px-2.5 py-1 font-mono text-[10px] text-cyan-100 hover:border-cyan-300"
        >
          <GitHubIcon className="h-3 w-3" /> GITHUB
        </a>
        <a
          href={FOUNDER_DOSSIER.linkedin}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 border border-cyan-500/35 bg-[#04141e] px-2.5 py-1 font-mono text-[10px] text-cyan-100 hover:border-cyan-300"
        >
          <LinkedInIcon className="h-3 w-3" /> LINKEDIN
        </a>
        <a
          href={FOUNDER_DOSSIER.leetcode}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 border border-cyan-500/35 bg-[#04141e] px-2.5 py-1 font-mono text-[10px] text-cyan-100 hover:border-cyan-300"
        >
          <Terminal className="h-3 w-3" /> LEETCODE
        </a>
      </div>
    </div>
  )
}

/* 4. Mark-8 — Interactive 8-Bit CPU Register & ALU Debugger */
interface CpuStep {
  asm: string
  acc: number
  pc: number
  sp: number
  z: boolean
  c: boolean
  n: boolean
}

const MARK8_PROGRAM: CpuStep[] = [
  { asm: 'LDA #0x08  ; Load 8 into ACC', acc: 0x08, pc: 0x01, sp: 0xff, z: false, c: false, n: false },
  { asm: 'ADD #0x04  ; ALU Add -> 0x0C', acc: 0x0c, pc: 0x02, sp: 0xff, z: false, c: false, n: false },
  { asm: 'PUSH ACC   ; Stack Push 0x0C', acc: 0x0c, pc: 0x03, sp: 0xfe, z: false, c: false, n: false },
  { asm: 'SUB #0x0C  ; ALU Sub -> 0x00 (Z=1)', acc: 0x00, pc: 0x04, sp: 0xfe, z: true, c: false, n: false },
  { asm: 'JZ  0x06   ; Branch if Zero', acc: 0x00, pc: 0x06, sp: 0xfe, z: true, c: false, n: false },
  { asm: 'POP ACC    ; Restore 0x0C & HLT', acc: 0x0c, pc: 0x07, sp: 0xff, z: false, c: false, n: false },
]

export function Mark8Widget({ sfxEnabled }: WidgetProps) {
  const [stepIdx, setStepIdx] = useState(0)
  const state = MARK8_PROGRAM[stepIdx]
  const hex = (val: number) => `0x${val.toString(16).toUpperCase().padStart(2, '0')}`

  return (
    <div className="hud-pane">
      <div className="hud-header-strip flex items-center justify-between gap-2 px-2.5 py-1">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
          <Cpu className="h-3 w-3" />
          8-BIT ALU &amp; REGISTER BUS
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              playHudSfx('tick', sfxEnabled)
              setStepIdx((prev) => (prev + 1) % MARK8_PROGRAM.length)
            }}
            className="inline-flex items-center gap-1 border border-cyan-300/60 bg-cyan-500/20 px-2 py-0.5 font-mono text-[9.5px] font-bold text-white uppercase hover:bg-cyan-400/35"
          >
            <Play className="h-2.5 w-2.5" /> STEP
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              playHudSfx('reset', sfxEnabled)
              setStepIdx(0)
            }}
            aria-label="Reset CPU"
            className="border border-cyan-500/35 bg-[#04141e] p-1 text-cyan-200 hover:text-white"
          >
            <RotateCcw className="h-2.5 w-2.5" />
          </button>
        </div>
      </div>

      <div className="space-y-1.5 p-2.5">
        <div className="grid grid-cols-4 gap-1.5 font-mono text-[10px]">
          <div className="border border-cyan-500/25 bg-[#04141e] p-1.5 text-center">
            <div className="text-[9px] text-cyan-300/60">ACC</div>
            <div className="font-bold text-cyan-200">{hex(state.acc)}</div>
          </div>
          <div className="border border-cyan-500/25 bg-[#04141e] p-1.5 text-center">
            <div className="text-[9px] text-cyan-300/60">PC</div>
            <div className="font-bold text-emerald-300">{hex(state.pc)}</div>
          </div>
          <div className="border border-amber-400/45 bg-[#a16207]/30 p-1.5 text-center">
            <div className="text-[9px] text-amber-200/80">SP</div>
            <div className="font-bold text-amber-100">{hex(state.sp)}</div>
          </div>
          <div className="border border-cyan-500/25 bg-[#04141e] p-1.5 text-center">
            <div className="text-[9px] text-cyan-300/60">FLAGS</div>
            <div className="font-bold text-white">
              <span className={state.z ? 'text-emerald-300' : 'text-cyan-900'}>Z</span>
              <span className={state.c ? 'text-amber-300' : 'text-cyan-900'}>C</span>
              <span className={state.n ? 'text-red-400' : 'text-cyan-900'}>N</span>
            </div>
          </div>
        </div>

        <div className="border border-cyan-500/25 bg-[#020a10] px-2.5 py-1 font-mono text-[10px] text-cyan-200">
          T{stepIdx + 1}: {state.asm}
        </div>
      </div>
    </div>
  )
}

/* 5. Hyle — 3D Semantic Subnet Vector Explorer */
interface KnowledgeNode {
  id: string
  label: string
  x: number
  y: number
  score: string
  neighbors: string[]
}

const HYLE_NODES: KnowledgeNode[] = [
  { id: 'vec', label: 'Vector DB', x: 95, y: 48, score: '0.98', neighbors: ['cos', 'tidb', 'emb'] },
  { id: 'cos', label: 'Cosine Sim', x: 38, y: 26, score: '0.94', neighbors: ['vec', 'emb'] },
  { id: 'tidb', label: 'TiDB Index', x: 155, y: 28, score: '0.92', neighbors: ['vec', 'r3f'] },
  { id: 'emb', label: 'Transformers', x: 42, y: 78, score: '0.91', neighbors: ['vec', 'cos'] },
  { id: 'r3f', label: '3D Sphere', x: 152, y: 78, score: '0.89', neighbors: ['vec', 'tidb'] },
]

export function HyleWidget({ sfxEnabled }: WidgetProps) {
  const [selectedId, setSelectedId] = useState('vec')
  const selected = HYLE_NODES.find((n) => n.id === selectedId) ?? HYLE_NODES[0]

  return (
    <div className="hud-pane">
      <div className="hud-header-strip flex items-center justify-between gap-2 px-2.5 py-1">
        <span className="font-mono text-[10px] font-bold tracking-wider text-white uppercase">
          SUBNETS_V.02 // TIDB VECTOR INDEX
        </span>
        <a
          href="https://hyle.vercel.app"
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 border border-cyan-300/60 bg-cyan-500/25 px-2 py-0.5 font-mono text-[9.5px] font-bold text-white uppercase hover:bg-cyan-400/40"
        >
          LAUNCH <ExternalLink className="h-2.5 w-2.5" />
        </a>
      </div>

      <div className="grid grid-cols-12 items-center gap-2 p-2.5">
        <div className="col-span-7 border border-cyan-500/25 bg-[#020a10] p-1">
          <svg viewBox="0 0 195 100" className="h-20 w-full">
            {HYLE_NODES.map((n) =>
              n.neighbors.map((nbId) => {
                const nb = HYLE_NODES.find((x) => x.id === nbId)
                if (!nb || n.id > nb.id) return null
                const active = n.id === selected.id || nb.id === selected.id
                return (
                  <line
                    key={`${n.id}-${nb.id}`}
                    x1={n.x}
                    y1={n.y}
                    x2={nb.x}
                    y2={nb.y}
                    stroke={active ? '#67e8f9' : '#0e3a4d'}
                    strokeWidth={active ? '1.5' : '1'}
                  />
                )
              }),
            )}
            {HYLE_NODES.map((n) => {
              const isSel = n.id === selected.id
              const isNeighbor = selected.neighbors.includes(n.id)
              return (
                <g
                  key={n.id}
                  onClick={(e) => {
                    e.stopPropagation()
                    playHudSfx('tick', sfxEnabled)
                    setSelectedId(n.id)
                  }}
                  className="cursor-pointer"
                >
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={isSel ? 8 : 6}
                    fill={isSel ? '#0891b2' : isNeighbor ? '#dc2626' : '#04141e'}
                    stroke={isSel ? '#a5f3fc' : '#22d3ee'}
                    strokeWidth="1.2"
                  />
                  <text
                    x={n.x}
                    y={n.y + 15}
                    textAnchor="middle"
                    fill="#cffafe"
                    fontSize="7"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {n.label}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        <div className="col-span-5 space-y-1.5 font-mono text-[10px]">
          <div className="border border-cyan-500/25 bg-[#04141e] p-1.5">
            <div className="text-[9px] text-cyan-300/60">ACTIVE NODE</div>
            <div className="font-bold text-cyan-100">{selected.label}</div>
          </div>
          <div className="border border-amber-400/50 bg-[#a16207]/35 p-1.5">
            <div className="text-[9px] text-amber-200/80">COSINE MATCH</div>
            <div className="font-bold text-amber-100">{selected.score}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
