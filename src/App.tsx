import { useCallback, useEffect, useState } from 'react'
import {
  Boxes,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Code2,
  Compass,
  Cpu,
  Download,
  ExternalLink,
  Gamepad2,
  HelpCircle,
  Home,
  LayoutGrid,
  Mail,
  Monitor,
  Moon,
  Pause,
  Play,
  Power,
  RefreshCw,
  Smartphone,
  Sun,
  Tv,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import { GitHubIcon, HarixWordmark, LinkedInIcon } from './components/BrandIcons'
import { MonitorScreen } from './components/MonitorScreen'
import { TacticalGrid2D } from './components/TacticalGrid2D'
import { WorkshopScene, type PresetId } from './components/WorkshopScene'
import {
  FOUNDER_DOSSIER,
  MISSION_CLUE_TARGETS,
  PROP_ARTIFACTS,
  WORKSTATIONS,
  type PropArtifactId,
} from './data/workstations'
import type { NavigationState } from './scene/navigation'
import type { LightingMode } from './scene/postprocessing'
import type { BasketballGameState } from './scene/basketballGame'
import type { HologramGame3DState } from './scene/hologramGame3d'
import { TV_CHANNELS } from './scene/tvDisplay'
import { playHudSfx } from './utils/sound'

const LEFT_RAIL_ZONES: {
  id: PresetId
  label: string
  icon: typeof Home
}[] = [
  { id: 'overview', label: 'Command Chair', icon: Home },
  { id: 'monitor-2', label: 'Workstations', icon: Monitor },
  { id: 'gantry', label: 'Suit & Dum-E', icon: Cpu },
  { id: 'bench', label: 'Machinist Bench', icon: Wrench },
  { id: 'workshop', label: 'Workshop & Crates', icon: Boxes },
  { id: 'cars', label: 'Supercars Bay', icon: Car },
  { id: 'lounge', label: 'Living & TV', icon: Tv },
]

export function App() {
  const [viewMode, setViewMode] = useState<'3D' | '2D'>('3D')
  const [lightingMode, setLightingMode] = useState<LightingMode>('night')
  const [gyroEnabled, setGyroEnabled] = useState(false)
  const [gyroActive, setGyroActive] = useState(false)
  const [mobileThrust, setMobileThrust] = useState({ forward: 0, right: 0 })
  const [tvChannel, setTvChannel] = useState(0)
  const [tvRemoteOpen, setTvRemoteOpen] = useState(false)
  const [tvPlaying, setTvPlaying] = useState(true)
  const [tvPlayTick, setTvPlayTick] = useState(0)
  const [tvRefreshTick, setTvRefreshTick] = useState(0)
  const [tvMuted, setTvMuted] = useState(true)
  const [tvMuteTick, setTvMuteTick] = useState(0)
  const [hologramGameTick, setHologramGameTick] = useState(0)
  const [mobiusInvertTick, setMobiusInvertTick] = useState(0)
  const [eigenTuneTick, setEigenTuneTick] = useState(0)
  const [timeWarpTick, setTimeWarpTick] = useState(0)
  const [missionClues, setMissionClues] = useState<number[]>([])
  const [missionOpen, setMissionOpen] = useState(false)
  const [controlsOpen, setControlsOpen] = useState(false)
  const [hologramState, setHologramState] = useState<HologramGame3DState>({
    active: false,
    stage: 1,
    lockedCount: 0,
    totalNodes: 6,
    score: 0,
    combo: 1,
    moves: 0,
    timeLeft: 60,
    mobiusInverted: false,
    eigenPhase: 18,
    timeWarps: 0,
    solvedAll: false,
  })
  const [basketballTick, setBasketballTick] = useState(0)
  const [basketballState, setBasketballState] = useState<BasketballGameState>({
    active: false,
    score: 0,
    highScore: 0,
    makes: 0,
    attempts: 0,
    streak: 0,
    timeLeft: 45,
  })
  const [activePreset, setActivePreset] = useState<PresetId | null>('overview')
  const [activeArtifact, setActiveArtifact] = useState<PropArtifactId | null>(null)
  const [sfxEnabled, setSfxEnabled] = useState(false)
  const [emailCopied, setEmailCopied] = useState(false)
  const [propToast, setPropToast] = useState<string | null>(null)
  const [pointerLockTick, setPointerLockTick] = useState(0)
  const [loadState, setLoadState] = useState<{ label: string; percent: number }>({
    label: 'Preparing studio geometry…',
    percent: 0,
  })
  const [navState, setNavState] = useState<NavigationState>({
    mode: 'preset',
    activePresetId: 'overview',
    x: 20.6,
    y: 1.6,
    z: 0.2,
    zoneName: 'Command Desk',
    pointerLocked: false,
  })

  const showToast = useCallback((msg: string) => {
    setPropToast(msg)
    window.setTimeout(() => {
      setPropToast((current) => (current === msg ? null : current))
    }, 2600)
  }, [])

  const selectPreset = useCallback(
    (preset: PresetId) => {
      if (viewMode !== '3D') setViewMode('3D')
      setActivePreset(preset)
      playHudSfx(preset === 'overview' ? 'reset' : 'focus', sfxEnabled)
    },
    [sfxEnabled, viewMode],
  )

  const handleLoadProgress = useCallback((label: string, percent: number) => {
    setLoadState({ label, percent })
  }, [])

  const handleSelectMonitor = useCallback(
    (idx: number) => selectPreset(`monitor-${idx}` as PresetId),
    [selectPreset],
  )
  const handleResetOverview = useCallback(() => selectPreset('overview'), [selectPreset])
  const handleReleasePreset = useCallback(() => setActivePreset(null), [])
  const handleInspectArtifact = useCallback((id: PropArtifactId) => {
    if (id === 'tv-hyle') {
      setActiveArtifact(null)
      setTvRemoteOpen(true)
    } else {
      setTvRemoteOpen(false)
      setActiveArtifact(id)
    }
  }, [])
  const handleOpenHologramGame = useCallback(() => {
    playHudSfx('focus', sfxEnabled)
    setActiveArtifact(null)
    setHologramGameTick((t) => t + 1)
  }, [sfxEnabled])
  const handleMissionClue = useCallback(
    (step: number, label: string, token: string, nextHint?: string) => {
      setMissionClues((prev) => {
        if (prev.includes(step)) {
          showToast(`${label} · Clue '${token}' already synced (${prev.length}/5)`)
          return prev
        }
        const next = [...prev, step].sort((a, b) => a - b)
        showToast(
          next.length >= 5
            ? `MISSION COMPLETE (5/5): [${token}] Unlocked! Hit Drafting Table for Time-Loop Overdrive!`
            : `CLUE ${next.length}/5 [${token}] Found on ${label}! ${nextHint ?? ''}`,
        )
        return next
      })
    },
    [showToast],
  )
  const handleGyroStatusChange = useCallback(
    (active: boolean) => {
      setGyroActive(active)
      if (active) {
        showToast('360° Gyroscope Active — Rotate device to look around')
      } else {
        setGyroEnabled(false)
      }
    },
    [showToast],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }

      const lower = e.key.toLowerCase()
      if (e.key >= '1' && e.key <= '5') {
        selectPreset(`monitor-${Number(e.key) - 1}` as PresetId)
      } else if (e.key === '6') {
        selectPreset('bench')
      } else if (e.key === '7') {
        selectPreset('gantry')
      } else if (e.key === '8') {
        selectPreset('workshop')
      } else if (e.key === '9') {
        selectPreset('cars')
      } else if (e.key === '0') {
        selectPreset('lounge')
      } else if (e.key === 'Escape') {
        setActiveArtifact(null)
        setTvRemoteOpen(false)
        setMissionOpen(false)
        setControlsOpen(false)
        if (basketballState.active) {
          setBasketballTick((t) => t + 1)
        } else {
          selectPreset('overview')
        }
      } else if (lower === 'f') {
        if (viewMode !== '3D') setViewMode('3D')
        setPointerLockTick((t) => t + 1)
      } else if (lower === 'b') {
        if (viewMode !== '3D') setViewMode('3D')
        setBasketballTick((t) => t + 1)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectPreset, viewMode, basketballState.active])

  const sitOnCouchTv = () => {
    setActiveArtifact(null)
    setTvRemoteOpen(true)
    selectPreset('watch-tv')
    showToast('Seated on Lounge Sofa · Use TV Remote on Right')
  }

  const cycleTvChannel = (dir: -1 | 1) => {
    const next = (tvChannel + dir + TV_CHANNELS.length) % TV_CHANNELS.length
    setTvChannel(next)
    playHudSfx('tick', sfxEnabled)
    showToast(`${TV_CHANNELS[next].code} · ${TV_CHANNELS[next].title}`)
  }

  const handleCopyEmail = async () => {
    playHudSfx('tick', sfxEnabled)
    try {
      await navigator.clipboard.writeText(FOUNDER_DOSSIER.email)
    } catch {
      // Clipboard fallback ignored
    }
    setEmailCopied(true)
    showToast(`Copied ${FOUNDER_DOSSIER.email}`)
    window.setTimeout(() => setEmailCopied(false), 2000)
  }

  const focusedMonitorIndex =
    activePreset && activePreset.startsWith('monitor-')
      ? Number(activePreset.split('-')[1])
      : null

  const cycleMonitor = (dir: -1 | 1) => {
    const base = focusedMonitorIndex ?? 2
    const next = (base + dir + WORKSTATIONS.length) % WORKSTATIONS.length
    selectPreset(`monitor-${next}` as PresetId)
  }

  const currentStationLabel =
    focusedMonitorIndex !== null
      ? WORKSTATIONS[focusedMonitorIndex].shortName
      : navState.zoneName

  const artifactData = activeArtifact ? PROP_ARTIFACTS[activeArtifact] : null

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#06090B] text-white/95 select-none">
      {viewMode === '3D' ? (
        <WorkshopScene
          activePreset={activePreset}
          pointerLockToggleTick={pointerLockTick}
          lightingMode={lightingMode}
          gyroEnabled={gyroEnabled}
          mobileThrust={mobileThrust}
          tvChannel={tvChannel}
          tvPlayPauseTick={tvPlayTick}
          tvRefreshTick={tvRefreshTick}
          tvMuteToggleTick={tvMuteTick}
          basketballGameToggleTick={basketballTick}
          hologramGameToggleTick={hologramGameTick}
          mobiusInvertTick={mobiusInvertTick}
          eigenTuneTick={eigenTuneTick}
          timeWarpTick={timeWarpTick}
          puzzlePulseTick={0}
          sfxEnabled={sfxEnabled}
          onSelectMonitor={handleSelectMonitor}
          onResetOverview={handleResetOverview}
          onReleasePreset={handleReleasePreset}
          onNavTelemetry={setNavState}
          onPropTrigger={showToast}
          onMissionClue={handleMissionClue}
          onInspectArtifact={handleInspectArtifact}
          onOpenHologramGame={handleOpenHologramGame}
          onCycleTvChannel={setTvChannel}
          onTvMuteChange={setTvMuted}
          onTvPlayChange={setTvPlaying}
          onBasketballStateChange={setBasketballState}
          onHologramStateChange={setHologramState}
          onGyroStatusChange={handleGyroStatusChange}
          onLoadProgress={handleLoadProgress}
        />
      ) : (
        <TacticalGrid2D
          focusedIndex={focusedMonitorIndex}
          sfxEnabled={sfxEnabled}
          onSelectMonitor={(idx) => selectPreset(`monitor-${idx}` as PresetId)}
        />
      )}

      {/* Ultra-Minimal Loading Curtain: Logo + Single Hairline Bar */}
      {viewMode === '3D' && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[#06090B] px-6 transition-opacity duration-500 ${
            loadState.percent >= 100
              ? 'pointer-events-none opacity-0'
              : 'pointer-events-auto opacity-100'
          }`}
        >
          <HarixWordmark className="h-7 w-auto text-white sm:h-8" />
          <div className="h-[2px] w-44 overflow-hidden rounded-full bg-white/14 sm:w-52">
            <div
              className="h-full rounded-full bg-white/92 transition-all duration-300"
              style={{ width: `${Math.max(4, loadState.percent)}%` }}
            />
          </div>
        </div>
      )}

      {/* Top Minimalist visionOS Header (Mobile Safe-Area Ready) */}
      <header className="pointer-events-none fixed top-[max(0.75rem,env(safe-area-inset-top))] right-3 left-3 z-30 flex items-center justify-between gap-2 sm:top-4 sm:right-5 sm:left-5 sm:gap-3">
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => selectPreset('overview')}
            className="vision-glass flex items-center gap-2 rounded-full px-3 py-1.5 transition-colors hover:bg-white/15 sm:gap-3 sm:px-4 sm:py-2"
          >
            <HarixWordmark className="h-3.5 w-auto text-white sm:h-4" />
            <span className="hidden h-3.5 w-px bg-white/20 sm:inline-block" />
            <span className="hidden items-center gap-1.5 text-xs font-medium text-white/75 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {navState.zoneName}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playHudSfx('tick', sfxEnabled)
              setMissionOpen((o) => !o)
            }}
            className={`hud-bar-fast flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10.5px] font-semibold transition-colors sm:gap-1.5 sm:px-3 sm:text-[11px] ${
              missionClues.length >= 5
                ? 'border-emerald-400/70 text-emerald-200'
                : 'text-cyan-100 hover:border-cyan-300'
            }`}
            title="Time-Heist Studio Prop Puzzle Clues"
          >
            <span className="text-amber-300">★</span>
            <span className="hidden sm:inline">MISSION </span>
            <span>{missionClues.length}/5</span>
          </button>

          <a
            href="/HarishNerallaResume.pdf"
            download="Harish_Neralla_Resume.pdf"
            onClick={() => playHudSfx('focus', sfxEnabled)}
            className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold tracking-wide text-slate-950 shadow-[0_0_20px_rgba(103,232,249,0.28)] transition-transform hover:scale-[1.03] hover:bg-cyan-100 sm:px-3.5"
            title="Download Harish Neralla Resume (PDF)"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Resume</span>
          </a>
        </div>

        <div className="vision-glass pointer-events-auto flex items-center gap-0.5 rounded-full p-1 sm:gap-1 sm:p-1.5">
          <button
            type="button"
            onClick={() => {
              playHudSfx('tick', sfxEnabled)
              setControlsOpen((o) => !o)
            }}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors sm:h-8 sm:w-8 ${
              controlsOpen
                ? 'bg-white/25 text-white'
                : 'text-white/70 hover:bg-white/14 hover:text-white'
            }`}
            title="Controls & Interaction Guide"
            aria-label="Controls Guide"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              playHudSfx('tick', sfxEnabled)
              setLightingMode((m) => (m === 'night' ? 'day' : 'night'))
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              lightingMode === 'day'
                ? 'bg-amber-300/25 text-amber-100'
                : 'bg-white/12 text-white/90 hover:bg-white/20'
            }`}
            title="Toggle Studio Day / Night"
          >
            {lightingMode === 'day' ? (
              <>
                <Sun className="h-3.5 w-3.5" />
                <span>Day</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" />
                <span>Night</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !sfxEnabled
              setSfxEnabled(next)
              playHudSfx('tick', next)
            }}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              sfxEnabled
                ? 'bg-white/22 text-white'
                : 'text-white/65 hover:bg-white/12 hover:text-white'
            }`}
            title="Toggle Audio"
          >
            {sfxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <div className="mx-0.5 hidden h-4 w-px bg-white/15 sm:block" />

          <div className="hidden items-center gap-0.5 sm:flex">
            <a
              href={FOUNDER_DOSSIER.github}
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/14 hover:text-white"
            >
              <GitHubIcon className="h-3.5 w-3.5" />
            </a>
            <a
              href={FOUNDER_DOSSIER.linkedin}
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
              className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/14 hover:text-white"
            >
              <LinkedInIcon className="h-3.5 w-3.5" />
            </a>
            <a
              href={FOUNDER_DOSSIER.leetcode}
              target="_blank"
              rel="noreferrer"
              aria-label="LeetCode"
              className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/14 hover:text-white"
            >
              <Code2 className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              aria-label="Copy Email"
              title={`Copy ${FOUNDER_DOSSIER.email}`}
              className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/14 hover:text-white"
            >
              {emailCopied ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Mail className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Left Vertical visionOS Spatial Tab Rail (Desktop vertical bar + compact mobile rail) */}
      <nav
        aria-label="Studio Zones"
        className="vision-glass fixed top-1/2 left-2.5 z-30 flex -translate-y-1/2 flex-col gap-1 rounded-full p-1 sm:left-4 sm:gap-1.5 sm:p-1.5"
      >
        {LEFT_RAIL_ZONES.map((zone) => {
          const Icon = zone.icon
          const isActive =
            zone.id === 'monitor-2'
              ? focusedMonitorIndex !== null
              : activePreset === zone.id && viewMode === '3D'
          return (
            <button
              key={zone.id}
              type="button"
              onClick={() => selectPreset(zone.id)}
              className={`group relative flex h-9 w-9 items-center justify-center rounded-full transition-all ${
                isActive
                  ? 'bg-white/25 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]'
                  : 'text-white/65 hover:bg-white/14 hover:text-white'
              }`}
              aria-label={zone.label}
            >
              <Icon className="h-4 w-4" />
              <span className="vision-glass-subtle pointer-events-none absolute left-12 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                {zone.label}
              </span>
            </button>
          )
        })}
      </nav>

      {/* Right Floating Spatial Artifact Inspector (Clicked 3D Props -> Resume Details) */}
      {artifactData && (
        <aside className="vision-glass fixed top-20 right-5 z-30 w-80 max-w-[calc(100vw-2.5rem)] rounded-[28px] p-5 transition-all">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-medium text-white/55">
                {artifactData.propLabel}
              </div>
              <h2 className="mt-0.5 text-base font-semibold tracking-tight text-white">
                {artifactData.projectTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveArtifact(null)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/75 hover:bg-white/20 hover:text-white"
              aria-label="Close Inspector"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="mt-1.5 text-xs font-medium text-white/75">{artifactData.tagline}</p>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            {artifactData.highlightMetrics.map((m) => (
              <div key={m.label} className="rounded-2xl bg-white/8 px-3 py-2">
                <div className="text-[10px] font-medium text-white/50">{m.label}</div>
                <div className="mt-0.5 truncate text-xs font-semibold text-white/95">
                  {m.value}
                </div>
              </div>
            ))}
          </div>

          <p className="mt-3 text-xs leading-relaxed text-white/75">
            {artifactData.details}
          </p>

          <div className="mt-3 rounded-2xl border border-white/12 bg-white/6 px-3.5 py-2.5 text-xs leading-relaxed text-white/85">
            {artifactData.funNote}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {artifactData.stack.map((tech) => (
              <span
                key={tech}
                className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10.5px] font-medium text-white/85"
              >
                {tech}
              </span>
            ))}
          </div>

          <div className="mt-4 flex items-center gap-2 border-t border-white/12 pt-3">
            {artifactData.monitorIndex !== undefined && (
              <button
                type="button"
                onClick={() => selectPreset(`monitor-${artifactData.monitorIndex}` as PresetId)}
                className="flex-1 rounded-full bg-white/18 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/28"
              >
                Focus Console
              </button>
            )}
            {artifactData.liveUrl && (
              <a
                href={artifactData.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-white/14 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/25"
              >
                Live <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {artifactData.githubUrl && (
              <a
                href={artifactData.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-white/14 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/25"
              >
                <GitHubIcon className="h-3.5 w-3.5" />
                Code
              </a>
            )}
          </div>
        </aside>
      )}

      {/* Dedicated Sleek Apple TV-Style Smart TV Remote UI (Only Free API Channels!) */}
      {(tvRemoteOpen || activePreset === 'watch-tv') && viewMode === '3D' && (
        <aside className="vision-glass fixed top-16 right-3 z-30 flex w-[min(15rem,calc(100vw-3.75rem))] flex-col items-center gap-2.5 rounded-[28px] p-3.5 shadow-2xl sm:top-20 sm:right-4 sm:gap-3 sm:rounded-[32px] sm:p-4">
          <div className="flex w-full items-center justify-between">
            <button
              type="button"
              onClick={() =>
                activePreset === 'watch-tv' ? selectPreset('lounge') : sitOnCouchTv()
              }
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                activePreset === 'watch-tv'
                  ? 'bg-emerald-400/25 text-emerald-100'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              <Power className="h-3 w-3" />
              {activePreset === 'watch-tv' ? 'Stand Up' : 'Sit on Sofa'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTvRemoteOpen(false)
                if (activePreset === 'watch-tv') selectPreset('lounge')
              }}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/75 hover:bg-white/25 hover:text-white"
              aria-label="Close Remote"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="w-full rounded-2xl border border-white/15 bg-black/35 px-3 py-2 text-center">
            <div className="text-[10px] font-medium text-emerald-300">
              {TV_CHANNELS[tvChannel]?.code} · LIVE ENTERTAINMENT
            </div>
            <div className="truncate text-xs font-semibold text-white">
              {TV_CHANNELS[tvChannel]?.title}
            </div>
          </div>

          {/* Circular Tactile Apple-TV Clickwheel D-Pad */}
          <div className="relative flex h-28 w-28 items-center justify-center rounded-full border border-white/20 bg-white/10 shadow-[inset_0_2px_12px_rgba(255,255,255,0.12)]">
            <button
              type="button"
              onClick={() => cycleTvChannel(1)}
              className="absolute top-1.5 rounded-full p-1 text-white/80 hover:bg-white/15 hover:text-white"
              title="Channel Up"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => cycleTvChannel(-1)}
              className="absolute bottom-1.5 rounded-full p-1 text-white/80 hover:bg-white/15 hover:text-white"
              title="Channel Down"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                playHudSfx('tick', sfxEnabled)
                setTvRefreshTick((t) => t + 1)
                showToast('Reloading entertainment feed…')
              }}
              className="absolute left-1.5 rounded-full p-1 text-white/80 hover:bg-white/15 hover:text-white"
              title="Refresh Feed"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                playHudSfx('tick', sfxEnabled)
                setTvMuteTick((t) => t + 1)
              }}
              className="absolute right-1.5 rounded-full p-1 text-white/80 hover:bg-white/15 hover:text-white"
              title={tvMuted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {tvMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                playHudSfx('focus', sfxEnabled)
                if (TV_CHANNELS[tvChannel]?.isVideoStream) {
                  setTvPlayTick((t) => t + 1)
                } else {
                  setTvRefreshTick((t) => t + 1)
                }
              }}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/18 text-white shadow-sm hover:bg-white/28"
              title={
                TV_CHANNELS[tvChannel]?.isVideoStream
                  ? tvPlaying
                    ? 'Pause Movie'
                    : 'Play Movie'
                  : 'Sync TV Guide'
              }
            >
              {TV_CHANNELS[tvChannel]?.isVideoStream ? (
                tvPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />
              ) : (
                <span className="text-[10px] font-bold">SYNC</span>
              )}
            </button>
          </div>

          {/* Direct Entertainment Channel Selector Pills */}
          <div className="grid w-full grid-cols-2 gap-1.5">
            {TV_CHANNELS.map((ch) => (
              <button
                key={ch.code}
                type="button"
                onClick={() => {
                  playHudSfx('tick', sfxEnabled)
                  setTvChannel(ch.index)
                  showToast(`${ch.code} · ${ch.title}`)
                }}
                className={`rounded-xl px-2 py-1.5 text-left text-[10.5px] font-medium transition-colors ${
                  tvChannel === ch.index
                    ? 'bg-white/28 text-white'
                    : 'bg-white/8 text-white/70 hover:bg-white/16 hover:text-white'
                } ${ch.index === 4 ? 'col-span-2 text-center' : ''}`}
              >
                {ch.code} · {ch.title.split('·')[0].trim()}
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Controls & Interaction Cheat-Sheet Modal */}
      {controlsOpen && (
        <aside className="hud-bar-fast fixed top-16 right-3 z-40 w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl p-4 text-xs shadow-2xl sm:top-18 sm:right-5">
          <div className="mb-2.5 flex items-center justify-between border-b border-white/12 pb-2">
            <span className="font-mono text-[10.5px] font-semibold tracking-[0.16em] text-cyan-200 uppercase">
              Studio Controls
            </span>
            <button
              type="button"
              onClick={() => setControlsOpen(false)}
              className="rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Close Controls"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-1.5 text-[11px] text-white/80">
            <div className="flex justify-between gap-2">
              <span className="text-white/50">Walk / Strafe</span>
              <span className="font-mono text-white">WASD / Arrows</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-white/50">Look / Orbit</span>
              <span className="font-mono text-white">Drag · [F] Lock</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-white/50">Move to Spot</span>
              <span className="font-mono text-white">Click Floor</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-white/50">Interactive Props</span>
              <span className="font-mono text-white">Lamps, Dum-E, Cars</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-white/50">Smart TV</span>
              <span className="font-mono text-white">Auto-Off Away</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-white/50">Hoops Game</span>
              <span className="font-mono text-white">[B] / Right-Click</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-white/50">Zones 1–0</span>
              <span className="font-mono text-white">Keys 1–5 · 6–0</span>
            </div>
            <div className="flex justify-between gap-2 border-t border-white/10 pt-1.5">
              <span className="text-white/50">Mobile</span>
              <span className="font-mono text-cyan-200">Pad · Drag · 360°</span>
            </div>
          </div>
        </aside>
      )}

      {/* Toggleable Studio Scavenger Mission Puzzle Checklist */}
      {missionOpen && viewMode === '3D' && (
        <aside className="hud-bar-fast fixed top-16 left-5 z-30 w-72 rounded-xl p-3.5 text-xs shadow-2xl">
          <div className="mb-2 flex items-center justify-between border-b border-cyan-500/30 pb-1.5">
            <span className="font-mono text-[11px] font-bold text-cyan-200 uppercase">
              TIME-HEIST MISSION ({missionClues.length}/5)
            </span>
            <button
              type="button"
              onClick={() => setMissionOpen(false)}
              className="text-white/60 hover:text-white"
              aria-label="Close Mission"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mb-2 text-[11px] text-white/70">
            Click props around Tony &amp; Harish’s workshop to collect all 5 Quantum Code fragments:
          </p>
          <div className="space-y-1 font-mono text-[11px]">
            {MISSION_CLUE_TARGETS.map((c) => {
              const found = missionClues.includes(c.step)
              return (
                <div
                  key={c.step}
                  className={`flex items-center justify-between rounded px-2 py-1 ${
                    found
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-white/5 text-white/65'
                  }`}
                >
                  <span>
                    {found ? '✓' : `${c.step}.`} {c.label}
                  </span>
                  <span className="font-bold">{found ? c.token : '????'}</span>
                </div>
              )
            })}
          </div>
        </aside>
      )}

      {/* 3D In-World Inverted Möbius Time-Machine Game Controls HUD */}
      {(hologramState.active || hologramState.solvedAll) && viewMode === '3D' && (
        <div className="hud-bar-fast fixed top-18 left-1/2 z-30 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2.5 rounded-2xl px-4 py-2 text-xs font-medium">
          <div className="flex items-center gap-3 pr-1">
            <span>
              <span className="text-white/55">STAGE </span>
              <span className="font-bold text-cyan-300 tabular-nums">{hologramState.stage}/3</span>
            </span>
            <span>
              <span className="text-white/55">TACHYONS </span>
              <span className="font-bold text-emerald-300 tabular-nums">
                {hologramState.lockedCount}/{hologramState.totalNodes}
              </span>
            </span>
            <span>
              <span className="text-white/55">COMBO </span>
              <span className="font-bold text-amber-300 tabular-nums">×{hologramState.combo}</span>
            </span>
            <span>
              <span className="text-white/55">PTS </span>
              <span className="font-bold text-white tabular-nums">{hologramState.score}</span>
            </span>
            <span>
              <span className="text-white/55">T-MINUS </span>
              <span className="font-bold text-amber-200 tabular-nums">{hologramState.timeLeft}s</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playHudSfx('focus', sfxEnabled)
                setMobiusInvertTick((t) => t + 1)
              }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                hologramState.mobiusInverted
                  ? 'bg-amber-500/35 text-amber-100'
                  : 'bg-cyan-500/25 text-cyan-100 hover:bg-cyan-400/35'
              }`}
            >
              ⟲ Invert Möbius
            </button>
            <button
              type="button"
              onClick={() => {
                playHudSfx('focus', sfxEnabled)
                setEigenTuneTick((t) => t + 1)
              }}
              className="rounded-lg bg-emerald-500/25 px-2.5 py-1 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/40"
            >
              ◈ Tune Eigen ({hologramState.eigenPhase}%)
            </button>
            <button
              type="button"
              onClick={() => {
                playHudSfx('tick', sfxEnabled)
                setTimeWarpTick((t) => t + 1)
              }}
              className="rounded-lg bg-indigo-500/25 px-2.5 py-1 text-[11px] font-semibold text-indigo-100 hover:bg-indigo-500/40"
            >
              ⏱ +7s Loop
            </button>
            <button
              type="button"
              onClick={() => setHologramGameTick((t) => t + 1)}
              className="rounded-lg bg-red-500/35 px-2.5 py-1 text-[11px] font-semibold text-red-100 hover:bg-red-500/55"
            >
              ✕ Exit
            </button>
          </div>
        </div>
      )}

      {/* Workshop Hologram Basketball HUD with Clear Turn-Off Control */}
      {basketballState.active && viewMode === '3D' && (
        <div className="hud-bar-fast fixed top-18 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3.5 rounded-full px-4 py-2 text-xs font-medium">
          <div>
            <span className="text-white/55">PTS </span>
            <span className="font-semibold text-white tabular-nums">{basketballState.score}</span>
          </div>
          <div>
            <span className="text-white/55">FG </span>
            <span className="font-semibold text-cyan-300 tabular-nums">
              {basketballState.makes}/{basketballState.attempts}
            </span>
          </div>
          <div>
            <span className="text-white/55">STREAK </span>
            <span className="font-semibold text-emerald-300 tabular-nums">×{basketballState.streak}</span>
          </div>
          <div>
            <span className="text-white/55">TIME </span>
            <span className="font-semibold text-amber-200 tabular-nums">{basketballState.timeLeft}s</span>
          </div>
          <button
            type="button"
            onClick={() => setBasketballTick((t) => t + 1)}
            className="rounded-full bg-red-500/50 px-3 py-1 text-[11px] font-bold text-white hover:bg-red-500/75"
          >
            ✕ Turn Off Basketball [B]
          </button>
        </div>
      )}

      {/* Mobile Touch Walk Pad (visible on touch / narrow mobile viewports in 3D mode) */}
      {viewMode === '3D' && (
        <div className="fixed right-3 bottom-22 z-30 flex flex-col items-center gap-1 md:hidden">
          <button
            type="button"
            onPointerDown={() => setMobileThrust({ forward: 1, right: 0 })}
            onPointerUp={() => setMobileThrust({ forward: 0, right: 0 })}
            onPointerLeave={() => setMobileThrust({ forward: 0, right: 0 })}
            className="vision-glass flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold text-white active:bg-white/30"
            aria-label="Walk Forward"
          >
            ▲
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onPointerDown={() => setMobileThrust({ forward: 0, right: -1 })}
              onPointerUp={() => setMobileThrust({ forward: 0, right: 0 })}
              onPointerLeave={() => setMobileThrust({ forward: 0, right: 0 })}
              className="vision-glass flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold text-white active:bg-white/30"
              aria-label="Strafe Left"
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={() => setMobileThrust({ forward: -1, right: 0 })}
              onPointerUp={() => setMobileThrust({ forward: 0, right: 0 })}
              onPointerLeave={() => setMobileThrust({ forward: 0, right: 0 })}
              className="vision-glass flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold text-white active:bg-white/30"
              aria-label="Walk Back"
            >
              ▼
            </button>
            <button
              type="button"
              onPointerDown={() => setMobileThrust({ forward: 0, right: 1 })}
              onPointerUp={() => setMobileThrust({ forward: 0, right: 0 })}
              onPointerLeave={() => setMobileThrust({ forward: 0, right: 0 })}
              className="vision-glass flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold text-white active:bg-white/30"
              aria-label="Strafe Right"
            >
              ▶
            </button>
          </div>
        </div>
      )}

      {/* Single Focused Interactive Monitor Console (0 idle CSS3D DOM layers!) */}
      {viewMode === '3D' &&
        focusedMonitorIndex !== null &&
        !basketballState.active &&
        !hologramState.active && (
          <div
            className="fixed inset-x-2 top-16 bottom-20 z-30 mx-auto max-w-5xl overflow-hidden shadow-2xl sm:inset-x-4 sm:top-20 sm:bottom-24"
            onClick={(e) => e.stopPropagation()}
          >
            <MonitorScreen
              station={WORKSTATIONS[focusedMonitorIndex]}
              isFocused
              sfxEnabled={sfxEnabled}
              onFocus={() => {}}
              onResetOverview={handleResetOverview}
            />
          </div>
        )}

      {/* Bottom Compact Apple visionOS Media-Style Spatial Pill (Mobile Safe-Area Ready) */}
      <footer className="pointer-events-none fixed right-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-0 z-30 flex flex-col items-center gap-2 px-2 sm:bottom-5 sm:gap-2.5 sm:px-4">
        {propToast && (
          <div className="hud-bar-fast rounded-full px-4 py-1.5 text-xs font-medium text-white/95 shadow-lg">
            {propToast}
          </div>
        )}

        <div className="vision-glass pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full px-2 py-1.5 sm:gap-1.5 sm:px-2.5">
          <button
            type="button"
            onClick={() => cycleMonitor(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/14 hover:text-white"
            aria-label="Previous Workstation"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 px-2">
            <span className="text-xs font-semibold tracking-tight text-white/95">
              {currentStationLabel}
            </span>
            <div className="hidden items-center gap-1 sm:flex">
              {WORKSTATIONS.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => selectPreset(`monitor-${idx}` as PresetId)}
                  title={st.shortName}
                  aria-label={st.shortName}
                  className={`h-2 rounded-full transition-all ${
                    focusedMonitorIndex === idx
                      ? 'w-5 bg-white'
                      : 'w-2 bg-white/30 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => cycleMonitor(1)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/14 hover:text-white"
            aria-label="Next Workstation"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <span className="mx-1 h-4 w-px bg-white/15" />

          <button
            type="button"
            onClick={() => {
              playHudSfx('tick', sfxEnabled)
              setViewMode((m) => (m === '3D' ? '2D' : '3D'))
            }}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
              viewMode === '2D'
                ? 'bg-white/25 text-white'
                : 'text-white/75 hover:bg-white/14 hover:text-white'
            }`}
            title={viewMode === '3D' ? 'Switch to 2D Bento View' : 'Return to 3D Studio'}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (viewMode !== '3D') setViewMode('3D')
              const next = !gyroEnabled
              setGyroEnabled(next)
              playHudSfx('tick', sfxEnabled)
              if (!next) {
                setGyroActive(false)
                showToast('Gyroscope Mode Off')
              }
            }}
            className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors ${
              gyroActive
                ? 'bg-white/28 text-white shadow-sm'
                : 'text-white/75 hover:bg-white/14 hover:text-white'
            }`}
            title="Toggle 360° Mobile Gyroscope Mode"
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">360°</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (viewMode !== '3D') setViewMode('3D')
              setPointerLockTick((t) => t + 1)
            }}
            className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors md:flex ${
              navState.pointerLocked
                ? 'bg-white/25 text-white'
                : 'text-white/75 hover:bg-white/14 hover:text-white'
            }`}
            title="Free-Look Walk Mode [F]"
          >
            <Compass className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (viewMode !== '3D') setViewMode('3D')
              sitOnCouchTv()
            }}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
              activePreset === 'watch-tv'
                ? 'bg-white/25 text-white'
                : 'text-white/75 hover:bg-white/14 hover:text-white'
            }`}
            title="Sit on Sofa & Watch Live Smart TV"
          >
            <Tv className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (viewMode !== '3D') setViewMode('3D')
              playHudSfx('focus', sfxEnabled)
              setBasketballTick((t) => t + 1)
            }}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
              basketballState.active
                ? 'bg-white/25 text-white'
                : 'text-white/75 hover:bg-white/14 hover:text-white'
            }`}
            title="Play 3D Workshop Basketball Shootout"
          >
            <Gamepad2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (viewMode !== '3D') setViewMode('3D')
              playHudSfx('focus', sfxEnabled)
              setHologramGameTick((t) => t + 1)
            }}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
              hologramState.active
                ? 'bg-white/25 text-white'
                : 'text-white/75 hover:bg-white/14 hover:text-white'
            }`}
            title="Play 3D In-World Hologram Element Game"
          >
            <Zap className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>
    </div>
  )
}

export default App