import * as THREE from 'three'

export interface CollisionCircle {
  x: number
  z: number
  radius: number
}

export interface CameraPreset {
  id: string
  label: string
  pos: THREE.Vector3
  look: THREE.Vector3
}

export interface NavigationState {
  mode: 'preset' | 'freeroam'
  activePresetId: string
  x: number
  y: number
  z: number
  zoneName: string
  pointerLocked: boolean
}

// Bounds matched to the real Blender workshop + curved ramp tunnel (-24.5..26.5 in X, -5.8..12.8 in Z)
const WALL_MIN_X = -24.5
const WALL_MAX_X = 26.5
const WALL_MIN_Z = -5.8
const WALL_MAX_Z = 12.8
const MIN_Y = 0.85
const MAX_Y = 4.6

// Compact non-overlapping collision buffers so every aisle, sofa, desk & prop path stays free and clear!
const COLLIDERS: CollisionCircle[] = [
  { x: 13.0, z: 0.2, radius: 1.15 }, // Command desk center core
  { x: 13.8, z: -2.0, radius: 0.72 }, // Desk right wing
  { x: 13.8, z: 2.4, radius: 0.72 }, // Desk left wing
  { x: 2.9, z: 0.0, radius: 1.55 }, // Mark-II perforated turntable
  { x: 0.38, z: 2.15, radius: 0.62 }, // Big Dum-E pedestal
  { x: 1.38, z: 3.12, radius: 0.45 }, // Red tank dolly
  { x: 5.4, z: 4.2, radius: 1.05 }, // Machinist workbench
  { x: 5.05, z: -0.75, radius: 0.65 }, // TIG 265 welder
  { x: 4.4, z: 11.15, radius: 0.95 }, // R&D compute server racks
  { x: -2.56, z: -4.6, radius: 1.45 }, // Audi R8
  { x: 2.6, z: -4.6, radius: 1.45 }, // Blue Porsche 930 Turbo
  { x: 7.4, z: -4.8, radius: 1.35 }, // Pagani Huayra BC
  { x: 12.27, z: -4.55, radius: 1.4 }, // Porsche 911 Turbo
  { x: 16.42, z: -4.55, radius: 1.4 }, // Silver Supercar
  { x: 23.3, z: 7.48, radius: 0.72 }, // Lounge Sofa backrest (watch-tv seat at 23.35, 6.24 stays unobstructed!)
  { x: 26.2, z: 9.2, radius: 1.15 }, // Kitchen Counter
  { x: 13.8, z: 5.85, radius: 1.05 }, // Illuminated Time-Loop Drafting Table
  { x: 22.02, z: 11.4, radius: 0.6 }, // Vintage Wurlitzer Jukebox
  { x: 0.35, z: 7.65, radius: 0.95 }, // Twin Snap-On Tool Cabinets
]

function detectZoneName(x: number, z: number): string {
  if (Math.hypot(x - 16.0, z - 0.2) < 5.0) return 'HARIX COMMAND DESK'
  if (Math.hypot(x - 2.9, z - 0.0) < 2.8) return 'MARK-VII TILED BAY'
  if (Math.hypot(x - 5.4, z - 4.2) < 2.6) return 'DUM-E MACHINIST BENCH'
  if (z < -1.5 && x < 19.5) return 'SUPERCARS BAY'
  if (x > 20.0 && z > 4.8) return 'LOUNGE & KITCHEN'
  if (x > 19.2 && z >= -4.8 && z <= 4.8) return 'WORKSTATION BAY'
  if (x < 7.0 && z > 5.0) return 'WORKSHOP BAY'
  return 'MAIN STUDIO FLOOR'
}

export class StudioNavigator {
  private camera: THREE.PerspectiveCamera
  private domElement: HTMLElement

  private keys = new Set<string>()
  private mode: 'preset' | 'freeroam' = 'preset'
  private activePresetId = 'overview'

  private targetPos = new THREE.Vector3(20.55, 1.6, 0.2)
  private targetLook = new THREE.Vector3(14.2, 1.24, 0.2)
  private currentLook = new THREE.Vector3(14.2, 1.24, 0.2)

  private yaw = 0
  private pitch = -0.06
  private targetYaw = 0
  private targetPitch = -0.06
  private velocity = new THREE.Vector3()
  private targetFov = 56

