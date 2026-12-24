import * as THREE from 'three'
import type { StudioTextures } from '../textures'

export const BENCH_LIMB_WORLD_Y = 0.92

export interface MachinistBenchResult {
  group: THREE.Group
  suitSlot: THREE.Group
  robotCollider: THREE.Mesh
  bootCollider: THREE.Mesh
  robotShoulder: THREE.Group
  robotElbow: THREE.Group
  robotWrist: THREE.Group
  weldSparkLight: THREE.PointLight
  weldCoreMesh: THREE.Mesh
  weldRayCross: THREE.Group
  weldSparks: THREE.Points
  sparkVelocities: Float32Array
  inspectPos: THREE.Vector3
  inspectLook: THREE.Vector3
}

function createSpurGearGeometry(
  outerR: number,
  innerR: number,
  teeth: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  const step = (Math.PI * 2) / teeth
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step
    const a1 = a0 + step * 0.24
    const a2 = a0 + step * 0.52
    const a3 = a0 + step * 0.76
    if (i === 0) shape.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR)
    else shape.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR)
    shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR)
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR)
    shape.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR)
  }
  shape.closePath()
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  })
}

export function buildMachinistBench(
  textures: StudioTextures,
): MachinistBenchResult {
  const group = new THREE.Group()
  const benchPos = new THREE.Vector3(5.4, 0, 4.2)
  const benchRotY = 0.48
  group.position.copy(benchPos)
  group.rotation.y = benchRotY

  const benchSteelMat = new THREE.MeshStandardMaterial({
    map: textures.aiBrushedSteel,
    normalMap: textures.metalNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughnessMap: textures.metalRoughness,
    metalness: 0.86,
    roughness: 0.28,
    color: 0xc2ccd6,
  })
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x222630,
    metalness: 0.85,
    roughness: 0.34,
  })
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.14,
  })
  const redToolboxMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    metalness: 0.42,
    roughness: 0.36,
  })

  // Heavy Steel Machinist Workbench
  const topSlab = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.09, 1.24), benchSteelMat)
  topSlab.position.set(0, 0.85, 0)
  topSlab.castShadow = true
  topSlab.receiveShadow = true
  group.add(topSlab)

  for (const bx of [-1.36, 1.36]) {
    for (const bz of [-0.5, 0.5]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.84, 0.075), gunmetalMat)
      leg.position.set(bx, 0.42, bz)
      leg.castShadow = true
      group.add(leg)
    }
  }

  // 1. 6-Axis Industrial Robotic Arm ("Dum-E")
  const armBase = new THREE.Group()
  armBase.position.set(-1.02, 0.9, -0.04)

  const basePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.29, 0.24, 24),
    gunmetalMat,
  )
  basePlate.position.y = 0.12
  armBase.add(basePlate)

  for (const pz of [-0.15, 0.15]) {
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.058, 0.4, 16),
      gunmetalMat,
    )
    cyl.position.set(-0.08, 0.28, pz)
    cyl.rotation.z = -0.22
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.3, 14),
      chromeMat,
    )
    rod.position.set(0.02, 0.44, pz)
    rod.rotation.z = -0.22
    armBase.add(cyl, rod)
  }

  const robotShoulder = new THREE.Group()
  robotShoulder.position.set(0, 0.38, 0)
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.1, 20), chromeMat)
  turret.position.y = -0.06
  const shoulderDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.24, 18),
    gunmetalMat,
  )
  shoulderDrum.rotation.x = Math.PI / 2
  const lowerBoom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.095, 0.72, 16),
    gunmetalMat,
  )
  lowerBoom.position.set(0.24, 0.26, 0)
  lowerBoom.rotation.z = -0.78
  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(0.088 - r * 0.005, 0.01, 8, 18),
      chromeMat,
    )
    rib.position.set(0.12 + r * 0.09, 0.14 + r * 0.09, 0)
    rib.rotation.y = Math.PI / 2
    robotShoulder.add(rib)
  }
  robotShoulder.add(turret, shoulderDrum, lowerBoom)

  const robotElbow = new THREE.Group()
  robotElbow.position.set(0.48, 0.5, 0)
  const elbowDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.2, 18),
    chromeMat,
  )
  elbowDrum.rotation.x = Math.PI / 2
  const upperBoom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.072, 0.68, 16),
    gunmetalMat,
  )
  upperBoom.position.set(0.28, -0.14, 0)
  upperBoom.rotation.z = -2.02
  robotElbow.add(elbowDrum, upperBoom)

  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.1, 0.12),
    new THREE.Vector3(0.18, 0.45, 0.18),
    new THREE.Vector3(0.48, 0.58, 0.14),
    new THREE.Vector3(0.68, 0.36, 0.08),
  ])
  robotShoulder.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(hoseCurve, 18, 0.015, 8, false),
      new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.7 }),
    ),
  )

  const robotWrist = new THREE.Group()
  robotWrist.position.set(0.56, -0.28, 0)
  const wristDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.082, 0.16, 18),
    gunmetalMat,
  )
  wristDrum.rotation.z = Math.PI / 2
  robotWrist.add(wristDrum)
  for (let f = 0; f < 3; f++) {
    const a = (f / 3) * Math.PI * 2
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.03), chromeMat)
    finger.position.set(0.15, Math.sin(a) * 0.052, Math.cos(a) * 0.052)
    robotWrist.add(finger)
  }

  robotElbow.add(robotWrist)
  robotShoulder.add(robotElbow)
  armBase.add(robotShoulder)

  const robotCollider = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 1.2, 0.85),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  robotCollider.position.set(0.42, 0.55, 0)
  robotCollider.userData.interactiveId = 'robot-arm'
  armBase.add(robotCollider)
  group.add(armBase)

  // 2. U-Shaped Aluminum Cradle Brackets Holding Clipped .OBJ Armor Limb
  for (const cx of [0.16, 0.42]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 10), chromeMat)
    post.position.set(cx, 0.98, 0.04)
    const cradle = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.014, 8, 16, Math.PI),
      chromeMat,
    )
    cradle.rotation.z = Math.PI
    cradle.rotation.y = Math.PI / 2
    cradle.position.set(cx, 1.07, 0.04)
    group.add(post, cradle)
  }

  const suitSlot = new THREE.Group()
  suitSlot.position.set(0.28, BENCH_LIMB_WORLD_Y, 0.04)
  group.add(suitSlot)

  const bootCollider = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.72, 0.52),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  bootCollider.position.set(0.28, BENCH_LIMB_WORLD_Y + 0.28, 0.04)
  bootCollider.userData.interactiveId = 'bench-boot'
  bootCollider.userData.animTarget = suitSlot
  group.add(bootCollider)

  // Photo 2 Electric-Blue/White Arc-Weld Hotspot Core + Cross Flare Rays
  const weldCoreMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  weldCoreMesh.position.set(0.18, 1.12, 0.12)

  const weldRayCross = new THREE.Group()
  weldRayCross.position.set(0.18, 1.12, 0.12)
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const rayGeo = new THREE.PlaneGeometry(0.46, 0.055)
  for (let ri = 0; ri < 3; ri++) {
    const r = new THREE.Mesh(rayGeo, rayMat)
    r.rotation.set(ri * 0.65, ri * 1.05, ri * 1.05)
    weldRayCross.add(r)
  }
  group.add(weldCoreMesh, weldRayCross)

  // Arc-Weld Flash & Spark Particles
  const weldSparkLight = new THREE.PointLight(0x38bdf8, 0, 6.2)
  weldSparkLight.position.set(0.18, 1.14, 0.12)
  group.add(weldSparkLight)

  const sparkCount = 32
  const sparkPos = new Float32Array(sparkCount * 3)
  const sparkVelocities = new Float32Array(sparkCount * 3)
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3] = 0.18
    sparkPos[i * 3 + 1] = 1.12
    sparkPos[i * 3 + 2] = 0.12
  }
  const sparkGeo = new THREE.BufferGeometry()
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3))
  const weldSparks = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.045,
      transparent: true,
      opacity: 0,
    }),
  )
  group.add(weldSparks)

  // 3. Dense Workbench Micro-Props
  // Stepped Aluminum Billet Cylinders (LatheGeometry)
  const billet = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0),
        new THREE.Vector2(0.11, 0),
        new THREE.Vector2(0.11, 0.07),
        new THREE.Vector2(0.085, 0.07),
        new THREE.Vector2(0.085, 0.14),
        new THREE.Vector2(0.0, 0.14),
      ],
      24,
    ),
    chromeMat,
  )
  billet.position.set(-0.34, 0.9, 0.34)
  group.add(billet)

  // Meshed Involute-Toothed Steel Spur Gears
  const gearGeo = createSpurGearGeometry(0.105, 0.08, 14, 0.036)
  gearGeo.rotateX(Math.PI / 2)
  const gear1 = new THREE.Mesh(gearGeo, gunmetalMat)
  gear1.position.set(0.76, 0.935, 0.28)
  const gear2 = new THREE.Mesh(gearGeo, chromeMat)
  gear2.position.set(0.94, 0.935, 0.28)
  gear2.rotation.y = 0.22
  group.add(gear1, gear2)

  // Industrial E-Stop Box (textured slate steel housing + guard shroud)
  const dumePanelMat = new THREE.MeshStandardMaterial({
    map: textures.aiDumeRobot,
    roughness: 0.44,
    metalness: 0.68,
  })
  const estopBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.075, 0.13),
    dumePanelMat,
  )
  estopBox.position.set(-0.08, 0.935, 0.44)
  const estopCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.048, 0.025, 16),
    new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.45 }),
  )
  estopCollar.position.set(-0.08, 0.976, 0.44)
  const estopBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.024, 0.032, 16),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.38 }),
  )
  estopBtn.position.set(-0.08, 0.99, 0.44)
  group.add(estopBox, estopCollar, estopBtn)

  // Precision Digital Soldering & Torque Controller (textured metal case + OLED display)
  const solderBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.08, 0.15),
    dumePanelMat,
  )
  solderBase.position.set(-0.62, 0.935, 0.36)
  const solderFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.15, 0.06),
    new THREE.MeshStandardMaterial({ map: textures.oscilloscopeScreen, roughness: 0.25 }),
  )
  solderFace.position.set(-0.62, 0.94, 0.436)
  const springHolder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.024, 0.1, 10, 1, true),
    chromeMat,
  )
  springHolder.position.set(-0.5, 0.95, 0.38)
  springHolder.rotation.z = -0.35
  const brassSponge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14),
    new THREE.MeshStandardMaterial({ color: 0xb48a28, metalness: 0.72, roughness: 0.42 }),
  )
  brassSponge.position.set(-0.62, 0.915, 0.2)
  const solderSpool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 0.055, 14),
    new THREE.MeshStandardMaterial({ map: textures.aiBrushedSteel, metalness: 0.85, roughness: 0.28 }),
  )
  solderSpool.position.set(-0.78, 0.925, 0.36)
  group.add(solderBase, solderFace, springHolder, brassSponge, solderSpool)

  // Digital Multimeter (12.48V LCD)
  const meterBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.035, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }),
  )
  meterBody.position.set(0.24, 0.915, 0.42)
  meterBody.rotation.y = -0.18
  const meterLcd = new THREE.Mesh(
    new THREE.PlaneGeometry(0.085, 0.045),
    new THREE.MeshBasicMaterial({ map: textures.multimeterLcd }),
  )
  meterLcd.rotation.x = -Math.PI / 2
  meterLcd.rotation.z = -0.18
  meterLcd.position.set(0.23, 0.934, 0.39)
  group.add(meterBody, meterLcd)

  // Combination Square, Steel Ruler, Jumper Wires & Crumpled Red Shop Rag
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.005, 0.032), chromeMat)
  ruler.position.set(0.55, 0.9, 0.44)
  ruler.rotation.y = 0.15
  const rag = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.075, 1),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.95 }),
  )
  rag.scale.set(1.4, 0.45, 1.1)
  rag.position.set(0.95, 0.92, 0.44)
  for (const [col, wx] of [
    [0xef4444, 0.48],
    [0x3b82f6, 0.54],
  ] as [number, number][]) {
    const wire = new THREE.Mesh(
      new THREE.TorusGeometry(0.06, 0.006, 6, 16),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }),
    )
    wire.rotation.x = Math.PI / 2
    wire.position.set(wx, 0.905, 0.25)
    group.add(wire)
  }
  group.add(ruler, rag)

  // Cantilevered Red Steel Toolbox with Realistic Drawer Front + Under-Bench Tool Chest
  const toolbox = new THREE.Group()
  const tbBody = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.26), redToolboxMat)
  tbBody.position.y = 0.11
  const tbFront = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.2),
    new THREE.MeshStandardMaterial({ map: textures.aiRedToolboxFront, roughness: 0.32, metalness: 0.4 }),
  )
  tbFront.position.set(0, 0.11, 0.132)
  const tray1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.055, 0.12), redToolboxMat)
  tray1.position.set(0, 0.25, -0.13)
  const tray2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.055, 0.12), redToolboxMat)
  tray2.position.set(0, 0.25, 0.13)
  for (let w = 0; w < 3; w++) {
    const wrench = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.018), chromeMat)
    wrench.position.set(-0.1 + w * 0.1, 0.282, 0.13)
    wrench.rotation.y = 0.25
    toolbox.add(wrench)
  }
  toolbox.add(tbBody, tbFront, tray1, tray2)
  toolbox.position.set(1.12, 0.9, -0.24)
  toolbox.rotation.y = -0.28
  group.add(toolbox)

  // Under-Bench Rolling Red Drawer Chest (textured front drawers)
  const chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.56), redToolboxMat)
  chestBox.position.set(-0.76, 0.38, -0.1)
  chestBox.castShadow = true
  const chestFront = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.68),
    new THREE.MeshStandardMaterial({ map: textures.aiRedToolboxFront, roughness: 0.34, metalness: 0.42 }),
  )
  chestFront.position.set(-0.76, 0.38, 0.182)
  group.add(chestBox, chestFront)

  // Under-Bench Hanging Steel Rail + 4 Forged Red C-Clamps (Screenshot 2 foreground!)
  const clampBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.35, 10), chromeMat)
  clampBar.rotation.z = Math.PI / 2
  clampBar.position.set(0.32, 0.78, 0.54)
  group.add(clampBar)

  for (let i = 0; i < 4; i++) {
    const cx = -0.15 + i * 0.28
    const clamp = new THREE.Group()
    clamp.position.set(cx, 0.71, 0.55)
    clamp.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.15
    const cSpine = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.14, 0.022), redToolboxMat)
    const cTopJaw = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.018, 0.022), redToolboxMat)
    cTopJaw.position.set(0.028, 0.061, 0)
    const cBotJaw = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.018, 0.022), redToolboxMat)
    cBotJaw.position.set(0.028, -0.061, 0)
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 8), chromeMat)
    screw.position.set(0.048, -0.02, 0)
    clamp.add(cSpine, cTopJaw, cBotJaw, screw)
    group.add(clamp)
  }

  // Articulated Side Monitor Arm holding Exploded-View Armor CAD Schematic Display
  const armPole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.92, 12), chromeMat)
  armPole.position.set(1.32, 1.36, -0.45)
  const cadFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.52, 0.03), gunmetalMat)
  cadFrame.position.set(1.12, 1.78, -0.35)
  cadFrame.rotation.y = -0.35
  const cadScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 0.46),
    new THREE.MeshBasicMaterial({ map: textures.explodedCadScreen }),
  )
  cadScreen.position.set(1.11, 1.78, -0.33)
  cadScreen.rotation.y = -0.35
  group.add(armPole, cadFrame, cadScreen)

  // Enable full shadows across Dum-E arm, spur gears, multimeter, tools & bench legs
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj !== robotCollider && obj !== bootCollider) {
      obj.castShadow = true
      obj.receiveShadow = true
    }
  })

  // Inspect camera coordinates for [6] Machinist Bench
  const inspectPos = new THREE.Vector3(0.22, 1.66, 2.68)
  const inspectLook = new THREE.Vector3(0.0, 1.14, 0.0)
  inspectPos.applyAxisAngle(new THREE.Vector3(0, 1, 0), benchRotY).add(benchPos)
  inspectLook.applyAxisAngle(new THREE.Vector3(0, 1, 0), benchRotY).add(benchPos)

  return {
    group,
    suitSlot,
    robotCollider,
    bootCollider,
    robotShoulder,
    robotElbow,
    robotWrist,
    weldSparkLight,
    weldCoreMesh,
    weldRayCross,
    weldSparks,
    sparkVelocities,
    inspectPos,
    inspectLook,
  }
}
