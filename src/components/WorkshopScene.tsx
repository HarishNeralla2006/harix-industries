import { memo, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { createDeskScreenTextures } from '../scene/deskAtlas'
import {
  STUDIO_PROP_QUIPS,
  WORKSTATIONS,
  type InteractivePropId,
  type PropArtifactId,
} from '../data/workstations'
import { loadBlenderWorkshop, type GlbLightMatRefs } from '../scene/blenderWorkshopLoader'
import {
  StudioNavigator,
  type CameraPreset,
  type NavigationState,
} from '../scene/navigation'
import {
  setupPostProcessingAndLights,
  type LightingMode,
  type PostProcessingRig,
} from '../scene/postprocessing'
import { loadStudioPropsAndMarkII } from '../scene/propsLoader'
import { BasketballGame, type BasketballGameState } from '../scene/basketballGame'
import { HologramGame3D, type HologramGame3DState } from '../scene/hologramGame3d'
import { buildSculpturalSuitFallback } from '../scene/suitObjLoader'
import { createStudioTextures, disposeStudioTextures } from '../scene/textures'
import {
  createInteractiveTvDisplay,
  TV_CHANNELS,
  type InteractiveTvDisplay,
} from '../scene/tvDisplay'
import {
  buildCommandDesk,
  CHAIR_EYE_WORLD_POS,
  CHAIR_LOOK_WORLD_POS,
} from '../scene/zones/commandDesk'
import { buildExoskeletonBay } from '../scene/zones/exoskeletonBay'
import {
  BENCH_LIMB_WORLD_Y,
  buildMachinistBench,
} from '../scene/zones/machinistBench'
import { buildStarkExpoDetails } from '../scene/zones/starkExpoDetails'
import { playHudSfx } from '../utils/sound'

export type PresetId =
  | 'overview'
  | 'monitor-0'
  | 'monitor-1'
  | 'monitor-2'
  | 'monitor-3'
  | 'monitor-4'
  | 'bench'
  | 'gantry'
  | 'workshop'
  | 'cars'
  | 'lounge'
  | 'watch-tv'
  | 'basketball'
  | 'hologram'

interface WorkshopSceneProps {
  activePreset: PresetId | null
  pointerLockToggleTick: number
  lightingMode: LightingMode
  gyroEnabled: boolean
  mobileThrust: { forward: number; right: number }
  tvChannel: number
  tvPlayPauseTick: number
  tvRefreshTick: number
  tvMuteToggleTick: number
  basketballGameToggleTick: number
  hologramGameToggleTick: number
  mobiusInvertTick: number
  eigenTuneTick: number
  timeWarpTick: number
  puzzlePulseTick: number
  sfxEnabled: boolean
  onSelectMonitor: (index: number) => void
  onResetOverview: () => void
  onReleasePreset: () => void
  onNavTelemetry: (state: NavigationState) => void
  onPropTrigger?: (message: string) => void
  onMissionClue?: (clueStep: number, label: string, token: string, nextHint?: string) => void
  onInspectArtifact?: (artifactId: PropArtifactId) => void
  onOpenHologramGame?: () => void
  onCycleTvChannel?: (channel: number) => void
  onTvMuteChange?: (muted: boolean) => void
  onTvPlayChange?: (playing: boolean) => void
  onBasketballStateChange?: (state: BasketballGameState) => void
  onHologramStateChange?: (state: HologramGame3DState) => void
  onGyroStatusChange?: (active: boolean) => void
  onLoadProgress?: (label: string, percent: number) => void
}

const OVERVIEW_POS = CHAIR_EYE_WORLD_POS
const OVERVIEW_LOOK = CHAIR_LOOK_WORLD_POS

type InteractiveId = InteractivePropId

const RETICLE_LABELS: Record<InteractiveId, string> = {
  'robot-arm': 'Big Dum-E · Click for Fun CAD Ping',
  'exo-gantry': 'Mark-II Silver Suit · Click to Pulse Reactor',
  'tig-welder': 'Precision TIG 265 · Argon Rig [Hint]',
  'server-racks': '42U Compute Cluster · ReactorGrid [Hint]',
  'tv-hyle': 'Smart Lounge TV · Live Channels',
  extinguisher: 'Fire Extinguisher · Dum-E Safety [Hint]',
  'desk-coffee': 'Desk Espresso & Walnut Box [Hint]',
  supercar: 'Malibu Supercar · Rev Diagnostics [Hint]',
  'bench-boot': 'Mark-II Flight Boot · Servo Test',
  'crates-tools': 'Stark Expo Crates & Cabinets · Inspect',
  'equations-board': 'Möbius Glass Blueprint · Time-Loop',
  'lounge-prop': 'Trophy Poster & Propeller · Spin',
  'jukebox-hifi': 'Wurlitzer 1015 Hi-Fi Jukebox · Play',
}

export const WorkshopScene = memo(function WorkshopScene({
  activePreset,
  pointerLockToggleTick,
  lightingMode,
  gyroEnabled,
  mobileThrust,
  tvChannel,
  tvPlayPauseTick,
  tvRefreshTick,
  tvMuteToggleTick,
  basketballGameToggleTick,
  hologramGameToggleTick,
  mobiusInvertTick,
  eigenTuneTick,
  timeWarpTick,
  puzzlePulseTick,
  sfxEnabled,
  onSelectMonitor,
  onReleasePreset,
  onNavTelemetry,
  onPropTrigger,
  onMissionClue,
  onInspectArtifact,
  onOpenHologramGame,
  onCycleTvChannel,
  onTvMuteChange,
  onTvPlayChange,
  onBasketballStateChange,
  onHologramStateChange,
  onGyroStatusChange,
  onLoadProgress,
}: WorkshopSceneProps) {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const webglHostRef = useRef<HTMLDivElement | null>(null)
  const reticleElRef = useRef<HTMLDivElement | null>(null)
  const lastReticleLabelRef = useRef<string | null>(null)
  const starkHoloCoreRef = useRef<THREE.Group | null>(null)
  const onSelectMonitorRef = useRef(onSelectMonitor)

  const navigatorRef = useRef<StudioNavigator | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const presetsMapRef = useRef<Record<PresetId, CameraPreset> | null>(null)
  const postRigRef = useRef<PostProcessingRig | null>(null)
  const lightMatsRef = useRef<GlbLightMatRefs>({
    whiteLights: [],
    amberRimLights: [],
    rampCurbLeds: [],
    roundDownlights: [],
    windowMats: [],
  })
  const lightingModeRef = useRef<LightingMode>(lightingMode)

  const sfxRef = useRef(sfxEnabled)
  const propTriggerRef = useRef(onPropTrigger)
  const missionClueRef = useRef(onMissionClue)
  const inspectArtifactRef = useRef(onInspectArtifact)
  const openHologramGameRef = useRef(onOpenHologramGame)
  const cycleTvChannelRef = useRef(onCycleTvChannel)
  const tvMuteRef = useRef(onTvMuteChange)
  const tvPlayRef = useRef(onTvPlayChange)
  const basketballStateRef = useRef(onBasketballStateChange)
  const basketballGameRef = useRef<BasketballGame | null>(null)
  const hologramStateRef = useRef(onHologramStateChange)
  const hologramGameRef = useRef<HologramGame3D | null>(null)
  const gyroStatusRef = useRef(onGyroStatusChange)
  const tvChannelRef = useRef(tvChannel)
  const tvDisplayRef = useRef<InteractiveTvDisplay | null>(null)
  const puzzleFlashRef = useRef(0)
  const wakeRenderRef = useRef<(() => void) | null>(null)
  const navTelemetryRef = useRef(onNavTelemetry)
  const releasePresetRef = useRef(onReleasePreset)
  const loadProgressRef = useRef(onLoadProgress)

  useEffect(() => {
    onSelectMonitorRef.current = onSelectMonitor
  }, [onSelectMonitor])

  useEffect(() => {
    sfxRef.current = sfxEnabled
  }, [sfxEnabled])
  useEffect(() => {
    propTriggerRef.current = onPropTrigger
  }, [onPropTrigger])
  useEffect(() => {
    missionClueRef.current = onMissionClue
  }, [onMissionClue])
  useEffect(() => {
    inspectArtifactRef.current = onInspectArtifact
  }, [onInspectArtifact])
  useEffect(() => {
    openHologramGameRef.current = onOpenHologramGame
  }, [onOpenHologramGame])
  useEffect(() => {
    cycleTvChannelRef.current = onCycleTvChannel
  }, [onCycleTvChannel])
  useEffect(() => {
    tvMuteRef.current = onTvMuteChange
  }, [onTvMuteChange])
  useEffect(() => {
    tvPlayRef.current = onTvPlayChange
  }, [onTvPlayChange])
  useEffect(() => {
    basketballStateRef.current = onBasketballStateChange
  }, [onBasketballStateChange])
  useEffect(() => {
    hologramStateRef.current = onHologramStateChange
  }, [onHologramStateChange])
  useEffect(() => {
    gyroStatusRef.current = onGyroStatusChange
  }, [onGyroStatusChange])
  useEffect(() => {
    tvChannelRef.current = tvChannel
    if (tvDisplayRef.current?.isHlsActive()) {
      tvDisplayRef.current.drawFrame(tvChannel, performance.now() * 0.001, true, 0)
    }
    wakeRenderRef.current?.()
  }, [tvChannel])
  useEffect(() => {
    if (tvPlayPauseTick === 0 || !tvDisplayRef.current) return
    const playing = tvDisplayRef.current.toggleVideoPlay()
    tvPlayRef.current?.(playing)
    wakeRenderRef.current?.()
  }, [tvPlayPauseTick])
  useEffect(() => {
    if (tvRefreshTick === 0 || !tvDisplayRef.current) return
    tvDisplayRef.current.refreshLiveFeeds()
    tvDisplayRef.current.drawFrame(tvChannelRef.current, performance.now() * 0.001, true, 0)
    wakeRenderRef.current?.()
  }, [tvRefreshTick])
  useEffect(() => {
    if (tvMuteToggleTick === 0 || !tvDisplayRef.current) return
    const muted = tvDisplayRef.current.toggleVideoMute()
    tvMuteRef.current?.(muted)
  }, [tvMuteToggleTick])
  useEffect(() => {
    if (puzzlePulseTick === 0) return
    puzzleFlashRef.current = 1.6
    wakeRenderRef.current?.()
  }, [puzzlePulseTick])
  useEffect(() => {
    if (basketballGameToggleTick === 0 || !basketballGameRef.current) return
    if (basketballGameRef.current.isRunning()) {
      basketballGameRef.current.stop()
      wakeRenderRef.current?.()
      propTriggerRef.current?.('Holographic Basketball Turned Off')
    } else {
      hologramGameRef.current?.stop()
      if (starkHoloCoreRef.current) starkHoloCoreRef.current.visible = true
      navigatorRef.current?.enterFreeRoam()
      basketballGameRef.current.startFromCamera(cameraRef.current ?? undefined)
      wakeRenderRef.current?.()
      propTriggerRef.current?.('Holo-Basketball Active! Click Anywhere to Shoot · Press [B] or Right-Click to Turn Off')
    }
  }, [basketballGameToggleTick])
  useEffect(() => {
    if (hologramGameToggleTick === 0 || !hologramGameRef.current) return
    if (hologramGameRef.current.isRunning()) {
      hologramGameRef.current.stop()
      if (starkHoloCoreRef.current) starkHoloCoreRef.current.visible = true
      wakeRenderRef.current?.()
    } else {
      basketballGameRef.current?.stop()
      if (starkHoloCoreRef.current) starkHoloCoreRef.current.visible = false
      hologramGameRef.current.start()
      if (presetsMapRef.current) {
        navigatorRef.current?.setPreset(presetsMapRef.current.hologram)
      }
      wakeRenderRef.current?.()
      propTriggerRef.current?.('TIME-LOOP MÖBIUS MACHINE LIVE! Invert Polarity, Tune Eigenvalue & Grab Tachyons!')
    }
  }, [hologramGameToggleTick])
  useEffect(() => {
    if (mobiusInvertTick === 0 || !hologramGameRef.current?.isRunning()) return
    const res = hologramGameRef.current.invertMobius()
    wakeRenderRef.current?.()
    if (res.message) propTriggerRef.current?.(res.message)
  }, [mobiusInvertTick])
  useEffect(() => {
    if (eigenTuneTick === 0 || !hologramGameRef.current?.isRunning()) return
    const res = hologramGameRef.current.tuneEigenvalue()
    wakeRenderRef.current?.()
    if (res.message) propTriggerRef.current?.(res.message)
  }, [eigenTuneTick])
  useEffect(() => {
    if (timeWarpTick === 0 || !hologramGameRef.current?.isRunning()) return
    const res = hologramGameRef.current.triggerTimeLoop()
    wakeRenderRef.current?.()
    if (res.message) propTriggerRef.current?.(res.message)
  }, [timeWarpTick])
  useEffect(() => {
    navigatorRef.current?.setMobileThrust(mobileThrust.forward, mobileThrust.right)
    if (Math.abs(mobileThrust.forward) > 0.01 || Math.abs(mobileThrust.right) > 0.01) {
      wakeRenderRef.current?.()
    }
  }, [mobileThrust])
  useEffect(() => {
    let cancelled = false
    const nav = navigatorRef.current
    if (!nav) return
    void nav.enableGyroscope(gyroEnabled).then((active) => {
      if (!cancelled) gyroStatusRef.current?.(active)
    })
    return () => {
      cancelled = true
    }
  }, [gyroEnabled])
  useEffect(() => {
    navTelemetryRef.current = onNavTelemetry
  }, [onNavTelemetry])
  useEffect(() => {
    releasePresetRef.current = onReleasePreset
  }, [onReleasePreset])
  useEffect(() => {
    loadProgressRef.current = onLoadProgress
  }, [onLoadProgress])

  useEffect(() => {
    if (!activePreset || !navigatorRef.current || !presetsMapRef.current) return
    const preset = presetsMapRef.current[activePreset]
    if (preset) navigatorRef.current.setPreset(preset)
    if (activePreset === 'watch-tv' || activePreset === 'lounge') {
      tvDisplayRef.current?.activateLive(tvChannelRef.current)
    } else {
      tvDisplayRef.current?.forceStandby()
    }
    wakeRenderRef.current?.()
  }, [activePreset])

  useEffect(() => {
    if (pointerLockToggleTick === 0) return
    navigatorRef.current?.togglePointerLock()
    wakeRenderRef.current?.()
  }, [pointerLockToggleTick])

  useEffect(() => {
    lightingModeRef.current = lightingMode
    postRigRef.current?.setLightingMode(lightingMode, lightMatsRef.current)
    wakeRenderRef.current?.()
  }, [lightingMode])

  useEffect(() => {
    const stage = stageRef.current
    const webglHost = webglHostRef.current
    if (!stage || !webglHost) return

    const width = Math.max(stage.clientWidth, 1)
    const height = Math.max(stage.clientHeight, 1)
    const isMobile =
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth < 900 ||
      /Mobi|Android|iPhone|iPad/i.test(window.navigator.userAgent)

    const webglRenderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      powerPreference: 'high-performance',
    })
    webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.05 : 1.25))
    webglRenderer.setSize(width, height)
    webglHost.innerHTML = ''
    webglHost.appendChild(webglRenderer.domElement)

    const webglScene = new THREE.Scene()
    webglScene.background = new THREE.Color(0x060b0a)
    webglScene.fog = new THREE.FogExp2(0x060b0a, 0.013)

    const camera = new THREE.PerspectiveCamera(54, width / height, 0.1, 140)
    camera.position.copy(OVERVIEW_POS)
    camera.lookAt(OVERVIEW_LOOK)
    cameraRef.current = camera

    const textures = createStudioTextures(
      Math.min(4, webglRenderer.capabilities.getMaxAnisotropy()),
    )

    const postRig = setupPostProcessingAndLights(
      webglRenderer,
      webglScene,
      camera,
      width,
      height,
      isMobile,
    )
    postRigRef.current = postRig

    // 0. Grounded Contact AO Shadow Decals (22 props + 5 supercars in ONE InstancedMesh draw call!)
    const aoGeo = new THREE.PlaneGeometry(1, 1)
    aoGeo.rotateX(-Math.PI / 2)
    const aoMat = new THREE.MeshBasicMaterial({
      map: textures.contactAo,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
    const aoSpecs: [number, number, number, number, number][] = [
      // 5 Malibu Supercars (x, z, width, depth, rotY)
      [-2.56, -4.55, 2.55, 4.9, 0],
      [2.6, -4.55, 2.55, 4.9, 0],
      [7.4, -4.75, 2.5, 4.85, 0],
      [12.27, -4.45, 2.55, 4.9, 0],
      [16.42, -4.45, 2.55, 4.9, 0],
      // Core studio props & furniture
      [13.4, 0.2, 4.2, 5.4, 0], // Command desk
      [2.9, 0.0, 4.3, 4.3, 0], // Mark-II turntable
      [0.38, 2.15, 1.75, 1.75, 0], // Big Dum-E
      [1.38, 3.12, 1.05, 1.05, 0], // Red tank dolly
      [5.4, 4.2, 3.8, 2.1, 0.48], // Machinist bench
      [5.05, -0.75, 1.65, 2.25, Math.PI * 0.44], // TIG 265 welder
      [4.4, 11.15, 3.4, 1.7, 0], // 42U Compute racks
      [0.35, 7.65, 3.5, 1.4, 0.15], // Twin Snap-On cabinets
      [13.8, 5.85, 2.75, 1.95, -0.22], // Time-Loop drafting table
      [22.02, 11.4, 1.6, 1.2, 0], // Wurlitzer jukebox
      [23.3, 7.45, 3.2, 1.75, 0], // Lounge sofa
      [26.2, 9.2, 2.2, 3.4, 0], // Kitchen counter
      [-0.85, 4.15, 1.6, 1.05, 0.22], // Rolling cart 1
      [1.85, 5.25, 1.6, 1.05, -0.18], // Rolling cart 2
      [-3.8, 5.4, 1.6, 1.05, 0.85], // Rolling cart 3
      [-3.2, 7.2, 1.6, 1.05, 0.14], // Rolling cart 4
      [-2.15, 9.85, 1.6, 1.05, -0.32], // Rolling cart 5
    ]
    const aoInstances = new THREE.InstancedMesh(aoGeo, aoMat, aoSpecs.length)
    const aoDummy = new THREE.Object3D()
    aoSpecs.forEach(([ax, az, sx, sz, ry], idx) => {
      aoDummy.position.set(ax, 0.006, az)
      aoDummy.rotation.set(0, ry, 0)
      aoDummy.scale.set(sx, 1, sz)
      aoDummy.updateMatrix()
      aoInstances.setMatrixAt(idx, aoDummy.matrix)
    })
    aoInstances.instanceMatrix.needsUpdate = true
    aoInstances.renderOrder = 1
    webglScene.add(aoInstances)

    // 1. Mount Harix Command Desk + 5 Interactive Glass Monitors (Facing -X)
    const desk = buildCommandDesk(textures, OVERVIEW_POS)
    webglScene.add(desk.group)

    // Fallback walkable floor plane (in case user clicks floor while GLB streams)
    const fallbackFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(50, 32),
      new THREE.MeshBasicMaterial({ visible: false }),
    )
    fallbackFloor.rotation.x = -Math.PI / 2
    fallbackFloor.position.set(10, 0.002, 3)
    fallbackFloor.userData.isWalkableFloor = true
    webglScene.add(fallbackFloor)

    // 2. Mount Dum-E Machinist Bench & Exoskeleton Turntable + Smart TV
    const bench = buildMachinistBench(textures)
    webglScene.add(bench.group)

    const exoBay = buildExoskeletonBay(textures)
    const tvDisplay = createInteractiveTvDisplay(isMobile)
    tvDisplayRef.current = tvDisplay
    ;(exoBay.tvScreenPanel.material as THREE.Material).dispose()
    exoBay.tvScreenPanel.material = tvDisplay.material
    tvDisplay.drawFrame(tvChannelRef.current, 0)
    webglScene.add(exoBay.group)

    // 2B. Interactive 3D Workshop Basketball Stanchion & Shootout Game
    const basketballGame = new BasketballGame((state) => {
      basketballStateRef.current?.(state)
    })
    basketballGameRef.current = basketballGame
    webglScene.add(basketballGame.group)

    // 2C. Interactive 3D In-World Hologram Element & Suit Assembler Game
    const hologramGame = new HologramGame3D((state) => {
      hologramStateRef.current?.(state)
    })
    hologramGameRef.current = hologramGame
    webglScene.add(hologramGame.group)

    // Mount Mark-VII Bench Disassembly Limb (Fast Draco /models/suit.glb)
    const fallbackLower = buildSculpturalSuitFallback([
      new THREE.Plane(new THREE.Vector3(0, -1, 0), BENCH_LIMB_WORLD_Y + 0.54),
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -(BENCH_LIMB_WORLD_Y - 0.04)),
    ])
    bench.suitSlot.add(fallbackLower)

    let suitUnmounted = false
    let suitDone = false
    let glbFinished = false
    let glbProgressPct = 0
    let lastStatusLabel = 'STREAMING STUDIO ARCHITECTURE...'

    const emitCombinedProgress = (label?: string, forceError?: boolean) => {
      if (suitUnmounted) return
      if (label) lastStatusLabel = label
      if (forceError) {
        loadProgressRef.current?.(lastStatusLabel, 99)
        return
      }
      const glbShare = Math.min(80, Math.round(glbProgressPct * 0.8))
      const suitShare = suitDone ? 20 : 4
      const combined = Math.min(99, glbShare + suitShare)
      if (glbFinished && suitDone) {
        if (!isMobile) {
          loadProgressRef.current?.('COMPILING WEBGL SHADERS...', 99)
          webglRenderer.compile(webglScene, camera)
        }
        loadProgressRef.current?.('STUDIO ONLINE // 60 FPS', 100)
      } else {
        loadProgressRef.current?.(lastStatusLabel, combined)
      }
    }

    emitCombinedProgress('STREAMING STUDIO, MARK-II SLICED ARMOR & PROPS...')

    const starkDetails = buildStarkExpoDetails(textures)
    starkHoloCoreRef.current = starkDetails.holoCoreGroup
    webglScene.add(starkDetails.group)

    // 3. Stream Real Blender Workshop (.glb) + Real 1K PBR PolyHaven Props + Hero Sliced Mark-II
    const supercarMat = new THREE.MeshBasicMaterial({ visible: false })
    const supercarGeo = new THREE.BoxGeometry(2.6, 1.25, 2.2)
    const supercarColliders: THREE.Mesh[] = []
    for (const [cx, cz] of [[-2.56, -4.42], [2.6, -4.4], [7.4, -4.75], [12.27, -4.3], [16.42, -4.28]]) {
      const carBox = new THREE.Mesh(supercarGeo, supercarMat)
      carBox.position.set(cx, 0.65, cz)
      carBox.userData.interactiveId = 'supercar'
      webglScene.add(carBox)
      supercarColliders.push(carBox)
    }

    // Clickable Real Lamp Switch Proxy Colliders (touch any lamp -> toggles ON/OFF, zero shaking!)
    const lampProxyGeo = new THREE.SphereGeometry(0.45, 10, 8)
    const lampProxyMat = new THREE.MeshBasicMaterial({ visible: false })
    const lampColliders: THREE.Mesh[] = []
    for (const [lx, ly, lz, aid] of [
      [13.2, 0.96, 0.2, 'toggle-desk-lamp'],
      [2.9, 3.92, -0.95, 'toggle-bench-lamp'],
      [2.9, 3.92, 0.95, 'toggle-bench-lamp'],
      [5.4, 3.7, 4.2, 'toggle-bench-lamp'],
      [23.8, 2.75, 7.6, 'toggle-living-lamp'],
      [12.2, 2.85, 13.4, 'toggle-stair-lamp'],
    ] as [number, number, number, string][]) {
      const lm = new THREE.Mesh(lampProxyGeo, lampProxyMat)
      lm.position.set(lx, ly, lz)
      lm.userData.actionId = aid
      webglScene.add(lm)
      lampColliders.push(lm)
    }

    // Pooled Physical Interactive FX (CO2 extinguisher puff + coffee steam + supercar headlight flash)
    const makePuffPool = (count: number, color: number, size: number) => {
      const geo = new THREE.BufferGeometry()
      const pos = new Float32Array(count * 3)
      const vel = new Float32Array(count * 3)
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      const mat = new THREE.PointsMaterial({
        color,
        size,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
      const pts = new THREE.Points(geo, mat)
      pts.visible = false
      webglScene.add(pts)
      return { pts, geo, mat, vel, count, age: -1 }
    }
    const co2Puff = makePuffPool(28, 0xf1f5f9, 0.14)
    const steamPuff = makePuffPool(14, 0xe2e8f0, 0.065)
    const spawnPuff = (
      pool: ReturnType<typeof makePuffPool>,
      origin: [number, number, number],
      spread: number,
      upSpeed: number,
    ) => {
      pool.age = 0
      pool.pts.visible = true
      const attr = pool.geo.getAttribute('position') as THREE.BufferAttribute
      for (let i = 0; i < pool.count; i++) {
        attr.setXYZ(i, origin[0], origin[1], origin[2])
        pool.vel[i * 3] = (Math.random() - 0.5) * spread
        pool.vel[i * 3 + 1] = upSpeed * (0.6 + Math.random() * 0.8)
        pool.vel[i * 3 + 2] = (Math.random() - 0.5) * spread
      }
      attr.needsUpdate = true
    }

    const carHeadlightGeo = new THREE.PlaneGeometry(0.45, 0.28)
    const carHeadlightMat = new THREE.MeshBasicMaterial({
      color: 0xfff8dc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    const carFlashGroup = new THREE.Group()
    const hlLeft = new THREE.Mesh(carHeadlightGeo, carHeadlightMat)
    const hlRight = new THREE.Mesh(carHeadlightGeo, carHeadlightMat)
    hlLeft.position.set(-0.62, 0.58, 1.35)
    hlRight.position.set(0.62, 0.58, 1.35)
    carFlashGroup.add(hlLeft, hlRight)
    carFlashGroup.visible = false
    webglScene.add(carFlashGroup)
    let carFlashAge = -1

    const clickableProps: THREE.Object3D[] = [
      ...desk.monitorColliders,
      bench.robotCollider,
      bench.bootCollider,
      desk.chestCollider,
      exoBay.gantryCollider,
      exoBay.welderCollider,
      exoBay.dumeCollider,
      exoBay.serverCollider,
      exoBay.tvCollider,
      ...exoBay.extraColliders,
      starkDetails.holoTableCollider,
      starkDetails.jukeboxCollider,
      ...starkDetails.extraColliders,
      ...supercarColliders,
      ...lampColliders,
      basketballGame.hoopCollider,
    ]
    const walkableFloors: THREE.Object3D[] = [fallbackFloor]

    // Helper: synchronously upload static GLB ImageBitmaps to GPU then close CPU copies to slash renderer RAM!
    const sharedTexKeep = new Set<THREE.Texture>(Object.values(textures))
    const releaseCpuBitmaps = (root: THREE.Object3D) => {
      const seen = new Set<THREE.Texture>()
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const list = Array.isArray(obj.material) ? obj.material : [obj.material]
          list.forEach((m) => {
            if (!m) return
            Object.values(m).forEach((val) => {
              if (!(val instanceof THREE.Texture) || seen.has(val) || sharedTexKeep.has(val)) return
              seen.add(val)
              const img = val.image as (ImageBitmap & { close?: () => void }) | null | undefined
              if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
                const w = img.width
                const h = img.height
                val.userData.__origW = w
                val.userData.__origH = h
                webglRenderer.initTexture(val)
                img.close()
              }
            })
          })
        }
      })
    }

    // Release redundant CPU vertex TypedArrays for non-raycasted static meshes after GPU upload
    const freeStaticCpuGeometry = (root: THREE.Object3D, keepWalkable = false) => {
      const seen = new Set<THREE.BufferGeometry>()
      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh) || !obj.geometry || seen.has(obj.geometry)) return
        if (keepWalkable && obj.userData.isWalkableFloor) return
        if (obj.userData.interactiveId || obj.userData.actionId) return
        seen.add(obj.geometry)
        obj.geometry.computeBoundingSphere()
        obj.geometry.computeBoundingBox()
        const attrs = obj.geometry.attributes
        Object.keys(attrs).forEach((k) => {
          const attr = attrs[k]
          if (attr instanceof THREE.BufferAttribute && attr.array.byteLength > 2048) {
            attr.onUpload(() => {
              ;(attr as unknown as { array: Float32Array }).array = new Float32Array(0)
            })
          }
        })
      })
    }

    const loadedProps = loadStudioPropsAndMarkII({
      isMobile,
      benchSuitSlot: bench.suitSlot,
      sharedMetalNormal: textures.metalNormal,
      sharedMetalRoughness: textures.metalRoughness,
      onMarkIILoaded: () => {
        if (suitUnmounted) return
        suitDone = true
        postRig.requestShadowUpdate()
        emitCombinedProgress()
        wakeRenderRef.current?.()
      },
      onInteractablesAdded: (objs) => {
        objs.forEach((o) => clickableProps.push(o))
        releaseCpuBitmaps(loadedProps.propsGroup)
        postRig.requestShadowUpdate()
        wakeRenderRef.current?.()
      },
    })
    webglScene.add(loadedProps.propsGroup)

    const disposeBlenderWorkshop = loadBlenderWorkshop({
      textures,
      isMobile,
      onStageLoaded: (stageGroup, walkable, lightMats) => {
        webglScene.add(stageGroup)
        walkable.forEach((m) => walkableFloors.push(m))
        lightMatsRef.current = lightMats
        postRig.setLightingMode(lightingModeRef.current, lightMats)
        releaseCpuBitmaps(stageGroup)
        freeStaticCpuGeometry(stageGroup, true)
        postRig.requestShadowUpdate()
        wakeRenderRef.current?.()
      },
      onVehiclesLoaded: (vehiclesGroup) => {
        webglScene.add(vehiclesGroup)
        releaseCpuBitmaps(vehiclesGroup)
        freeStaticCpuGeometry(vehiclesGroup, false)
        postRig.requestShadowUpdate()
        wakeRenderRef.current?.()
        emitCombinedProgress('CALIBRATING STUDIO LIGHTING...')
      },
      onProgress: (label, percent) => {
        glbProgressPct = Math.max(glbProgressPct, percent)
        if (percent >= 100) {
          glbFinished = true
        }
        emitCombinedProgress(label)
      },
      onError: (err) => {
        console.error('Blender GLB stream error:', err)
        emitCombinedProgress('STUDIO GLB LOAD FAILED — CHECK CONSOLE', true)
      },
    })

    // 4. Hybrid WebGL Canvas-Atlas Screens (0 CSS3DRenderer DOM compositor RAM!) + Camera Presets
    const deskAtlas = createDeskScreenTextures(WORKSTATIONS)
    desk.group.updateMatrixWorld(true)
    const monitorPresets: CameraPreset[] = []
    const worldPos = new THREE.Vector3()
    const worldQuat = new THREE.Quaternion()
    desk.monitorAnchors.forEach((anchor, idx) => {
      anchor.getWorldPosition(worldPos)
      anchor.getWorldQuaternion(worldQuat)

      const pane = desk.monitorColliders[idx]
      const screenMat = new THREE.MeshBasicMaterial({
        map: deskAtlas.textures[idx],
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
      pane.material = screenMat

      const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(worldQuat)
      monitorPresets.push({
        id: `monitor-${idx}`,
        label: WORKSTATIONS[idx].shortName,
        pos: worldPos.clone().add(normal.multiplyScalar(1.18)),
        look: worldPos.clone(),
      })
    })

    const presetsMap: Record<PresetId, CameraPreset> = {
      overview: {
        id: 'overview',
        label: 'COMMAND CHAIR',
        pos: OVERVIEW_POS.clone(),
        look: OVERVIEW_LOOK.clone(),
      },
      'monitor-0': monitorPresets[0],
      'monitor-1': monitorPresets[1],
      'monitor-2': monitorPresets[2],
      'monitor-3': monitorPresets[3],
      'monitor-4': monitorPresets[4],
      bench: {
        id: 'bench',
        label: 'MACHINIST BENCH',
        pos: bench.inspectPos,
        look: bench.inspectLook,
      },
      gantry: {
        id: 'gantry',
        label: 'MARK-VII GANTRY',
        pos: exoBay.inspectPos,
        look: exoBay.inspectLook,
      },
      workshop: {
        id: 'workshop',
        label: 'WORKSHOP TOOLS BAY',
        pos: new THREE.Vector3(3.6, 1.75, 4.2),
        look: new THREE.Vector3(-1.6, 1.0, 9.2),
      },
      cars: {
        id: 'cars',
        label: 'SUPERCARS BAY',
        pos: new THREE.Vector3(10.5, 1.75, 0.6),
        look: new THREE.Vector3(12.8, 0.9, -4.3),
      },
      lounge: {
        id: 'lounge',
        label: 'LOUNGE & KITCHEN',
        pos: new THREE.Vector3(18.0, 1.75, 4.5),
        look: new THREE.Vector3(24.0, 1.0, 7.6),
      },
      'watch-tv': {
        id: 'watch-tv',
        label: 'SOFA TV VIEW',
        pos: new THREE.Vector3(23.35, 1.06, 6.24),
        look: new THREE.Vector3(24.24, 1.72, 11.53),
      },
      basketball: {
        id: 'basketball',
        label: 'WORKSHOP HOOPS',
        pos: new THREE.Vector3(-0.95, 1.62, 2.2),
        look: new THREE.Vector3(-4.52, 2.55, 2.2),
      },
      hologram: {
        id: 'hologram',
        label: 'HOLOGRAM TABLE GAME',
        pos: new THREE.Vector3(14.55, 1.58, 7.35),
        look: new THREE.Vector3(13.8, 1.25, 5.85),
      },
    }
    presetsMapRef.current = presetsMap

    const navigator = new StudioNavigator(
      camera,
      stage,
      webglScene,
      () => {
        releasePresetRef.current()
      },
      () => {
        wakeRenderRef.current?.()
      },
    )
    navigatorRef.current = navigator

    // Interactive 3D Trigger States
    let arcRippleAge = -1
    let exoPulseAge = -1
    let weldBurstAge = -1
    let tigHighFreq = false
    let scheduleWeldTimer = () => {}
    let wakeRender = () => {}

    const triggerWeldBurst = () => {
      weldBurstAge = 0
      const posAttr = bench.weldSparks.geometry.getAttribute(
        'position',
      ) as THREE.BufferAttribute
      for (let i = 0; i < posAttr.count; i++) {
        posAttr.setXYZ(i, 0.18, 1.12, 0.12)
        bench.sparkVelocities[i * 3] = (Math.random() - 0.5) * 1.9
        bench.sparkVelocities[i * 3 + 1] = 0.75 + Math.random() * 1.85
        bench.sparkVelocities[i * 3 + 2] = (Math.random() - 0.5) * 1.9
      }
      posAttr.needsUpdate = true
    }

    const raycaster = new THREE.Raycaster()
    const pointerNdc = new THREE.Vector2()
    const tmpAimPoint = new THREE.Vector3()
    const frustum = new THREE.Frustum()
    const projScreenMatrix = new THREE.Matrix4()
    const tvSphere = new THREE.Sphere(new THREE.Vector3(24.24, 1.77, 11.5), 1.45)
    let hoveredId: InteractiveId | null = null
    let lastHoverRayMs = 0

    const updateReticleDom = (label: string | null, x = 0, y = 0) => {
      const el = reticleElRef.current
      if (!el) return
      if (!label) {
        if (lastReticleLabelRef.current !== null) {
          lastReticleLabelRef.current = null
          el.style.display = 'none'
          stage.style.cursor = 'grab'
        }
        return
      }
      if (lastReticleLabelRef.current !== label) {
        lastReticleLabelRef.current = label
        el.textContent = label
        el.style.display = 'block'
        stage.style.cursor = 'pointer'
      }
      el.style.transform = `translate3d(${Math.round(x + 14)}px, ${Math.round(y - 18)}px, 0)`
    }

    const onPointerMove = (e: PointerEvent) => {
      const targetEl = e.target as HTMLElement | null
      if (targetEl && targetEl.closest('.holo-screen')) {
        hoveredId = null
        hologramGame.setHoveredNode(-1)
        updateReticleDom(null)
        return
      }

      const nowMs = performance.now()
      const rect = stage.getBoundingClientRect()
      const rx = e.clientX - rect.left
      const ry = e.clientY - rect.top

      if (basketballGame.isRunning()) {
        hoveredId = null
        updateReticleDom('AIM & CLICK ANYWHERE TO SHOOT', rx, ry)
        return
      }

      if (nowMs - lastHoverRayMs < 36) {
        if (lastReticleLabelRef.current) {
          updateReticleDom(lastReticleLabelRef.current, rx, ry)
        }
        return
      }
      lastHoverRayMs = nowMs

      const nx = (rx / Math.max(rect.width, 1) - 0.5) * 2
      const ny = (ry / Math.max(rect.height, 1) - 0.5) * 2
      pointerNdc.set(nx, -ny)
      raycaster.setFromCamera(pointerNdc, camera)

      if (hologramGame.isRunning()) {
        const holoHits = raycaster.intersectObjects(hologramGame.colliders, false)
        if (holoHits.length > 0) {
          const idx = holoHits[0].object.userData.holoNodeIndex as number
          hoveredId = null
          hologramGame.setHoveredNode(idx)
          updateReticleDom('CAPTURE QUANTUM TACHYON [CLICK]', rx, ry)
        } else {
          hologramGame.setHoveredNode(-1)
          updateReticleDom(null)
        }
        return
      }

      const hits = raycaster.intersectObjects(clickableProps, false)
      const monitorHit = hits.find((h) => h.object.userData.monitorIndex !== undefined)
      const actionHit = hits.find((h) => h.object.userData.actionId)
      const propHit = hits.find((h) => h.object.userData.interactiveId)
      if (monitorHit) {
        const mIdx = monitorHit.object.userData.monitorIndex as number
        const st = WORKSTATIONS[mIdx]
        hoveredId = null
        updateReticleDom(`${st.code} // ${st.shortName} · Click to Open Console`, rx, ry)
      } else if (actionHit) {
        const aid = actionHit.object.userData.actionId as string
        hoveredId = null
        updateReticleDom(
          aid === 'hologram-game'
            ? 'Illuminated Drafting Table · Time-Loop Game'
            : aid === 'jukebox-hifi'
              ? 'Wurlitzer 1015 · Toggle Neon Lights'
              : aid === 'toggle-desk-lamp'
                ? 'Desk Core Lamp · Click to Switch On/Off'
                : aid === 'toggle-bench-lamp'
                  ? 'Bay Work Lamp · Click to Switch On/Off'
                  : aid === 'toggle-living-lamp'
                    ? 'Lounge Downlights · Click to Switch On/Off'
                    : aid === 'toggle-stair-lamp'
                      ? 'Stairwell Lamp · Click to Switch On/Off'
                      : 'Holo-Basketball Hoop · Click to Play / Turn Off',
          rx,
          ry,
        )
      } else if (propHit) {
        const id = propHit.object.userData.interactiveId as InteractiveId
        if (hoveredId !== id) {
          hoveredId = id
          playHudSfx('hover', sfxRef.current)
        }
        updateReticleDom(RETICLE_LABELS[id], rx, ry)
      } else if (lastReticleLabelRef.current !== null || hoveredId !== null) {
        hoveredId = null
        updateReticleDom(null)
      }
    }

    let propClickIdx = 0

    const onStageContextMenu = (e: MouseEvent) => {
      if (basketballGame.isRunning()) {
        e.preventDefault()
        basketballGame.stop()
        playHudSfx('reset', sfxRef.current)
        propTriggerRef.current?.('Basketball Turned Off')
      }
    }

    const onStageClick = (e: MouseEvent) => {
      if (navigator.wasDragGesture()) return
      const targetEl = e.target as HTMLElement | null
      if (targetEl && targetEl.closest('.holo-screen')) return

      const rect = stage.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2
      pointerNdc.set(nx, -ny)
      raycaster.setFromCamera(pointerNdc, camera)

      if (basketballGame.isRunning()) {
        const planeHits = raycaster.intersectObject(basketballGame.shootCollider, false)
        if (planeHits.length > 0) {
          tmpAimPoint.copy(planeHits[0].point)
        } else {
          tmpAimPoint.copy(raycaster.ray.origin).addScaledVector(raycaster.ray.direction, 4.0)
        }
        basketballGame.shootAtPoint(camera.position, tmpAimPoint)
        playHudSfx('tick', sfxRef.current)
        return
      }

      if (hologramGame.isRunning()) {
        const holoHits = raycaster.intersectObjects(hologramGame.colliders, false)
        if (holoHits.length > 0) {
          const idx = holoHits[0].object.userData.holoNodeIndex as number
          const res = hologramGame.clickNode(idx)
          playHudSfx(res.locked ? 'focus' : 'tick', sfxRef.current)
          if (res.solvedAll) {
            puzzleFlashRef.current = 2.0
            starkDetails.holoCoreGroup.visible = true
            propTriggerRef.current?.('TIME-HEIST QUANTUM LOOP SYNCHRONIZED!')
          } else if (res.stageCleared) {
            puzzleFlashRef.current = 1.4
            propTriggerRef.current?.('EIGEN-STAGE CLEARED (+12s WARP BONUS)!')
          } else if (res.locked) {
            propTriggerRef.current?.(
              res.combo > 2
                ? `TACHYON LOCKED · COMBO ×${res.combo - 1}!`
                : 'QUANTUM TACHYON CAPTURED!',
            )
          }
          return
        }
        hologramGame.resetComboMiss()
        return
      }

      const hits = raycaster.intersectObjects(clickableProps, false)
      if (hits.length === 0) {
        const floorHits = raycaster.intersectObjects(walkableFloors, false)
        if (floorHits.length > 0 && floorHits[0].object.userData.isWalkableFloor) {
          navigator.walkToFloorPoint(floorHits[0].point)
          playHudSfx('tick', sfxRef.current)
        }
        return
      }

      const monitorHit = hits.find((h) => h.object.userData.monitorIndex !== undefined)
      if (monitorHit) {
        const mIdx = monitorHit.object.userData.monitorIndex as number
        playHudSfx('focus', sfxRef.current)
        onSelectMonitorRef.current(mIdx)
        return
      }

      const actionHit = hits.find((h) => h.object.userData.actionId)
      if (actionHit) {
        const aid = actionHit.object.userData.actionId as string
        playHudSfx('focus', sfxRef.current)
        if (aid === 'hologram-game') {
          openHologramGameRef.current?.()
        } else if (aid === 'jukebox-hifi') {
          const isOn = postRig.toggleLamp('jukebox')
          propTriggerRef.current?.(isOn ? 'Wurlitzer Neon Glow · ON' : 'Wurlitzer Neon Glow · OFF')
        } else if (aid === 'toggle-desk-lamp') {
          const isOn = postRig.toggleLamp('desk')
          propTriggerRef.current?.(isOn ? 'Command Desk Lamp · ON' : 'Command Desk Lamp · OFF')
        } else if (aid === 'toggle-bench-lamp') {
          const isOn = postRig.toggleLamp('bench')
          propTriggerRef.current?.(isOn ? 'Workshop Bay Lights · ON' : 'Workshop Bay Lights · OFF')
        } else if (aid === 'toggle-living-lamp') {
          const isOn = postRig.toggleLamp('living')
          propTriggerRef.current?.(isOn ? 'Lounge Downlights · ON' : 'Lounge Downlights · OFF')
        } else if (aid === 'toggle-stair-lamp') {
          const isOn = postRig.toggleLamp('stair')
          propTriggerRef.current?.(isOn ? 'Stairwell Lamp · ON' : 'Stairwell Lamp · OFF')
        } else if (aid === 'basketball-hoop') {
          navigator.enterFreeRoam()
          basketballGame.startFromCamera(camera)
          propTriggerRef.current?.('Holo-Basketball Live · Aim & Click Anywhere to Shoot! (Right-Click / [B] to Turn Off)')
        }
        wakeRender()
        return
      }

      const first = hits[0]
      const id = first.object.userData.interactiveId as InteractiveId | undefined
      if (!id) return

      const quip = STUDIO_PROP_QUIPS[id]
      if (quip) {
        propClickIdx = (propClickIdx + 1) % quip.funMessages.length
        if (quip.clueStep && quip.clueToken) {
          missionClueRef.current?.(quip.clueStep, quip.label, quip.clueToken, quip.nextHint)
        } else {
          propTriggerRef.current?.(quip.funMessages[propClickIdx])
        }
      }

      // Realistic object-specific physical responses (zero goofy shaking/hopping!)
      if (id === 'robot-arm') {
        triggerWeldBurst()
        scheduleWeldTimer()
        playHudSfx('focus', sfxRef.current)
      } else if (id === 'exo-gantry') {
        exoPulseAge = 0
        playHudSfx('focus', sfxRef.current)
      } else if (id === 'extinguisher') {
        spawnPuff(co2Puff, [first.point.x, first.point.y + 0.35, first.point.z], 0.9, 1.35)
        playHudSfx('tick', sfxRef.current)
      } else if (id === 'desk-coffee') {
        spawnPuff(steamPuff, [first.point.x, first.point.y + 0.08, first.point.z], 0.14, 0.42)
        playHudSfx('tick', sfxRef.current)
      } else if (id === 'supercar') {
        carFlashGroup.position.set(first.object.position.x, 0, first.object.position.z)
        carFlashGroup.visible = true
        carFlashAge = 0
        playHudSfx('focus', sfxRef.current)
      } else if (id === 'crates-tools') {
        const isOn = postRig.toggleLamp('bench')
        propTriggerRef.current?.(isOn ? 'Bench Task Light · ON' : 'Bench Task Light · OFF')
        playHudSfx('tick', sfxRef.current)
      } else if (id === 'lounge-prop') {
        const isOn = postRig.toggleLamp('living')
        propTriggerRef.current?.(isOn ? 'Lounge Downlights · ON' : 'Lounge Downlights · OFF')
        playHudSfx('tick', sfxRef.current)
      } else if (id === 'equations-board' || id === 'bench-boot') {
        puzzleFlashRef.current = 1.2
        playHudSfx('tick', sfxRef.current)
      } else if (id === 'tig-welder') {
        tigHighFreq = !tigHighFreq
        propTriggerRef.current?.(tigHighFreq ? 'TIG Welder · HIGH-FREQ PULSE ON' : 'TIG Welder · STANDARD DC')
        playHudSfx('tick', sfxRef.current)
      } else if (id === 'server-racks') {
        arcRippleAge = 0
        playHudSfx('focus', sfxRef.current)
      } else if (id === 'tv-hyle') {
        const nextCh = (tvChannelRef.current + 1) % TV_CHANNELS.length
        tvChannelRef.current = nextCh
        cycleTvChannelRef.current?.(nextCh)
        tvDisplay.activateLive(nextCh)
        tvDisplay.drawFrame(nextCh, performance.now() * 0.001, true, 0)
        propTriggerRef.current?.(`${TV_CHANNELS[nextCh].code} · ${TV_CHANNELS[nextCh].title}`)
        playHudSfx('focus', sfxRef.current)
        inspectArtifactRef.current?.('tv-hyle')
      }
      wakeRender()
    }

    stage.addEventListener('pointermove', onPointerMove)
    stage.addEventListener('click', onStageClick)
    stage.addEventListener('contextmenu', onStageContextMenu)

    let currentAspect = width / height
    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(stage.clientWidth, 1)
      const h = Math.max(stage.clientHeight, 1)
      currentAspect = w / h
      camera.aspect = currentAspect
      camera.updateProjectionMatrix()
      webglRenderer.setSize(w, h)
      postRig.setSize(w, h)
    })
    resizeObserver.observe(stage)

    // Expanded read-only VRAM/RAM + Idle CPU diagnostic hook
    let lastInputMs = performance.now()
    let hasRenderedOnce = false
    let lastFrameMs = 0
    let rafActive = false
    let frameId = 0
    let weldTimerId = 0
    let prevTime = performance.now()
    let frameCount = 0
    let lastNavSig = ''

    const propAnimsActive = () => co2Puff.age >= 0 || steamPuff.age >= 0 || carFlashAge >= 0

    const computeBusyReasons = (now: number): string[] => {
      const reasons: string[] = []
      if (!hasRenderedOnce) reasons.push('first-frame')
      if (now - lastInputMs < 1500) reasons.push('input')
      if (navigator.isMoving()) reasons.push('nav-moving')
      if (basketballGame.isRunning()) reasons.push('basketball')
      if (hologramGame.isRunning()) reasons.push('hologram')
      if (propAnimsActive()) reasons.push('prop-fx')
      if (weldBurstAge >= 0) reasons.push('weld')
      if (arcRippleAge >= 0) reasons.push('arc-ripple')
      if (exoPulseAge >= 0) reasons.push('exo-pulse')
      if (puzzleFlashRef.current > 0) reasons.push('puzzle-flash')
      if (tvDisplay.isHlsActive()) reasons.push('hls')
      return reasons
    }

    const perfTarget = window as unknown as {
      __HARIX_PERF__?: () => {
        memory: { geometries: number; textures: number }
        render: { calls: number; triangles: number }
        lights: {
          totalLights: number
          shadowCasters: number
          estShadowVramMB: number
          estComposerVramMB: number
          isSoftwareGpu: boolean
        }
        estTextureVramMB: number
        estTotalGpuMB: number
        hlsActive: boolean
        css3dActiveCount: number
        isBusy: boolean
        isBusyReason: string[]
        lastFrameMs: number
        isSoftwareGpu: boolean
        rafMode: 'active' | 'idle'
        jsHeapMB: number | null
      }
    }
    perfTarget.__HARIX_PERF__ = () => {
      const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
      const texSet = new Set<THREE.Texture>(Object.values(textures))
      deskAtlas.textures.forEach((t) => texSet.add(t))
      webglScene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const list = Array.isArray(obj.material) ? obj.material : [obj.material]
          list.forEach((m) => {
            if (!m) return
            Object.values(m).forEach((v) => {
              if (v instanceof THREE.Texture) texSet.add(v)
            })
          })
        }
      })
      let texBytes = 0
      texSet.forEach((t) => {
        const img = t.image as { width?: number; height?: number } | null | undefined
        const w = (t.userData.__origW as number | undefined) ?? img?.width ?? 0
        const h = (t.userData.__origH as number | undefined) ?? img?.height ?? 0
        if (w && h) {
          const bytesPerPx = (t as THREE.CompressedTexture).isCompressedTexture ? 0.75 : 4
          texBytes += w * h * bytesPerPx * (t.generateMipmaps ? 1.3333 : 1)
        }
      })
      const estTextureVramMB = Math.round((texBytes / 1048576) * 100) / 100
      const lights = postRig.getLightStats()
      const reasons = computeBusyReasons(performance.now())
      return {
        memory: {
          geometries: webglRenderer.info.memory.geometries,
          textures: webglRenderer.info.memory.textures,
        },
        render: {
          calls: webglRenderer.info.render.calls,
          triangles: webglRenderer.info.render.triangles,
        },
        lights,
        estTextureVramMB,
        estTotalGpuMB:
          Math.round((estTextureVramMB + lights.estShadowVramMB + lights.estComposerVramMB) * 100) / 100,
        hlsActive: tvDisplay.isHlsActive(),
        css3dActiveCount: 0,
        isBusy: reasons.length > 0,
        isBusyReason: reasons,
        lastFrameMs: Math.round(lastFrameMs * 100) / 100,
        isSoftwareGpu: lights.isSoftwareGpu,
        rafMode: rafActive ? 'active' : 'idle',
        jsHeapMB: mem ? Math.round((mem.usedJSHeapSize / 1048576) * 10) / 10 : null,
      }
    }

    scheduleWeldTimer = () => {
      if (weldTimerId) window.clearTimeout(weldTimerId)
      if (document.hidden || suitUnmounted) return
      weldTimerId = window.setTimeout(() => {
        weldTimerId = 0
        if (!document.hidden && !suitUnmounted && weldBurstAge < 0) {
          triggerWeldBurst()
          wakeRender()
        }
        scheduleWeldTimer()
      }, 6500)
    }

    wakeRender = () => {
      lastInputMs = performance.now()
      if (document.hidden || suitUnmounted || rafActive) return
      prevTime = performance.now()
      rafActive = true
      frameId = requestAnimationFrame(animate)
    }
    wakeRenderRef.current = wakeRender

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafActive) {
          cancelAnimationFrame(frameId)
          rafActive = false
        }
        if (weldTimerId) {
          window.clearTimeout(weldTimerId)
          weldTimerId = 0
        }
      } else {
        scheduleWeldTimer()
        wakeRender()
      }
    }

    const markActive = () => {
      wakeRender()
    }
    window.addEventListener('pointerdown', markActive, { passive: true })
    window.addEventListener('keydown', markActive, { passive: true })
    window.addEventListener('wheel', markActive, { passive: true })
    window.addEventListener('resize', markActive, { passive: true })
    stage.addEventListener('pointermove', markActive, { passive: true })
    document.addEventListener('visibilitychange', onVisibilityChange)

    const animate = (now: number) => {
      rafActive = false
      if (document.hidden || suitUnmounted) return

      const dt = Math.min((now - prevTime) / 1000, 0.05)
      prevTime = now
      const tSec = now * 0.001

      const reasons = computeBusyReasons(now)
      if (reasons.length === 0) {
        return
      }

      const frameStart = performance.now()
      hasRenderedOnce = true

      navigator.update(dt, currentAspect)
      hologramGame.update(dt, tSec)
      basketballGame.update(dt, (pts, streak, isSwish) => {
        playHudSfx('focus', sfxRef.current)
        propTriggerRef.current?.(
          `${isSwish ? 'SWISH ' : ''}+${pts} PTS // STREAK ×${streak}`,
        )
      })

      // Spin 3D Hologram Light-Table core smoothly
      starkDetails.holoCoreGroup.rotation.y += dt * (puzzleFlashRef.current > 0 ? 2.4 : 0.75)
      starkDetails.holoCoreGroup.position.y = 1.32 + Math.sin(tSec * 1.8) * 0.045
      starkDetails.holoLight.intensity =
        puzzleFlashRef.current > 0
          ? 3.8 + Math.sin(tSec * 12) * 0.8
          : 2.0 + Math.sin(tSec * 2.2) * 0.25

      if (exoPulseAge >= 0) {
        exoPulseAge += dt
        const pulse = Math.sin(Math.min(1, exoPulseAge / 1.4) * Math.PI)
        loadedProps.pulseReactor(pulse)
        if (exoPulseAge > 1.4) {
          exoPulseAge = -1
          loadedProps.pulseReactor(0)
        }
      }

      // Tick physical CO2 puff, coffee steam & supercar headlight flash
      const stepPuff = (pool: ReturnType<typeof makePuffPool>, maxAge: number, drag: number) => {
        if (pool.age < 0) return
        pool.age += dt
        const env = Math.max(0, 1 - pool.age / maxAge)
        pool.mat.opacity = env * 0.72
        const attr = pool.geo.getAttribute('position') as THREE.BufferAttribute
        for (let i = 0; i < pool.count; i++) {
          attr.setXYZ(
            i,
            attr.getX(i) + pool.vel[i * 3] * dt,
            attr.getY(i) + pool.vel[i * 3 + 1] * dt,
            attr.getZ(i) + pool.vel[i * 3 + 2] * dt,
          )
          pool.vel[i * 3] *= drag
          pool.vel[i * 3 + 2] *= drag
        }
        attr.needsUpdate = true
        if (pool.age >= maxAge) {
          pool.age = -1
          pool.pts.visible = false
          pool.mat.opacity = 0
        }
      }
      stepPuff(co2Puff, 0.95, 0.94)
      stepPuff(steamPuff, 1.4, 0.98)

      if (carFlashAge >= 0) {
        carFlashAge += dt
        const dbl =
          (carFlashAge < 0.16 ? 1 : carFlashAge > 0.24 && carFlashAge < 0.44 ? 1 : 0) *
          Math.max(0, 1 - carFlashAge / 0.85)
        carHeadlightMat.opacity = dbl * 0.88
        if (carFlashAge > 0.85) {
          carFlashAge = -1
          carHeadlightMat.opacity = 0
          carFlashGroup.visible = false
        }
      }

      if (arcRippleAge >= 0) {
        arcRippleAge += dt
        desk.chestLight.intensity = 0.4 + Math.max(0, 1 - arcRippleAge) * 0.8
        if (arcRippleAge > 1.2) arcRippleAge = -1
      } else if (puzzleFlashRef.current > 0) {
        puzzleFlashRef.current = Math.max(0, puzzleFlashRef.current - dt)
        desk.chestLight.intensity = 0.65 + Math.sin(tSec * 12) * 0.35
      } else {
        desk.chestLight.intensity = 0.28 + Math.sin(tSec * 2.0) * 0.05
      }

      if (weldBurstAge >= 0) {
        weldBurstAge += dt
        const burstEnv = Math.max(0, 1 - weldBurstAge / 0.85)
        bench.robotShoulder.rotation.z = Math.sin(weldBurstAge * 9) * 0.1 * burstEnv
        bench.robotElbow.rotation.z = -Math.sin(weldBurstAge * 11) * 0.14 * burstEnv
        bench.robotWrist.rotation.z = Math.sin(weldBurstAge * 18) * 0.24 * burstEnv

        bench.weldSparkLight.intensity = burstEnv * (7 + Math.random() * 10)
        ;(bench.weldCoreMesh.material as THREE.MeshBasicMaterial).opacity = burstEnv * 0.95
        bench.weldCoreMesh.scale.setScalar(0.85 + Math.random() * 0.55)
        bench.weldRayCross.rotation.z = tSec * 4.2
        bench.weldRayCross.children.forEach((c) => {
          ;((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = burstEnv * 0.72
        })
        const sparkMat = bench.weldSparks.material as THREE.PointsMaterial
        sparkMat.opacity = burstEnv

        const posAttr = bench.weldSparks.geometry.getAttribute(
          'position',
        ) as THREE.BufferAttribute
        for (let i = 0; i < posAttr.count; i++) {
          const px = posAttr.getX(i) + bench.sparkVelocities[i * 3] * dt
          const py = posAttr.getY(i) + bench.sparkVelocities[i * 3 + 1] * dt
          const pz = posAttr.getZ(i) + bench.sparkVelocities[i * 3 + 2] * dt
          bench.sparkVelocities[i * 3 + 1] -= 4.8 * dt
          posAttr.setXYZ(i, px, Math.max(0.9, py), pz)
        }
        posAttr.needsUpdate = true

        if (weldBurstAge > 0.9) {
          weldBurstAge = -1
          bench.weldSparkLight.intensity = 0
          sparkMat.opacity = 0
          ;(bench.weldCoreMesh.material as THREE.MeshBasicMaterial).opacity = 0
          bench.weldRayCross.children.forEach((c) => {
            ;((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0
          })
        }
      } else {
        bench.robotWrist.rotation.z = Math.sin(tSec * 1.4) * 0.06
      }

      camera.updateMatrixWorld()
      projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      frustum.setFromProjectionMatrix(projScreenMatrix)

      const tvVisible = frustum.intersectsSphere(tvSphere)
      tvDisplay.drawFrame(tvChannelRef.current, tSec, tvVisible, dt)

      frameCount += 1
      if (frameCount % 12 === 0) {
        const navSt = navigator.getState()
        const sig = `${navSt.zoneName}|${navSt.mode}|${navSt.activePresetId}|${navSt.pointerLocked}|${navSt.x.toFixed(1)}|${navSt.y.toFixed(1)}|${navSt.z.toFixed(1)}`
        if (sig !== lastNavSig) {
          lastNavSig = sig
          navTelemetryRef.current(navSt)
        }
      }

      postRig.render(tSec)
      lastFrameMs = performance.now() - frameStart

      // Continue scheduling ONLY while actively busy; halt rAF completely when idle!
      if (computeBusyReasons(performance.now()).length > 0 && !document.hidden && !suitUnmounted) {
        rafActive = true
        frameId = requestAnimationFrame(animate)
      }
    }

    scheduleWeldTimer()
    wakeRender()

    return () => {
      suitUnmounted = true
      wakeRenderRef.current = null
      if (rafActive) cancelAnimationFrame(frameId)
      if (weldTimerId) window.clearTimeout(weldTimerId)
      delete perfTarget.__HARIX_PERF__
      window.removeEventListener('pointerdown', markActive)
      window.removeEventListener('keydown', markActive)
      window.removeEventListener('wheel', markActive)
      window.removeEventListener('resize', markActive)
      stage.removeEventListener('pointermove', markActive)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      stage.removeEventListener('pointermove', onPointerMove)
      stage.removeEventListener('click', onStageClick)
      stage.removeEventListener('contextmenu', onStageContextMenu)
      resizeObserver.disconnect()
      navigator.dispose()
      deskAtlas.dispose()
      disposeBlenderWorkshop()
      loadedProps.dispose()
      exoBay.dispose()
      starkDetails.dispose()
      basketballGame.dispose()
      hologramGame.dispose()
      tvDisplayRef.current = null
      tvDisplay.dispose()
      disposeStudioTextures(textures)
      postRig.dispose()

      const geos = new Set<THREE.BufferGeometry>()
      const mats = new Set<THREE.Material>()
      webglScene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.LineSegments ||
          obj instanceof THREE.Line ||
          obj instanceof THREE.Points
        ) {
          if (obj.geometry) geos.add(obj.geometry)
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m && mats.add(m))
          } else if (obj.material) {
            mats.add(obj.material)
          }
        }
      })
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      webglRenderer.dispose()
    }
  }, [])

  return (
    <div
      ref={stageRef}
      style={{ touchAction: 'none', cursor: 'grab' }}
      className="relative h-full w-full overflow-hidden bg-[#0B0E14]"
    >
      <div ref={webglHostRef} className="absolute inset-0 z-[1]" />

      <div
        ref={reticleElRef}
        style={{ display: 'none', left: 0, top: 0 }}
        className="vision-glass-subtle pointer-events-none fixed z-40 rounded-full px-3 py-1 text-[11px] font-medium text-white/95 shadow-lg will-change-transform"
      />
    </div>
  )
})
