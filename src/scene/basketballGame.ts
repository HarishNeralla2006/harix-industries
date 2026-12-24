import * as THREE from 'three'

export interface BasketballGameState {
  active: boolean
  score: number
  highScore: number
  makes: number
  attempts: number
  streak: number
  timeLeft: number
}

interface LiveBall {
  active: boolean
  mesh: THREE.Group
  pos: THREE.Vector3
  prevPos: THREE.Vector3
  vel: THREE.Vector3
  spin: THREE.Vector3
  age: number
  scored: boolean
  missCounted: boolean
}

function createHoloBasketballTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'rgba(14, 165, 233, 0.36)'
  ctx.fillRect(0, 0, 256, 128)

  ctx.fillStyle = 'rgba(125, 211, 252, 0.24)'
  for (let y = 0; y < 128; y += 6) {
    ctx.fillRect(0, y, 256, 1.5)
  }

  ctx.strokeStyle = '#67e8f9'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(0, 64)
  ctx.lineTo(256, 64)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(128, 0)
  ctx.lineTo(128, 128)
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(64, 64, 43, 58, 0, 0, Math.PI * 2)
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(192, 64, 43, 58, 0, 0, Math.PI * 2)
  ctx.stroke()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createHoloBackboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 384
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, 512, 384)

  ctx.fillStyle = 'rgba(14, 165, 233, 0.14)'
  ctx.fillRect(0, 0, 512, 384)

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.26)'
  ctx.lineWidth = 1.5
  for (let x = 32; x < 512; x += 32) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 384)
    ctx.stroke()
  }
  for (let y = 32; y < 384; y += 32) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(512, y)
    ctx.stroke()
  }

  ctx.strokeStyle = '#67e8f9'
  ctx.lineWidth = 12
  ctx.strokeRect(10, 10, 492, 364)
  ctx.strokeStyle = '#22d3ee'
  ctx.lineWidth = 4
  ctx.strokeRect(24, 24, 464, 336)

  ctx.strokeStyle = '#bae6fd'
  ctx.lineWidth = 10
  ctx.strokeRect(184, 198, 144, 122)

  ctx.fillStyle = '#e0f2fe'
  ctx.font = '800 22px monospace'
  ctx.textAlign = 'center'
  ctx.fillText('STARK // HOLO-HOOPS', 256, 60)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const RIM_RADIUS = 0.25
const BALL_RADIUS = 0.12

/**
 * Full-Holographic 3D Workshop Basketball Stanchion that dynamically spawns
 * right in front of the player anywhere inside the workshop when toggled!
 */
export class BasketballGame {
  readonly group = new THREE.Group()
  readonly shootCollider: THREE.Mesh
  readonly hoopCollider: THREE.Mesh

  private stanchion = new THREE.Group()
  private movableHoopGroup = new THREE.Group()
  private rimTargetObj = new THREE.Object3D()
  private backboardRefObj = new THREE.Object3D()
  private netMesh: THREE.Mesh
  private emitterPulseRing: THREE.Mesh

