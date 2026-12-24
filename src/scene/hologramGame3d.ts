import * as THREE from 'three'

export interface HologramGame3DState {
  active: boolean
  stage: number
  lockedCount: number
  totalNodes: number
  score: number
  combo: number
  moves: number
  timeLeft: number
  mobiusInverted: boolean
  eigenPhase: number // 0..100 tuning needle
  timeWarps: number
  solvedAll: boolean
}

interface TachyonNode {
  id: number
  mesh: THREE.Mesh
  angle: number
  radius: number
  height: number
  speed: number
  captured: boolean
  captureAnim: number
  homePos: THREE.Vector3
}

/**
 * Interactive 3D Inverted Möbius Strip & Time-Loop Quantum Accelerator (Endgame Table Ref b2b2f1e7).
 * Uses zero per-frame/per-stage allocations and ZERO dynamic PointLights so Three.js
 * shader programs NEVER recompile mid-game — guaranteeing rock-solid 60 FPS with zero freezes.
 */
export class HologramGame3D {
  readonly group = new THREE.Group()
  readonly colliders: THREE.Mesh[] = []

  private coreGroup = new THREE.Group()
  private mobiusWire: THREE.Mesh
  private eigenRingA: THREE.Mesh
  private eigenRingB: THREE.Mesh
  private eigenRingC: THREE.Mesh
  private pulseRing: THREE.Mesh
  private mobiusMat: THREE.MeshBasicMaterial
  private coreSphereMat: THREE.MeshBasicMaterial

  private tachyons: TachyonNode[] = []
  private hoveredNodeIdx = -1
  private timerAccum = 0
  private eigenPhaseFloat = 15
  private timeScaleDir = 1
  private state: HologramGame3DState = {
    active: false,
    stage: 1,
    lockedCount: 0,
    totalNodes: 6,
    score: 0,
    combo: 1,
    moves: 0,
    timeLeft: 60,
    mobiusInverted: false,
    eigenPhase: 15,
    timeWarps: 0,
    solvedAll: false,
  }
  private onStateChange: (state: HologramGame3DState) => void