  private isDragging = false
  private dragMoved = false
  private prevX = 0
  private prevY = 0
  private pointerNX = 0
  private pointerNY = 0
  private pointerLocked = false

  private gyroEnabled = false
  private gyroCalibrated = false
  private gyroOffsetYaw = 0
  private lastRawGyroYaw = 0
  private unwrappedGyroYaw = 0
  private gyroZeroPitch = 0
  private mobileThrust = { forward: 0, right: 0 }

  private waypointPos: THREE.Vector3 | null = null
  private waypointRing: THREE.Group
  private waypointAge = 0
  private desiredPosCache = new THREE.Vector3()
  private desiredLookCache = new THREE.Vector3()
  private tmpDirCache = new THREE.Vector3()
  private hasDesiredCache = false

  private onPresetRelease?: () => void
  private onMotion?: () => void

  constructor(
    camera: THREE.PerspectiveCamera,
    domElement: HTMLElement,
    scene: THREE.Scene,
    onPresetRelease?: () => void,
    onMotion?: () => void,
  ) {
    this.camera = camera
    this.domElement = domElement
    this.onPresetRelease = onPresetRelease
    this.onMotion = onMotion

    this.waypointRing = new THREE.Group()
    this.waypointRing.visible = false
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.38, 36),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    )
    outer.rotation.x = -Math.PI / 2
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(0.12, 0.16, 24),
      new THREE.MeshBasicMaterial({
        color: 0xa5f3fc,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      }),
    )
    inner.rotation.x = -Math.PI / 2
    this.waypointRing.add(outer, inner)
    scene.add(this.waypointRing)

    this.bindEvents()
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown)
    window.addEventListener('keyup', this.handleKeyUp)
    this.domElement.addEventListener('pointerdown', this.handlePointerDown)
    window.addEventListener('pointermove', this.handlePointerMove)
    window.addEventListener('pointerup', this.handlePointerUp)
    this.domElement.addEventListener('wheel', this.handleWheel, { passive: false })
    document.addEventListener('pointerlockchange', this.handlePointerLockChange)
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown)
    window.removeEventListener('keyup', this.handleKeyUp)
    this.domElement.removeEventListener('pointerdown', this.handlePointerDown)
    window.removeEventListener('pointermove', this.handlePointerMove)
    window.removeEventListener('pointerup', this.handlePointerUp)
    this.domElement.removeEventListener('wheel', this.handleWheel)
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange)
    window.removeEventListener('deviceorientation', this.handleDeviceOrientation)
  }

  setMobileThrust(forward: number, right: number): void {
    if (forward !== 0 || right !== 0) {
      this.enterFreeRoam()
    }
    this.mobileThrust.forward = forward
    this.mobileThrust.right = right
  }

  async enableGyroscope(enabled: boolean): Promise<boolean> {
    if (!enabled) {
      this.gyroEnabled = false
      this.gyroCalibrated = false
      window.removeEventListener('deviceorientation', this.handleDeviceOrientation)
      return false
    }

    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return false
    }

    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>
    }
    if (typeof DevOrient.requestPermission === 'function') {
      try {
        const res = await DevOrient.requestPermission()
        if (res !== 'granted') return false
      } catch {
        return false
      }
    }

    this.enterFreeRoam()
    this.gyroCalibrated = false
    this.gyroEnabled = true
    window.addEventListener('deviceorientation', this.handleDeviceOrientation)
    return true
  }

  private handleDeviceOrientation = (e: DeviceOrientationEvent) => {
    if (!this.gyroEnabled || e.alpha === null || e.beta === null || e.gamma === null) return

    const alpha = THREE.MathUtils.degToRad(e.alpha)
    const beta = THREE.MathUtils.degToRad(e.beta)
    const gamma = THREE.MathUtils.degToRad(e.gamma)
    const orient = THREE.MathUtils.degToRad(
      window.screen?.orientation?.angle ??
      ((window as unknown as { orientation?: number }).orientation || 0),
    )

    const euler = new THREE.Euler(beta, alpha, -gamma, 'YXZ')
    const q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5))
    const q0 = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 0, 1),
      -orient,
    )
    const quat = new THREE.Quaternion().setFromEuler(euler).multiply(q1).multiply(q0)
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(quat)

    const rawYaw = Math.atan2(-dir.x, -dir.z)
    const rawPitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95))

    if (!this.gyroCalibrated) {
      this.lastRawGyroYaw = rawYaw
      this.unwrappedGyroYaw = rawYaw
      this.gyroOffsetYaw = this.yaw - rawYaw
      this.gyroZeroPitch = rawPitch - this.pitch
      this.gyroCalibrated = true
    } else {
      let delta = rawYaw - this.lastRawGyroYaw
      if (delta > Math.PI) delta -= Math.PI * 2
      if (delta < -Math.PI) delta += Math.PI * 2
      this.unwrappedGyroYaw += delta
      this.lastRawGyroYaw = rawYaw
    }

    this.targetYaw = this.unwrappedGyroYaw + this.gyroOffsetYaw
    this.targetPitch = THREE.MathUtils.clamp(
      rawPitch - this.gyroZeroPitch,
      -1.05,
      1.05,
    )
    this.onMotion?.()
  }

  private isTyping(target: EventTarget | null): boolean {
    const el = target as HTMLElement | null
    return Boolean(
      el &&
      (el.tagName === 'INPUT' ||
        el.tagName === 'TEXTAREA' ||
        el.isContentEditable),
    )
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.isTyping(e.target)) return
    const code = e.code
    this.keys.add(code)

    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space' ||
      code === 'KeyC'
    ) {
      this.enterFreeRoam()
    }
  }

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code)
  }

  private handlePointerDown = (e: PointerEvent) => {
    const el = e.target as HTMLElement | null
    if (el && el.closest('.holo-screen')) return
    if (e.pointerType === 'mouse' && e.button !== 0) return

    this.isDragging = true
    this.dragMoved = false
    this.prevX = e.clientX
    this.prevY = e.clientY
  }

  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.domElement.getBoundingClientRect()
    this.pointerNX = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2
    this.pointerNY = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2

    if (this.pointerLocked) {
      if (this.mode !== 'freeroam') this.enterFreeRoam()
      this.targetYaw -= e.movementX * 0.0024
      this.targetPitch = THREE.MathUtils.clamp(
        this.targetPitch - e.movementY * 0.0024,
        -1.1,
        1.05,
      )
      return
    }

    if (!this.isDragging) return
    const dx = e.clientX - this.prevX
    const dy = e.clientY - this.prevY
    if (Math.hypot(dx, dy) > 3) {
      this.dragMoved = true
      if (this.mode !== 'freeroam') this.enterFreeRoam()
    }
    this.prevX = e.clientX
    this.prevY = e.clientY

    if (this.mode === 'freeroam') {
      this.targetYaw -= dx * 0.0036
      this.targetPitch = THREE.MathUtils.clamp(
        this.targetPitch - dy * 0.0036,
        -1.1,
        1.05,
      )
    }
  }

  private handlePointerUp = () => {
    this.isDragging = false
  }

  private handleWheel = (e: WheelEvent) => {
    const el = e.target as HTMLElement | null
    if (el && el.closest('.holo-screen')) return
    e.preventDefault()
    this.targetFov = THREE.MathUtils.clamp(this.targetFov + e.deltaY * 0.025, 34, 68)
  }

  private handlePointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.domElement
  }

  wasDragGesture(): boolean {
    return this.dragMoved
  }

  togglePointerLock(): void {
    if (document.pointerLockElement === this.domElement) {
      document.exitPointerLock()
    } else {
      this.enterFreeRoam()
      this.domElement.requestPointerLock?.()
    }
  }

  enterFreeRoam(): void {
    if (this.mode === 'freeroam') return
    this.mode = 'freeroam'
    this.activePresetId = 'freeroam'
    this.waypointPos = null

    const dir = new THREE.Vector3()
    this.camera.getWorldDirection(dir)
    this.yaw = Math.atan2(-dir.x, -dir.z)
    this.pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95))
    this.targetYaw = this.yaw
    this.targetPitch = this.pitch
    this.onPresetRelease?.()
  }

  setPreset(preset: CameraPreset): void {
    this.mode = 'preset'
    this.activePresetId = preset.id
    this.waypointPos = null
    this.waypointRing.visible = false
    this.targetPos.copy(preset.pos)
    this.targetLook.copy(preset.look)
    this.desiredPosCache.copy(preset.pos)
    this.desiredLookCache.copy(preset.look)
    this.hasDesiredCache = false
    this.targetFov = 56
  }

  walkToFloorPoint(point: THREE.Vector3): void {
    this.enterFreeRoam()
    const clamped = this.applyCollisionBounds(
      new THREE.Vector3(point.x, this.camera.position.y, point.z),
    )
    this.waypointPos = new THREE.Vector3(clamped.x, 1.62, clamped.z)
    this.waypointAge = 0
    this.waypointRing.visible = false
  }

  private applyCollisionBounds(pos: THREE.Vector3): THREE.Vector3 {
    pos.x = THREE.MathUtils.clamp(pos.x, WALL_MIN_X, WALL_MAX_X)
    pos.z = THREE.MathUtils.clamp(pos.z, WALL_MIN_Z, WALL_MAX_Z)
    pos.y = THREE.MathUtils.clamp(pos.y, MIN_Y, MAX_Y)

    for (let pass = 0; pass < 2; pass++) {
      for (const c of COLLIDERS) {
        const dx = pos.x - c.x
        const dz = pos.z - c.z
        const dist = Math.hypot(dx, dz)
        if (dist < c.radius && dist > 0.0001) {
          const push = (c.radius - dist) / dist
          pos.x += dx * push * 0.65
          pos.z += dz * push * 0.65
        }
      }
      pos.x = THREE.MathUtils.clamp(pos.x, WALL_MIN_X, WALL_MAX_X)
      pos.z = THREE.MathUtils.clamp(pos.z, WALL_MIN_Z, WALL_MAX_Z)
    }
    return pos
  }

  update(dt: number, aspect: number): void {
    if (Math.abs(this.camera.fov - this.targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.targetFov, 10, dt)
      this.camera.updateProjectionMatrix()
    } else if (this.camera.fov !== this.targetFov) {
      this.camera.fov = this.targetFov
      this.camera.updateProjectionMatrix()
    }

    if (this.mode === 'preset') {
      const isOverview = this.activePresetId === 'overview'
      const px = isOverview ? this.pointerNX * 0.22 : 0
      const py = isOverview ? -this.pointerNY * 0.08 : 0

      this.desiredPosCache.copy(this.targetPos)
      if (this.activePresetId.startsWith('monitor-')) {
        const aspectBoost = Math.max(1, 1.42 / Math.max(aspect, 0.7))
        this.tmpDirCache.copy(this.desiredPosCache).sub(this.targetLook).multiplyScalar(aspectBoost)
        this.desiredPosCache.copy(this.targetLook).add(this.tmpDirCache)
      }

      this.desiredPosCache.x += px
      this.desiredPosCache.y += py
      this.desiredLookCache.copy(this.targetLook)
      this.desiredLookCache.x += px * 0.75
      this.desiredLookCache.y += py * 0.75

      const posDistSq = this.camera.position.distanceToSquared(this.desiredPosCache)
      const lookDistSq = this.currentLook.distanceToSquared(this.desiredLookCache)
      if (posDistSq <= 0.0006 && lookDistSq <= 0.0006) {
        this.camera.position.copy(this.desiredPosCache)
        this.currentLook.copy(this.desiredLookCache)
        this.velocity.set(0, 0, 0)
      } else {
        const alpha = 1 - Math.exp(-6.5 * dt)
        this.camera.position.lerp(this.desiredPosCache, alpha)
        this.currentLook.lerp(this.desiredLookCache, alpha)
      }
      this.hasDesiredCache = true
      this.camera.lookAt(this.currentLook)
      return
    }

    if (Math.abs(this.targetYaw - this.yaw) > 0.001) {
      this.yaw = THREE.MathUtils.damp(this.yaw, this.targetYaw, 14, dt)
    } else {
      this.yaw = this.targetYaw
    }
    if (Math.abs(this.targetPitch - this.pitch) > 0.001) {
      this.pitch = THREE.MathUtils.damp(this.pitch, this.targetPitch, 14, dt)
    } else {
      this.pitch = this.targetPitch
    }

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw))
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw))

    const move = new THREE.Vector3()
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) move.add(forward)
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) move.sub(forward)
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) move.add(right)
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) move.sub(right)
    if (this.mobileThrust.forward !== 0) {
      move.addScaledVector(forward, this.mobileThrust.forward)
    }
    if (this.mobileThrust.right !== 0) {
      move.addScaledVector(right, this.mobileThrust.right)
    }

    let vert = 0
    if (this.keys.has('KeyE') || this.keys.has('Space')) vert += 1
    if (this.keys.has('KeyQ') || this.keys.has('KeyC')) vert -= 1

    const sprint =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1.9 : 1.0
    const speed = 5.2 * sprint

    if (move.lengthSq() > 0 || vert !== 0) {
      this.waypointPos = null
      this.waypointRing.visible = false
      if (move.lengthSq() > 0) move.normalize().multiplyScalar(speed)
      this.velocity.x = THREE.MathUtils.damp(this.velocity.x, move.x, 10, dt)
      this.velocity.z = THREE.MathUtils.damp(this.velocity.z, move.z, 10, dt)
      this.velocity.y = THREE.MathUtils.damp(this.velocity.y, vert * 2.5, 10, dt)
    } else if (this.waypointPos) {
      const toWp = this.waypointPos.clone().sub(this.camera.position)
      const dist = Math.hypot(toWp.x, toWp.z)
      if (dist < 0.16) {
        this.waypointPos = null
        this.waypointRing.visible = false
      } else {
        this.velocity.x = THREE.MathUtils.damp(
          this.velocity.x,
          (toWp.x / dist) * 4.8,
          9,
          dt,
        )
        this.velocity.z = THREE.MathUtils.damp(
          this.velocity.z,
          (toWp.z / dist) * 4.8,
          9,
          dt,
        )
        this.velocity.y = THREE.MathUtils.damp(
          this.velocity.y,
          (this.waypointPos.y - this.camera.position.y) * 3.0,
          9,
          dt,
        )
      }
    } else {
      this.velocity.multiplyScalar(Math.exp(-10 * dt))
      if (this.velocity.lengthSq() <= 0.0004) {
        this.velocity.set(0, 0, 0)
      }
    }

    if (this.waypointRing.visible) {
      this.waypointAge += dt
      this.waypointRing.scale.setScalar(1 + Math.sin(this.waypointAge * 6) * 0.12)
    }

    const nextPos = this.camera.position
      .clone()
      .addScaledVector(this.velocity, dt)
    this.applyCollisionBounds(nextPos)
    this.camera.position.copy(nextPos)

    const lookDir = new THREE.Vector3(
      -Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch),
    )
    this.currentLook.copy(this.camera.position).add(lookDir)
    this.camera.lookAt(this.currentLook)
  }

  isMoving(): boolean {
    if (this.keys.size > 0 || this.waypointPos !== null || this.isDragging) return true
    if (Math.abs(this.mobileThrust.forward) > 0.01 || Math.abs(this.mobileThrust.right) > 0.01) {
      return true
    }
    if (this.velocity.lengthSq() > 0.0004) return true
    if (this.mode === 'preset') {
      if (!this.hasDesiredCache) {
        this.desiredPosCache.copy(this.targetPos)
        this.desiredLookCache.copy(this.targetLook)
        this.hasDesiredCache = true
      }
      return (
        this.camera.position.distanceToSquared(this.desiredPosCache) > 0.0006 ||
        this.currentLook.distanceToSquared(this.desiredLookCache) > 0.0006 ||
        Math.abs(this.camera.fov - this.targetFov) > 0.05
      )
    }
    return (
      Math.abs(this.targetYaw - this.yaw) > 0.001 ||
      Math.abs(this.targetPitch - this.pitch) > 0.001 ||
      Math.abs(this.camera.fov - this.targetFov) > 0.05
    )
  }

  getState(): NavigationState {
    return {
      mode: this.mode,
      activePresetId: this.activePresetId,
      x: Number(this.camera.position.x.toFixed(1)),
      y: Number(this.camera.position.y.toFixed(1)),
      z: Number(this.camera.position.z.toFixed(1)),
      zoneName: detectZoneName(this.camera.position.x, this.camera.position.z),
      pointerLocked: this.pointerLocked,
    }
  }
}