  private boardScoreCanvas = document.createElement('canvas')
  private boardScoreCtx = this.boardScoreCanvas.getContext('2d')!
  private boardScoreTex: THREE.CanvasTexture
  private ballTex: THREE.CanvasTexture
  private backboardTex: THREE.CanvasTexture
  private ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 16, 12)
  private ballWireGeo = new THREE.SphereGeometry(BALL_RADIUS * 1.03, 10, 8)
  private holoBallMat: THREE.MeshBasicMaterial
  private holoBallWireMat: THREE.MeshBasicMaterial
  private ballPool: LiveBall[] = []
  private nextBallSlot = 0

  private netPulse = 0
  private timerAccum = 0
  private elapsedActive = 0
  private tmpRimWorld = new THREE.Vector3()
  private tmpBoardWorld = new THREE.Vector3()
  private tmpForwardXZ = new THREE.Vector3()
  private tmpNormal = new THREE.Vector3()
  private tmpRelCurr = new THREE.Vector3()
  private tmpRelPrev = new THREE.Vector3()
  private tmpStartPos = new THREE.Vector3()
  private tmpAim = new THREE.Vector3()
  private tmpSpawnPos = new THREE.Vector3()
  private tmpToHoop = new THREE.Vector3()

  private state: BasketballGameState = {
    active: false,
    score: 0,
    highScore: 0,
    makes: 0,
    attempts: 0,
    streak: 0,
    timeLeft: 45,
  }
  private onStateChange: (state: BasketballGameState) => void

  constructor(onStateChange: (state: BasketballGameState) => void) {
    this.onStateChange = onStateChange

    this.ballTex = createHoloBasketballTexture()
    this.backboardTex = createHoloBackboardTexture()
    this.holoBallMat = new THREE.MeshBasicMaterial({
      map: this.ballTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    this.holoBallWireMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      wireframe: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
    })

    // Default standby mount beside open workshop floor; jumps in front of camera whenever spawned!
    this.stanchion.position.set(-5.25, 0, 2.2)

    const projectorRingMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.85,
      roughness: 0.3,
    })
    const holoSolidMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const holoWireMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      wireframe: true,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    })
    const holoRimMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
    })

    const emitterPad = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.06, 28), projectorRingMat)
    emitterPad.position.set(-0.2, 0.03, 0)
    this.emitterPulseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.64, 32),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    )
    this.emitterPulseRing.rotation.x = -Math.PI / 2
    this.emitterPulseRing.position.set(-0.2, 0.065, 0)

    const holoBeamCone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.52, 2.9, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.055,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    holoBeamCone.position.set(-0.1, 1.5, 0)

    const baseHoloBox = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.2, 0.92), holoSolidMat)
    baseHoloBox.position.set(-0.2, 0.14, 0)
    const baseHoloWire = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.21, 0.93), holoWireMat)
    baseHoloWire.position.copy(baseHoloBox.position)

    const poleGeo = new THREE.BoxGeometry(0.14, 2.95, 0.14)
    const pole = new THREE.Mesh(poleGeo, holoSolidMat)
    pole.position.set(-0.25, 1.5, 0)
    const poleWire = new THREE.Mesh(poleGeo, holoWireMat)
    poleWire.position.copy(pole.position)

    const boomGeo = new THREE.BoxGeometry(0.75, 0.11, 0.12)
    const boom = new THREE.Mesh(boomGeo, holoSolidMat)
    boom.position.set(0.08, 2.95, 0)
    const boomWire = new THREE.Mesh(boomGeo, holoWireMat)
    boomWire.position.copy(boom.position)

    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.92, 10), holoWireMat)
    strut.rotation.z = -0.78
    strut.position.set(0.05, 2.66, 0)

    // Movable backboard + rim head assembly (glides smoothly on high streaks for arcade fun!)
    const backboard = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 1.12, 1.56),
      new THREE.MeshBasicMaterial({
        map: this.backboardTex,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    backboard.position.set(0.45, 3.05, 0)
    this.backboardRefObj.position.set(0.47, 3.05, 0)

    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.16), holoRimMat)
    bracket.position.set(0.5, 2.7, 0)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(RIM_RADIUS, 0.017, 12, 28), holoRimMat)
    rim.rotation.x = Math.PI / 2
    rim.position.set(0.73, 2.7, 0)
    this.rimTargetObj.position.set(0.73, 2.7, 0)

    this.netMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.14, 0.44, 14, 4, true),
      new THREE.MeshBasicMaterial({
        color: 0xa5f3fc,
        wireframe: true,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
      }),
    )
    this.netMesh.position.set(0.73, 2.48, 0)

    this.boardScoreCanvas.width = 256
    this.boardScoreCanvas.height = 96
    this.boardScoreTex = new THREE.CanvasTexture(this.boardScoreCanvas)
    this.boardScoreTex.colorSpace = THREE.SRGBColorSpace
    this.redrawLedBoard()

    const ledFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.34),
      new THREE.MeshBasicMaterial({
        map: this.boardScoreTex,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    ledFace.rotation.y = Math.PI / 2
    ledFace.position.set(0.48, 3.84, 0)

    this.movableHoopGroup.add(
      backboard,
      this.backboardRefObj,
      bracket,
      rim,
      this.rimTargetObj,
      this.netMesh,
      ledFace,
    )

    // Floating Radial Holographic Target Halo Behind Rim (Matches Stark AR Hoop Reticle in 8515dd16.png!)
    const targetHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1.02, 42),
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    )
    targetHalo.rotation.y = Math.PI / 2
    targetHalo.position.set(0.42, 2.86, 0)
    const innerTargetArc = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.75, 36, 1, -Math.PI * 0.65, Math.PI * 1.3),
      new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    )
    innerTargetArc.rotation.y = Math.PI / 2
    innerTargetArc.position.set(0.41, 2.86, 0)
    this.movableHoopGroup.add(targetHalo, innerTargetArc)

    const makeStaticHoloBall = (bx: number, by: number, bz: number) => {
      const g = new THREE.Group()
      g.position.set(bx, by, bz)
      g.add(new THREE.Mesh(this.ballGeo, this.holoBallMat))
      g.add(new THREE.Mesh(this.ballWireGeo, this.holoBallWireMat))
      return g
    }
    const rackRail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.68), holoWireMat)
    rackRail.position.set(0.24, 0.08, -0.15)
    const rackBall1 = makeStaticHoloBall(0.24, 0.28, -0.3)
    const rackBall2 = makeStaticHoloBall(0.24, 0.28, 0.0)

    const holoCourtArc = new THREE.Mesh(
      new THREE.RingGeometry(1.45, 1.52, 36, 1, -Math.PI / 2, Math.PI),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    )
    holoCourtArc.rotation.x = -Math.PI / 2
    holoCourtArc.position.set(2.4, 0.014, 0)

    // Zero extra PointLight (additive wireframe/glow avoids global shader recompilation!)
    this.stanchion.add(
      emitterPad,
      this.emitterPulseRing,
      holoBeamCone,
      baseHoloBox,
      baseHoloWire,
      pole,
      poleWire,
      boom,
      boomWire,
      strut,
      this.movableHoopGroup,
      rackRail,
      rackBall1,
      rackBall2,
      holoCourtArc,
    )

    // Pre-allocate fixed pool of 4 holographic basketballs permanently (zero runtime alloc/GC!)
    for (let i = 0; i < 4; i++) {
      const bGroup = new THREE.Group()
      bGroup.add(new THREE.Mesh(this.ballGeo, this.holoBallMat))
      bGroup.add(new THREE.Mesh(this.ballWireGeo, this.holoBallWireMat))
      bGroup.visible = false
      this.group.add(bGroup)
      this.ballPool.push({
        active: false,
        mesh: bGroup,
        pos: new THREE.Vector3(),
        prevPos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        spin: new THREE.Vector3(),
        age: 0,
        scored: false,
        missCounted: false,
      })
    }

    // Idle hover collider & active shot aim plane parented inside stanchion so they travel anywhere it spawns!
    this.hoopCollider = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 3.8, 1.7),
      new THREE.MeshBasicMaterial({ visible: false }),
    )
    this.hoopCollider.position.set(0.4, 1.9, 0)
    this.hoopCollider.userData.actionId = 'basketball-hoop'
    this.stanchion.add(this.hoopCollider)

    this.shootCollider = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 5.5),
      new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }),
    )
    this.shootCollider.rotation.y = Math.PI / 2
    this.shootCollider.position.set(0.73, 2.45, 0)
    this.shootCollider.userData.basketballShootPlane = true
    this.shootCollider.visible = false
    this.stanchion.add(this.shootCollider)

    this.group.add(this.stanchion)
  }

  private redrawLedBoard() {
    const ctx = this.boardScoreCtx
    ctx.clearRect(0, 0, 256, 96)
    ctx.fillStyle = 'rgba(8, 25, 42, 0.72)'
    ctx.fillRect(0, 0, 256, 96)
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 4
    ctx.strokeRect(4, 4, 248, 88)

    ctx.fillStyle = '#7dd3fc'
    ctx.font = '700 18px monospace'
    ctx.fillText(this.state.active ? `TIME ${this.state.timeLeft}S` : 'HOLO-HOOPS', 16, 32)
    ctx.fillStyle = '#fde047'
    ctx.fillText(`BEST ${String(this.state.highScore).padStart(2, '0')}`, 144, 32)

    ctx.fillStyle = '#34d399'
    ctx.font = '700 34px monospace'
    ctx.fillText(`PTS ${String(this.state.score).padStart(2, '0')}`, 16, 76)
    ctx.fillStyle = '#67e8f9'
    ctx.font = '700 22px monospace'
    ctx.fillText(`×${this.state.streak}`, 182, 74)
    this.boardScoreTex.needsUpdate = true
  }

  private emit() {
    this.redrawLedBoard()
    this.onStateChange({ ...this.state })
  }

  isRunning() {
    return this.state.active
  }

  /**
   * Dynamically projects the Holographic Basketball Hoop 5.0m right in front of the user
   * anywhere inside the studio, rotated cleanly to face the player!
   */
  startFromCamera(camera?: THREE.PerspectiveCamera) {
    if (camera) {
      camera.getWorldDirection(this.tmpForwardXZ)
      this.tmpForwardXZ.y = 0
      if (this.tmpForwardXZ.lengthSq() < 0.001) this.tmpForwardXZ.set(-1, 0, 0)
      else this.tmpForwardXZ.normalize()

      this.tmpSpawnPos.copy(camera.position).addScaledVector(this.tmpForwardXZ, 3.9)
      this.tmpSpawnPos.x = THREE.MathUtils.clamp(this.tmpSpawnPos.x, -7.8, 25.5)
      this.tmpSpawnPos.z = THREE.MathUtils.clamp(this.tmpSpawnPos.z, -5.2, 11.0)
      this.tmpSpawnPos.y = 0

      // Guarantee generous shooting depth even if camera stands beside a wall!
      const flatDist = Math.hypot(
        this.tmpSpawnPos.x - camera.position.x,
        this.tmpSpawnPos.z - camera.position.z,
      )
      if (flatDist < 2.5) {
        this.tmpSpawnPos.copy(camera.position).addScaledVector(this.tmpForwardXZ, -3.6)
        this.tmpSpawnPos.x = THREE.MathUtils.clamp(this.tmpSpawnPos.x, -7.8, 25.5)
        this.tmpSpawnPos.z = THREE.MathUtils.clamp(this.tmpSpawnPos.z, -5.2, 11.0)
        this.tmpSpawnPos.y = 0
      }

      this.tmpToHoop.copy(this.tmpSpawnPos).sub(camera.position)
      this.tmpToHoop.y = 0
      if (this.tmpToHoop.lengthSq() > 0.001) this.tmpToHoop.normalize()
      else this.tmpToHoop.copy(this.tmpForwardXZ)

      this.stanchion.position.copy(this.tmpSpawnPos)
      // Stanchion local +X faces player -> yaw so +X points along -toHoop
      this.stanchion.rotation.y = Math.atan2(this.tmpToHoop.z, -this.tmpToHoop.x)
      this.stanchion.updateMatrixWorld(true)
    }

    this.movableHoopGroup.position.z = 0
    this.elapsedActive = 0
    this.timerAccum = 0
    this.state = {
      active: true,
      score: 0,
      highScore: this.state.highScore,
      makes: 0,
      attempts: 0,
      streak: 0,
      timeLeft: 45,
    }
    this.shootCollider.visible = true
    this.emit()
  }

  start() {
    this.startFromCamera()
  }

  stop() {
    this.state.active = false
    this.shootCollider.visible = false
    this.movableHoopGroup.position.z = 0
    this.emit()
  }

  /**
   * Launches a spinning 3D holographic basketball from the fixed 4-ball pool toward aimed point!
   */
  shootAtPoint(shooterOrigin: THREE.Vector3, worldAim: THREE.Vector3) {
    if (!this.state.active) return
    const b = this.ballPool.find((slot) => !slot.active) ?? this.ballPool[this.nextBallSlot]
    this.nextBallSlot = (this.nextBallSlot + 1) % this.ballPool.length

    this.tmpStartPos.copy(shooterOrigin)
    this.tmpStartPos.y -= 0.26
    this.tmpAim.copy(worldAim)
    this.tmpAim.y = THREE.MathUtils.clamp(this.tmpAim.y, 2.2, 4.0)

    const g = -9.8
    const flightTime = 0.85
    const vx = (this.tmpAim.x - this.tmpStartPos.x) / flightTime
    const vz = (this.tmpAim.z - this.tmpStartPos.z) / flightTime
    const vy = (this.tmpAim.y - this.tmpStartPos.y - 0.5 * g * flightTime * flightTime) / flightTime

    b.active = true
    b.age = 0
    b.scored = false
    b.missCounted = false
    b.pos.copy(this.tmpStartPos)
    b.prevPos.copy(this.tmpStartPos)
    b.vel.set(vx, vy, vz)
    b.spin.set(Math.random() * 2, (Math.random() - 0.5) * 3, 7.5)
    b.mesh.position.copy(this.tmpStartPos)
    b.mesh.visible = true

    this.state.attempts += 1
    this.emit()
  }

  update(dt: number, onScore?: (pts: number, streak: number, isSwish: boolean) => void) {
    this.emitterPulseRing.rotation.z += dt * 0.85

    if (this.netPulse > 0) {
      this.netPulse = Math.max(0, this.netPulse - dt * 2.4)
      const s = 1 + Math.sin(this.netPulse * Math.PI * 3) * 0.16 * this.netPulse
      this.netMesh.scale.set(s, 1 / Math.max(0.85, s), s)
    } else {
      this.netMesh.scale.set(1, 1, 1)
    }

    if (this.state.active) {
      this.elapsedActive += dt
      // Arcade challenge: gently oscillate hoop horizontally once on a 2+ streak!
      if (this.state.streak >= 2) {
        this.movableHoopGroup.position.z = Math.sin(this.elapsedActive * 1.65) * 0.52
      } else {
        this.movableHoopGroup.position.z = THREE.MathUtils.damp(
          this.movableHoopGroup.position.z,
          0,
          6,
          dt,
        )
      }

      this.timerAccum += dt
      if (this.timerAccum >= 1) {
        this.timerAccum -= 1
        this.state.timeLeft = Math.max(0, this.state.timeLeft - 1)
        if (this.state.timeLeft === 0) {
          this.stop()
        } else {
          this.emit()
        }
      }
    }

    let hasActiveBall = false
    for (let i = 0; i < this.ballPool.length; i++) {
      if (this.ballPool[i].active) {
        hasActiveBall = true
        break
      }
    }
    if (!hasActiveBall) return

    this.rimTargetObj.getWorldPosition(this.tmpRimWorld)
    this.backboardRefObj.getWorldPosition(this.tmpBoardWorld)
    // Backboard front normal vector in world XZ (+local X of stanchion)
    this.tmpNormal.set(1, 0, 0).applyQuaternion(this.stanchion.quaternion).normalize()

    let dirty = false
    for (let i = 0; i < this.ballPool.length; i++) {
      const b = this.ballPool[i]
      if (!b.active) continue
      b.age += dt
      b.prevPos.copy(b.pos)
      b.vel.y += -9.8 * dt
      b.pos.addScaledVector(b.vel, dt)

      // Zero-allocation backboard plane check
      this.tmpRelCurr.copy(b.pos).sub(this.tmpBoardWorld)
      this.tmpRelPrev.copy(b.prevPos).sub(this.tmpBoardWorld)
      const dCurr = this.tmpRelCurr.dot(this.tmpNormal)
      const dPrev = this.tmpRelPrev.dot(this.tmpNormal)
      if (
        dCurr < BALL_RADIUS &&
        dPrev >= BALL_RADIUS - 0.25 &&
        b.pos.y > 2.45 &&
        b.pos.y < 3.68 &&
        b.pos.distanceTo(this.tmpBoardWorld) < 1.15
      ) {
        b.pos.addScaledVector(this.tmpNormal, BALL_RADIUS - dCurr)
        const vDotN = b.vel.dot(this.tmpNormal)
        if (vDotN < 0) {
          b.vel.addScaledVector(this.tmpNormal, -1.62 * vDotN)
        }
      }

      const dxRim = b.pos.x - this.tmpRimWorld.x
      const dzRim = b.pos.z - this.tmpRimWorld.z
      const radialDist = Math.hypot(dxRim, dzRim)

      if (
        Math.abs(b.pos.y - this.tmpRimWorld.y) < BALL_RADIUS &&
        radialDist > RIM_RADIUS - 0.05 &&
        radialDist < RIM_RADIUS + BALL_RADIUS
      ) {
        const nx = dxRim / (radialDist || 1)
        const nz = dzRim / (radialDist || 1)
        b.vel.x = nx * 1.4 + (Math.random() - 0.5) * 0.35
        b.vel.z = nz * 1.4 + (Math.random() - 0.5) * 0.35
        b.vel.y = Math.abs(b.vel.y) * 0.45 + 1.0
        b.pos.y += 0.04
      }

      // Score detection through hoop cylinder
      if (!b.scored && b.prevPos.y >= this.tmpRimWorld.y && b.pos.y < this.tmpRimWorld.y) {
        if (radialDist < RIM_RADIUS - 0.02) {
          b.scored = true
          b.vel.x *= 0.25
          b.vel.z *= 0.25
          this.netPulse = 1
          const isSwish = radialDist < 0.12
          this.state.makes += 1
          this.state.streak += 1
          const pts = (isSwish ? 3 : 2) + (this.state.streak >= 3 ? 2 : 0)
          this.state.score += pts
          if (this.state.score > this.state.highScore) {
            this.state.highScore = this.state.score
          }
          dirty = true
          onScore?.(pts, this.state.streak, isSwish)
        }
      }

      // Floor bounce — reset streak AT MOST ONCE per missed shot (no 60FPS React render spam!)
      if (b.pos.y < BALL_RADIUS) {
        if (!b.scored && !b.missCounted) {
          b.missCounted = true
          if (this.state.streak !== 0) {
            this.state.streak = 0
            dirty = true
          }
        }
        b.pos.y = BALL_RADIUS
        b.vel.y = Math.abs(b.vel.y) < 0.35 ? 0 : Math.abs(b.vel.y) * 0.6
        b.vel.x *= 0.85
        b.vel.z *= 0.85
      }

      b.mesh.position.copy(b.pos)
      b.mesh.rotation.x += b.spin.x * dt
      b.mesh.rotation.z += b.spin.z * dt

      if (b.age > 3.8) {
        b.active = false
        b.mesh.visible = false
      }
    }

    if (dirty) {
      this.emit()
    }
  }

  dispose() {
    this.ballTex.dispose()
    this.backboardTex.dispose()
    this.boardScoreTex.dispose()
    const geos = new Set<THREE.BufferGeometry>([this.ballGeo, this.ballWireGeo])
    const mats = new Set<THREE.Material>([this.holoBallMat, this.holoBallWireMat])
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