  // Permanently pooled shared resources (zero runtime alloc/dispose stalls!)
  private tachyonGeo = new THREE.OctahedronGeometry(0.11, 0)
  private matTachyonIdle = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.9,
  })
  private matTachyonHover = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    wireframe: false,
    transparent: true,
    opacity: 0.96,
  })
  private matTachyonLocked = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    wireframe: false,
    transparent: true,
    opacity: 0.9,
  })
  private matRingDefault = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.78,
  })
  private matRingInverted = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.92,
  })

  constructor(onStateChange: (state: HologramGame3DState) => void) {
    this.onStateChange = onStateChange
    this.group.position.set(13.8, 0.88, 5.85)
    this.group.rotation.y = -0.22
    this.group.visible = false

    // Center Inverted Möbius Time-Travel Lattice (Ref b2b2f1e7.jpg)
    this.coreGroup.position.set(0, 0.52, 0)
    this.mobiusMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      wireframe: true,
      transparent: true,
      opacity: 0.78,
    })
    this.mobiusWire = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.24, 0.055, 44, 8, 2, 3),
      this.mobiusMat,
    )

    this.coreSphereMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.85,
    })
    const quantumNucleus = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), this.coreSphereMat)

    this.eigenRingA = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.009, 8, 40),
      this.matRingDefault,
    )
    this.eigenRingA.rotation.x = Math.PI / 2

    this.eigenRingB = new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.008, 8, 36),
      this.matRingDefault,
    )
    this.eigenRingB.rotation.set(0.6, 0.4, 0)

    this.eigenRingC = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.007, 8, 44),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 }),
    )
    this.eigenRingC.rotation.set(-0.5, 0.2, 0.3)

    this.pulseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.28, 36),
      new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    )
    this.pulseRing.rotation.x = -Math.PI / 2
    this.pulseRing.position.set(0, 0.04, 0)

    this.coreGroup.add(
      this.mobiusWire,
      quantumNucleus,
      this.eigenRingA,
      this.eigenRingB,
      this.eigenRingC,
    )
    this.group.add(this.coreGroup, this.pulseRing)

    // Pre-allocate 6 Orbiting Quantum Tachyon Nodes permanently (ZERO runtime create/destroy!)
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(this.tachyonGeo, this.matTachyonIdle)
      mesh.userData.holoNodeIndex = i
      const ang = (i / 6) * Math.PI * 2
      const homePos = new THREE.Vector3(
        Math.cos(ang) * 0.22,
        0.48 + (i % 2) * 0.14 - 0.07,
        Math.sin(ang) * 0.22,
      )
      this.group.add(mesh)
      this.colliders.push(mesh)
      this.tachyons.push({
        id: i,
        mesh,
        angle: ang,
        radius: 0.56 + (i % 2) * 0.14,
        height: 0.36 + (i % 3) * 0.13,
        speed: (0.45 + (i % 2) * 0.25) * (i % 2 === 0 ? 1 : -1),
        captured: false,
        captureAnim: 0,
        homePos,
      })
    }
  }

  private pulseStrength = 0

  private emit() {
    this.onStateChange({ ...this.state })
  }

  private resetTachyons(stage: number) {
    this.hoveredNodeIdx = -1
    for (const t of this.tachyons) {
      t.captured = false
      t.captureAnim = 0
      t.angle = (t.id / this.tachyons.length) * Math.PI * 2 + stage * 0.5
      t.speed = (0.42 + stage * 0.16) * (t.id % 2 === 0 ? 1 : -1)
      t.mesh.material = this.matTachyonIdle
      t.mesh.scale.setScalar(1)
    }
    this.state.stage = stage
    this.state.lockedCount = 0
    this.state.totalNodes = this.tachyons.length
    this.state.solvedAll = false
    this.pulseStrength = 1.0
    this.emit()
  }

  isRunning() {
    return this.state.active
  }

  start() {
    this.group.visible = true
    this.timerAccum = 0
    this.timeScaleDir = 1
    this.mobiusMat.color.setHex(0x67e8f9)
    this.coreSphereMat.color.setHex(0x2dd4bf)
    this.eigenRingA.material = this.matRingDefault
    this.eigenRingB.material = this.matRingDefault
    this.state = {
      active: true,
      stage: 1,
      lockedCount: 0,
      totalNodes: this.tachyons.length,
      score: 0,
      combo: 1,
      moves: 0,
      timeLeft: 60,
      mobiusInverted: false,
      eigenPhase: 18,
      timeWarps: 0,
      solvedAll: false,
    }
    this.resetTachyons(1)
  }

  stop() {
    this.state.active = false
    this.state.solvedAll = false
    this.group.visible = false
    this.hoveredNodeIdx = -1
    this.emit()
  }

  /** Triggered from UI button or direct click: Inverts Möbius Quantum Spin! */
  invertMobius(): { message: string } {
    if (!this.state.active) return { message: '' }
    this.state.mobiusInverted = !this.state.mobiusInverted
    this.timeScaleDir = this.state.mobiusInverted ? -1 : 1
    this.state.moves += 1
    this.state.score += 180 * this.state.combo
    this.pulseStrength = 1.0
    this.mobiusMat.color.setHex(this.state.mobiusInverted ? 0xf59e0b : 0x67e8f9)
    this.eigenRingA.material = this.state.mobiusInverted
      ? this.matRingInverted
      : this.matRingDefault
    this.emit()
    return {
      message: this.state.mobiusInverted
        ? 'MÖBIUS INVERTED! Polarity Reversed · Eigenvalue Spin Locked!'
        : 'MÖBIUS PHASE RESTORED · Forward Temporal Continuum!',
    }
  }

  /** Triggered from UI button: Locks Quantum Eigenvalue Resonance (+350 pts)! */
  tuneEigenvalue(): { bonus: number; locked: boolean; message: string } {
    if (!this.state.active) return { bonus: 0, locked: false, message: '' }
    this.state.moves += 1
    const targetHit = Math.abs(this.eigenPhaseFloat - 50) <= 22
    const bonus = (targetHit ? 350 : 110) * this.state.combo
    this.state.score += bonus
    this.state.combo = targetHit ? Math.min(8, this.state.combo + 1) : 1
    this.pulseStrength = targetHit ? 1.0 : 0.45
    this.eigenRingB.material = targetHit ? this.matRingInverted : this.matRingDefault
    this.coreSphereMat.color.setHex(targetHit ? 0xfde047 : 0x2dd4bf)
    this.emit()
    return {
      bonus,
      locked: targetHit,
      message: targetHit
        ? `EIGENVALUE LOCKED IN GREEN BAND! +${bonus} PTS (×${this.state.combo - 1} COMBO)`
        : `Eigenvalue calibrated (+${bonus} pts) — Tap near center green window for critical lock!`,
    }
  }

  /** Triggered from UI button: Chronos Temporal Loop Warp (+7s & reverses tachyon orbit)! */
  triggerTimeLoop(): { message: string } {
    if (!this.state.active) return { message: '' }
    this.state.timeWarps += 1
    this.state.timeLeft = Math.min(90, this.state.timeLeft + 7)
    this.state.score += 125
    this.pulseStrength = 1.0
    for (const t of this.tachyons) {
      t.speed *= -1.1
    }
    this.emit()
    return {
      message: `CHRONO LOOP WARP #${this.state.timeWarps}! Rewound Clock +7s!`,
    }
  }

  setHoveredNode(nodeIndex: number) {
    if (this.hoveredNodeIdx === nodeIndex) return
    if (this.hoveredNodeIdx >= 0) {
      const prev = this.tachyons[this.hoveredNodeIdx]
      if (prev && !prev.captured) prev.mesh.material = this.matTachyonIdle
    }
    this.hoveredNodeIdx = nodeIndex
    if (nodeIndex >= 0) {
      const curr = this.tachyons[nodeIndex]
      if (curr && !curr.captured) curr.mesh.material = this.matTachyonHover
    }
  }

  resetComboMiss() {
    if (!this.state.active || this.state.combo <= 1) return
    this.state.combo = 1
    this.state.moves += 1
    this.emit()
  }

  clickNode(nodeIndex: number): { locked: boolean; stageCleared: boolean; solvedAll: boolean; combo: number } {
    const node = this.tachyons[nodeIndex]
    if (!this.state.active || !node || node.captured) {
      return { locked: false, stageCleared: false, solvedAll: false, combo: this.state.combo }
    }

    this.state.moves += 1
    node.captured = true
    node.captureAnim = 1.0
    node.mesh.material = this.matTachyonLocked
    const gained = (150 + this.state.stage * 50) * this.state.combo
    this.state.lockedCount += 1
    this.state.score += gained
    this.state.combo = Math.min(8, this.state.combo + 1)
    this.pulseStrength = 1.0

    let stageCleared = false
    if (this.state.lockedCount >= this.tachyons.length) {
      stageCleared = true
      this.state.score += this.state.timeLeft * 15
      if (this.state.stage < 3) {
        this.state.timeLeft = Math.min(90, this.state.timeLeft + 12)
        this.resetTachyons(this.state.stage + 1)
        return { locked: true, stageCleared: true, solvedAll: false, combo: this.state.combo }
      }
      this.state.solvedAll = true
      this.state.active = false
    }

    this.emit()
    return {
      locked: true,
      stageCleared,
      solvedAll: this.state.solvedAll,
      combo: this.state.combo,
    }
  }

  update(dt: number, tSec: number) {
    if (!this.group.visible) return

    if (this.pulseStrength > 0) {
      this.pulseStrength = Math.max(0, this.pulseStrength - dt * 2.2)
      const s = 1 + (1 - this.pulseStrength) * 3.0
      this.pulseRing.scale.setScalar(s)
      ;(this.pulseRing.material as THREE.MeshBasicMaterial).opacity = this.pulseStrength * 0.78
    }

    const dir = this.timeScaleDir
    this.mobiusWire.rotation.y += dt * 1.15 * dir
    this.mobiusWire.rotation.x += dt * 0.45 * dir
    this.eigenRingA.rotation.z += dt * 1.2 * dir
    this.eigenRingB.rotation.x += dt * 1.65 * -dir
    this.eigenRingC.rotation.y += dt * 0.9 * dir

    this.eigenPhaseFloat = 50 + Math.sin(tSec * 2.3) * 46

    if (this.state.active) {
      this.timerAccum += dt
      if (this.timerAccum >= 1) {
        this.timerAccum -= 1
        this.state.timeLeft = Math.max(0, this.state.timeLeft - 1)
        this.state.eigenPhase = Math.round(this.eigenPhaseFloat)
        if (this.state.timeLeft === 0) {
          this.state.active = false
        }
        this.emit()
      }
    }

    for (const t of this.tachyons) {
      if (t.captured) {
        t.mesh.position.lerp(t.homePos, Math.min(1, dt * 10))
        t.mesh.rotation.y += dt * 2.4 * dir
        t.captureAnim = Math.max(0, t.captureAnim - dt * 2.6)
        t.mesh.scale.setScalar(0.72 + t.captureAnim * 0.42)
      } else {
        t.angle += dt * t.speed * dir
        const px = Math.cos(t.angle) * t.radius
        const pz = Math.sin(t.angle) * t.radius
        const py = t.height + Math.sin(tSec * 2.4 + t.id * 1.2) * 0.055
        t.mesh.position.set(px, py, pz)
        t.mesh.rotation.set(tSec * 0.9, t.angle, 0.3)
        t.mesh.scale.setScalar(this.hoveredNodeIdx === t.id ? 1.32 : 1.0)
      }
    }
  }

  dispose() {
    const geos = new Set<THREE.BufferGeometry>([this.tachyonGeo])
    const mats = new Set<THREE.Material>([
      this.matTachyonIdle,
      this.matTachyonHover,
      this.matTachyonLocked,
      this.matRingDefault,
      this.matRingInverted,
    ])
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry) geos.add(obj.geometry)
        if (Array.isArray(obj.material)) obj.material.forEach((m) => mats.add(m))
        else if (obj.material) mats.add(obj.material)
      }
    })
    geos.forEach((g) => g.dispose())
    mats.forEach((m) => m.dispose())
  }
}
