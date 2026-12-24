import * as THREE from 'three'
import type { StudioTextures } from '../textures'

function createGasCylinderTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createLinearGradient(0, 0, 512, 0)
  grad.addColorStop(0, '#073b24')
  grad.addColorStop(0.5, '#0f5c39')
  grad.addColorStop(1, '#06311d')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 512)

  // Industrial shoulder collar band + hazard data placard
  ctx.fillStyle = '#e2e8f0'
  ctx.fillRect(0, 52, 512, 22)
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(140, 145, 232, 148)
  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 4
  ctx.strokeRect(140, 145, 232, 148)
  ctx.fillStyle = '#fef08a'
  ctx.font = '800 24px monospace'
  ctx.textAlign = 'center'
  ctx.fillText('ARGON 75% / CO2', 256, 185)
  ctx.fillStyle = '#34d399'
  ctx.font = '700 18px monospace'
  ctx.fillText('2400 PSI · DOT-3AA', 256, 220)
  ctx.fillStyle = '#cbd5e1'
  ctx.font = '600 14px monospace'
  ctx.fillText('SHIELDING GAS MIXTURE', 256, 255)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createPressureDialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#f8fafc'
  ctx.beginPath()
  ctx.arc(64, 64, 60, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 5
  ctx.stroke()
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * 0.75 + (i / 9) * Math.PI * 1.5
    ctx.beginPath()
    ctx.moveTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40)
    ctx.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52)
    ctx.stroke()
  }
  ctx.strokeStyle = '#dc2626'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(64, 64)
  ctx.lineTo(88, 34)
  ctx.stroke()
  ctx.fillStyle = '#0f172a'
  ctx.beginPath()
  ctx.arc(64, 64, 7, 0, Math.PI * 2)
  ctx.fill()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export const GANTRY_SUIT_BASE_WORLD_Y = 1.24

export interface ExoskeletonBayResult {
  group: THREE.Group
  suitSlot: THREE.Group
  gantryCollider: THREE.Mesh
  welderCollider: THREE.Mesh
  dumeCollider: THREE.Mesh
  serverCollider: THREE.Mesh
  tvCollider: THREE.Mesh
  extraColliders: THREE.Object3D[]
  tvScreenPanel: THREE.Mesh
  cableFibers: THREE.Mesh[]
  inspectPos: THREE.Vector3
  inspectLook: THREE.Vector3
  dispose: () => void
}

export function buildExoskeletonBay(
  textures: StudioTextures,
): ExoskeletonBayResult {
  const group = new THREE.Group()

  const gantryMat = new THREE.MeshStandardMaterial({
    color: 0x1b2028,
    metalness: 0.18,
    roughness: 0.88,
    envMapIntensity: 0.1,
  })
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.14,
  })
  const stainlessMat = new THREE.MeshStandardMaterial({
    map: textures.aiBrushedSteel,
    roughnessMap: textures.brushedSteelRoughness,
    bumpMap: textures.brushedSteelBump,
    bumpScale: 0.004,
    metalness: 0.25,
    roughness: 0.76,
    envMapIntensity: 0.14,
    color: 0x94a3b8,
  })
  const deckTex = textures.aiTurntableArc
  // 100% NON-REFLECTIVE MATTE AI-Textured Perforated Turntable Platform (Ref 31232f91 "NO reflective")
  const armorBaseMat = new THREE.MeshStandardMaterial({
    map: deckTex,
    emissive: 0x5288a6,
    emissiveMap: deckTex,
    emissiveIntensity: 0.33,
    bumpMap: deckTex,
    bumpScale: 0.025,
    metalness: 0.1,
    roughness: 0.94,
    envMapIntensity: 0.06,
  })

  // =========================================================================
  // 1. PERFORATED STEEL ARMOR TURNTABLE & SUSPENDED SUIT GANTRY (2.9, 0, 0.0)
  // =========================================================================
  const gantryPos = new THREE.Vector3(2.9, 0, 0.0)
  const gantryRotY = Math.PI * 0.42
  const gantry = new THREE.Group()
  gantry.position.copy(gantryPos)
  gantry.rotation.y = gantryRotY

  // Outer Beveled Apron Ring & 8 Radial Step Ribs (Photo 9 & 10)
  const outerApron = new THREE.Mesh(
    new THREE.CylinderGeometry(1.74, 2.08, 0.075, 48),
    gantryMat,
  )
  outerApron.position.y = 0.038
  outerApron.receiveShadow = true
  gantry.add(outerApron)

  const ribGeo = new THREE.BoxGeometry(0.14, 0.05, 0.42)
  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2
    const rib = new THREE.Mesh(ribGeo, gantryMat)
    rib.position.set(Math.sin(a) * 1.86, 0.055, Math.cos(a) * 1.86)
    rib.rotation.y = a
    gantry.add(rib)
  }

  // Main Circular Perforated Honeycomb Deck Plate (Photorealistic 1K AI Turntable Texture!)
  const mainDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 1.72, 0.05, 64),
    gantryMat,
  )
  mainDeck.position.y = 0.072
  mainDeck.receiveShadow = true
  const mainDeckFace = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 64),
    armorBaseMat,
  )
  mainDeckFace.rotation.x = -Math.PI / 2
  mainDeckFace.position.y = 0.098
  mainDeckFace.receiveShadow = true
  gantry.add(mainDeck, mainDeckFace)

  // Recessed Soft Muted Inner Arc Ring Diffuser & Matte Structural Walkways (Minimal upward reflection onto Silver Mark-II!)
  const arcGlowMat = new THREE.MeshBasicMaterial({
    color: 0xa5d8f3,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const subtleInnerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.49, 0.56, 48),
    arcGlowMat,
  )
  subtleInnerRing.rotation.x = -Math.PI / 2
  subtleInnerRing.position.y = 0.102
  gantry.add(subtleInnerRing)

  // Matte Non-Reflective Stepped Radial Deck Walkways & Outer Curb Ring
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.035, 10, 48), gantryMat)
  outerRim.rotation.x = Math.PI / 2
  outerRim.position.y = 0.102
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.026, 10, 36), gantryMat)
  innerRim.rotation.x = Math.PI / 2
  innerRim.position.y = 0.102
  gantry.add(outerRim, innerRim)

  const walkwayMat = new THREE.MeshStandardMaterial({
    map: textures.aiBrushedSteel,
    color: 0x3b424d,
    metalness: 0.14,
    roughness: 0.9,
    envMapIntensity: 0.06,
  })
  for (const rw of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const walkway = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 1.06), walkwayMat)
    walkway.position.set(Math.sin(rw) * 1.22, 0.11, Math.cos(rw) * 1.22)
    walkway.rotation.y = rw
    gantry.add(walkway)
  }

  const centerHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.46, 0.042, 32),
    gantryMat,
  )
  centerHub.position.y = 0.095
  const centerHubPlate = new THREE.Mesh(
    new THREE.CircleGeometry(0.43, 36),
    new THREE.MeshStandardMaterial({
      map: deckTex,
      metalness: 0.12,
      roughness: 0.92,
      envMapIntensity: 0.06,
      bumpMap: deckTex,
      bumpScale: 0.016,
    }),
  )
  centerHubPlate.rotation.x = -Math.PI / 2
  centerHubPlate.position.y = 0.117
  gantry.add(centerHub, centerHubPlate)

  // Overhead Steel H-Frame Rig + Dual Industrial Pendant Lamps (3d0d8fd2.jpg ceiling look)
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.16, 0.22), gantryMat)
  topBeam.position.set(0, 4.7, 0)
  gantry.add(topBeam)
  for (const sx of [-1.22, 1.22]) {
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.75, 0.14), gantryMat)
    upright.position.set(sx, 2.38, -0.52)
    upright.castShadow = true
    const shopLampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.72, 8), gantryMat)
    shopLampCord.position.set(sx * 0.9, 4.3, 0.35)
    const shopShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.22, 0.24, 16, 1, true),
      chromeMat,
    )
    shopShade.position.set(sx * 0.9, 3.92, 0.35)
    gantry.add(upright, shopLampCord, shopShade)
  }

  // 4 Interlocking Welded Steel Link Chains aligned dead-center to Mark-II clavicle shackles!
  // Mark-II is at world (2.9, 0.5, 0.0), scale 1.42, rotY = PI/2 -> shackle tops at y = 0.5 + 1.622*1.42 = 2.803m
  // Relative angle delta = PI/2 - gantryRotY (0.08*PI) converts suit-local (+-0.230, +-0.048) cleanly into gantry-local!
  const relAng = Math.PI / 2 - gantryRotY
  const cosR = Math.cos(relAng)
  const sinR = Math.sin(relAng)
  const suitLugs: [number, number][] = [
    [-0.230, 0.048],
    [0.230, 0.048],
    [-0.230, -0.048],
    [0.230, -0.048],
  ]
  const chainCoords: [number, number][] = suitLugs.map(([lx, lz]) => [
    lx * cosR + lz * sinR,
    -lx * sinR + lz * cosR,
  ])
  // Elongated link geometry: outer height 0.074m, inner cavity 0.044m -> pitch 0.040m gives TRUE interlocking overlap!
  // Anchor top link flush inside underside of topBeam (y=4.58) down to clavicle D-rings (y=2.82)
  const linksPerChain = 45
  const linkGeo = new THREE.TorusGeometry(0.022, 0.0062, 8, 14)
  linkGeo.scale(0.84, 1.34, 1.0)
  const chains = new THREE.InstancedMesh(
    linkGeo,
    chromeMat,
    linksPerChain * chainCoords.length,
  )
  const dummy = new THREE.Object3D()
  let linkIdx = 0
  for (const [cx, cz] of chainCoords) {
    for (let i = 0; i < linksPerChain; i++) {
      dummy.position.set(cx, 4.58 - i * 0.04, cz)
      dummy.rotation.set(0, relAng + (i % 2 === 0 ? 0 : Math.PI / 2), 0)
      dummy.updateMatrix()
      chains.setMatrixAt(linkIdx, dummy.matrix)
      linkIdx += 1
    }
  }
  chains.instanceMatrix.needsUpdate = true
  gantry.add(chains)

  // Suit Slot (feet align cleanly if custom .OBJ uploaded)
  const suitSlot = new THREE.Group()
  suitSlot.position.set(0, 0.92, 0)
  gantry.add(suitSlot)

  const gantryCollider = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.85, 2.2, 16),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  gantryCollider.position.set(0, 2.1, 0)
  gantryCollider.userData.interactiveId = 'exo-gantry'
  gantry.add(gantryCollider)

  // Rear Pillar Instrumentation Cable Loops (Torso waist cables flow directly from sliced Mark-II in propsLoader!)
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.72 })
  const conduitMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.38 })
  const cableFibers: THREE.Mesh[] = []

  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1
    const sx = side * 1.08
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 2.4, -0.45),
      new THREE.Vector3(sx * 1.15, 1.1, -0.52),
      new THREE.Vector3(sx * 0.75, 0.14, -0.3 + i * 0.05),
    ])
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.015, 7, false),
      i % 2 === 0 ? conduitMat : hoseMat,
    )
    cableFibers.push(mesh)
    gantry.add(mesh)
  }

  // Coiled Black Cable Loops on Perimeter Edge of Turntable
  for (let c = 0; c < 3; c++) {
    const coil = new THREE.Mesh(
      new THREE.TorusGeometry(0.26 + c * 0.05, 0.015, 8, 28),
      hoseMat,
    )
    coil.rotation.x = Math.PI / 2
    coil.position.set(-0.92 + c * 0.06, 0.09, -0.58 + c * 0.05)
    gantry.add(coil)
  }

  // Horizontal Stainless Vacuum Milling Chamber Console Behind Suit (e296da99.jpg center-left!)
  const vacChamber = new THREE.Group()
  vacChamber.position.set(-0.4, 0, -1.75)
  vacChamber.rotation.y = 0.35
  const vacBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 0.76), gantryMat)
  vacBase.position.y = 0.24
  const vacDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.38, 24), stainlessMat)
  vacDrum.rotation.z = Math.PI / 2
  vacDrum.position.y = 0.78
  vacChamber.add(vacBase, vacDrum)
  for (const fx of [-0.52, -0.18, 0.18, 0.52]) {
    const flange = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 10, 24), gantryMat)
    flange.rotation.y = Math.PI / 2
    flange.position.set(fx, 0.78, 0)
    vacChamber.add(flange)
  }
  const vacDeskTray = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.36), chromeMat)
  vacDeskTray.position.set(0.12, 0.56, 0.44)
  vacDeskTray.rotation.x = 0.22
  const vacConsoleTower = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.32), stainlessMat)
  vacConsoleTower.position.set(-0.48, 0.38, 0.52)
  vacChamber.add(vacDeskTray, vacConsoleTower)
  group.add(vacChamber)

  group.add(gantry)

  // =========================================================================
  // 2. FLOOR-MOUNTED HIGH-DETAIL BIG DUM-E ROBOTIC ARM (Charcoal Gunmetal Match -> 52ee5360.jpg!)
  // =========================================================================
  const dume = new THREE.Group()
  dume.position.set(0.38, 0, 2.15)
  dume.rotation.y = -0.32

  const dumeArmSteelMat = new THREE.MeshStandardMaterial({
    color: 0x353d47,
    roughnessMap: textures.brushedSteelRoughness,
    metalness: 0.72,
    roughness: 0.44,
  })
  const dumeYellowMat = new THREE.MeshStandardMaterial({
    color: 0xb48216,
    roughness: 0.42,
    metalness: 0.28,
  })
  const dumeDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e242d,
    roughness: 0.48,
    metalness: 0.62,
  })

  // Heavy Bolted Octagonal Floor Plate + 8 Flanged Gussets + Leveling Pads
  const dumeFloorBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.58, 0.14, 16),
    dumeDarkMat,
  )
  dumeFloorBase.position.y = 0.07
  dumeFloorBase.castShadow = true
  dume.add(dumeFloorBase)

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.24), dumeArmSteelMat)
    gusset.position.set(Math.sin(a) * 0.36, 0.14, Math.cos(a) * 0.36)
    gusset.rotation.y = a
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 6), chromeMat)
    bolt.position.set(Math.sin(a) * 0.48, 0.04, Math.cos(a) * 0.48)
    dume.add(gusset, bolt)
  }

  // Pedestal Turret & Tapered Chamfered Twin Lift Struts + Perforated Lattice Brackets
  const dumeTurret = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.36, 0.42, 24),
    dumeArmSteelMat,
  )
  dumeTurret.position.y = 0.35
  dumeTurret.castShadow = true
  dume.add(dumeTurret)

  for (const sx of [-0.16, 0.16]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.08, 0.26), dumeArmSteelMat)
    leg.position.set(sx, 0.96, -0.06)
    leg.rotation.x = 0.18
    leg.castShadow = true
    const bracePlate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.88, 0.18), dumeDarkMat)
    bracePlate.position.set(sx * 1.48, 0.94, -0.06)
    bracePlate.rotation.x = 0.18
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.72, 16), dumeDarkMat)
    piston.position.set(sx, 0.78, 0.16)
    piston.rotation.x = 0.28
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.52, 14), chromeMat)
    rod.position.set(sx, 1.12, 0.06)
    rod.rotation.x = 0.28
    dume.add(leg, bracePlate, piston, rod)
  }

  // Detailed Matte Mustard-Yellow Industrial Shoulder Drum Assemblies (52ee5360.jpg!)
  for (const sx of [-0.26, 0.26]) {
    const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.036, 12, 28), dumeYellowMat)
    rimTorus.rotation.y = Math.PI / 2
    rimTorus.position.set(sx, 1.44, 0.04)
    const innerWeb = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 20), dumeDarkMat)
    innerWeb.rotation.z = Math.PI / 2
    innerWeb.position.set(sx, 1.44, 0.04)
    const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.12, 16), chromeMat)
    hubCap.rotation.z = Math.PI / 2
    hubCap.position.set(sx, 1.44, 0.04)
    for (let sp = 0; sp < 4; sp++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.32, 0.036), dumeYellowMat)
      spoke.position.set(sx, 1.44, 0.04)
      spoke.rotation.x = (sp / 4) * Math.PI
      dume.add(spoke)
    }
    dume.add(rimTorus, innerWeb, hubCap)
  }
  const shoulderAxel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.44, 20),
    dumeArmSteelMat,
  )
  shoulderAxel.rotation.z = Math.PI / 2
  shoulderAxel.position.set(0, 1.44, 0.04)
  dume.add(shoulderAxel)

  // Tapered Upper Boom + Parallel Side Gussets + Dual Hydraulic Actuators
  const dumeUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.145, 0.74, 16), dumeArmSteelMat)
  dumeUpper.position.set(0, 1.76, -0.06)
  dumeUpper.rotation.x = -0.35
  dumeUpper.castShadow = true
  for (const px of [-0.11, 0.11]) {
    const boomRam = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.65, 10), chromeMat)
    boomRam.position.set(px, 1.74, 0.08)
    boomRam.rotation.x = -0.35
    dume.add(boomRam)
  }
  const dumeSpineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.65, -0.25),
    new THREE.Vector3(0.05, 1.48, -0.26),
    new THREE.Vector3(0.02, 2.22, -0.18),
    new THREE.Vector3(0, 2.08, 0.48),
  ])
  dume.add(new THREE.Mesh(new THREE.TubeGeometry(dumeSpineCurve, 22, 0.02, 8, false), hoseMat))

  const elbowJoint = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.26, 18),
    dumeDarkMat,
  )
  elbowJoint.rotation.z = Math.PI / 2
  elbowJoint.position.set(0, 2.06, -0.18)
  const elbowCapL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 14), dumeYellowMat)
  elbowCapL.rotation.z = Math.PI / 2
  elbowCapL.position.set(0, 2.06, -0.18)
  dume.add(elbowCapL)

  const foreArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.095, 0.96, 18),
    dumeArmSteelMat,
  )
  foreArm.rotation.x = 1.42
  foreArm.position.set(0, 2.0, 0.28)
  foreArm.castShadow = true
  const wristHead = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.22, 16), dumeDarkMat)
  wristHead.rotation.x = Math.PI / 2
  wristHead.position.set(0, 1.94, 0.76)
  const camSensor = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.11, 14), chromeMat)
  camSensor.rotation.x = Math.PI / 2
  camSensor.position.set(0, 2.07, 0.76)
  const camLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.02, 12),
    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  )
  camLens.rotation.x = Math.PI / 2
  camLens.position.set(0, 2.07, 0.82)
  // Twin Tool Floodlights flanking Dum-E's camera + Dual Articulated Servo Claws
  for (const lx of [-0.075, 0.075]) {
    const floodBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.021, 0.06, 12), chromeMat)
    floodBezel.rotation.x = Math.PI / 2
    floodBezel.position.set(lx, 2.03, 0.8)
    const floodFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.019, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7 }),
    )
    floodFace.position.set(lx, 2.03, 0.831)
    dume.add(floodBezel, floodFace)
  }
  for (const gx of [-0.058, 0.058]) {
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.044, 0.2), chromeMat)
    jaw.position.set(gx, 1.92, 0.92)
    dume.add(jaw)
  }
  const dumeCollider = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.2, 1.3),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  dumeCollider.position.set(0, 1.1, 0.2)
  dumeCollider.userData.interactiveId = 'robot-arm'
  dumeCollider.userData.animTarget = dume
  dume.add(dumeUpper, elbowJoint, foreArm, wristHead, camSensor, camLens, dumeCollider)
  group.add(dume)

  // =========================================================================
  // 2B. WOODEN CRATES, YELLOW BINS, OLIVE CASES, ROLLING CARTS & RED DOLLY
  // =========================================================================
  const woodCrateMat = new THREE.MeshStandardMaterial({ map: textures.woodCrateTex, roughness: 0.85 })
  const yellowBinMat = new THREE.MeshStandardMaterial({ map: textures.yellowBinTex, roughness: 0.45 })
  const oliveCaseMat = new THREE.MeshStandardMaterial({ map: textures.oliveCaseTex, roughness: 0.55 })

  const addRollingCart = (cx: number, cz: number, rotY: number, variant: 'crates' | 'yellow' | 'mixed') => {
    const cart = new THREE.Group()
    cart.position.set(cx, 0, cz)
    cart.rotation.y = rotY

    for (const sx of [-0.54, 0.54]) {
      for (const sz of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.86, 10), chromeMat)
        leg.position.set(sx, 0.46, sz)
        const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.024, 12), hoseMat)
        caster.rotation.z = Math.PI / 2
        caster.position.set(sx, 0.04, sz)
        cart.add(leg, caster)
      }
    }
    for (const sy of [0.16, 0.82]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.032, 0.62), stainlessMat)
      shelf.position.y = sy
      shelf.castShadow = true
      shelf.receiveShadow = true
      cart.add(shelf)
    }

    // Lower shelf: Yellow ribbed storage bins (Photo 9 & 10)
    for (const bx of [-0.28, 0.28]) {
      const bin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.44), yellowBinMat)
      bin.position.set(bx, 0.32, 0)
      bin.castShadow = true
      cart.add(bin)
    }
    // Upper shelf: Olive tactical cases or stenciled wood crates
    if (variant === 'crates') {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.46), woodCrateMat)
      crate.position.set(-0.18, 1.0, 0)
      crate.rotation.y = 0.08
      crate.castShadow = true
      cart.add(crate)
    } else if (variant === 'mixed') {
      const olive = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.42), oliveCaseMat)
      olive.position.set(-0.22, 0.96, 0)
      olive.castShadow = true
      const smallCrate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.38), woodCrateMat)
      smallCrate.position.set(0.32, 0.98, 0)
      smallCrate.castShadow = true
      cart.add(olive, smallCrate)
    } else {
      const olive = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.26, 0.44), oliveCaseMat)
      olive.position.set(0, 0.97, 0)
      olive.castShadow = true
      cart.add(olive)
    }
    group.add(cart)
  }

  addRollingCart(-0.85, 4.15, 0.22, 'mixed')
  addRollingCart(1.85, 5.25, -0.18, 'crates')
  addRollingCart(-3.8, 5.4, 0.85, 'yellow')

  // Workshop Wire-Shelves Bay Crates, Yellow Totes & Floor Wires (Aligned cleanly inside open bay floors)
  addRollingCart(-3.2, 7.2, 0.14, 'crates')
  addRollingCart(-2.15, 9.85, -0.32, 'mixed')

  // Floor Stacked Stenciled Wooden Crates & Yellow Storage Totes -> INSTANCED (13 draws -> 2 draws!)
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1)
  const instDummy = new THREE.Object3D()

  const cratePositions: [number, number, number, number][] = [
    [-1.75, 0.24, 5.1, 0.16],
    [-1.72, 0.67, 5.08, -0.1],
    [-4.85, 0.24, 9.4, 0.08],
    [-4.82, 0.67, 9.38, -0.18],
    [-2.55, 0.24, 10.45, 0.22],
    [1.85, 0.24, 9.2, -0.14],
    [1.88, 0.67, 9.18, 0.09],
  ]
  const crateInstances = new THREE.InstancedMesh(unitBoxGeo, woodCrateMat, cratePositions.length)
  crateInstances.castShadow = true
  crateInstances.receiveShadow = true
  cratePositions.forEach(([cx, cy, cz, ry], i) => {
    instDummy.position.set(cx, cy, cz)
    instDummy.rotation.set(0, ry, 0)
    instDummy.scale.set(cy > 0.5 ? 0.52 : 0.68, cy > 0.5 ? 0.38 : 0.48, cy > 0.5 ? 0.44 : 0.56)
    instDummy.updateMatrix()
    crateInstances.setMatrixAt(i, instDummy.matrix)
  })
  crateInstances.instanceMatrix.needsUpdate = true
  group.add(crateInstances)

  const yellowPositions: [number, number, number, number][] = [
    [-0.98, 0.17, 5.15, 0.28],
    [-4.1, 0.17, 9.5, -0.12],
    [-5.4, 0.17, 8.6, 0.36],
    [-1.85, 0.17, 10.6, 0.04],
    [2.58, 0.17, 9.35, 0.2],
    [2.62, 0.5, 9.32, -0.06],
  ]
  const yellowInstances = new THREE.InstancedMesh(unitBoxGeo, yellowBinMat, yellowPositions.length)
  yellowInstances.castShadow = true
  yellowInstances.receiveShadow = true
  yellowPositions.forEach(([yx, yy, yz, ry], i) => {
    instDummy.position.set(yx, yy, yz)
    instDummy.rotation.set(0, ry, 0)
    instDummy.scale.set(0.56, 0.34, 0.44)
    instDummy.updateMatrix()
    yellowInstances.setMatrixAt(i, instDummy.matrix)
  })
  yellowInstances.instanceMatrix.needsUpdate = true
  group.add(yellowInstances)

  // Additional Red & Black Floor Cables Inside Workshop Bay & Main Bay
  const redWireMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.52 })
  const workshopCables: { pts: [number, number][]; red: boolean; rad: number }[] = [
    { pts: [[-4.8, 9.2], [-3.6, 8.6], [-2.8, 7.6], [-1.5, 8.8]], red: true, rad: 0.018 },
    { pts: [[-5.6, 8.2], [-4.2, 7.8], [-2.5, 9.4], [-1.2, 10.2]], red: false, rad: 0.022 },
    { pts: [[-0.6, 6.2], [-1.2, 7.2], [-2.2, 7.9]], red: true, rad: 0.016 },
    { pts: [[1.9, 8.8], [3.0, 9.6], [4.1, 10.6]], red: true, rad: 0.017 },
    { pts: [[2.2, 9.0], [3.3, 10.0], [4.35, 10.85]], red: false, rad: 0.021 },
  ]
  for (const route of workshopCables) {
    const curve = new THREE.CatmullRomCurve3(
      route.pts.map(([x, z]) => new THREE.Vector3(x, route.rad, z)),
    )
    group.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(curve, 22, route.rad, 8, false),
        route.red ? redWireMat : hoseMat,
      ),
    )
  }

  // Red 2-Wheel Hand-Truck Pressurized Tank Dolly (Photo 10 center)
  const dolly = new THREE.Group()
  dolly.position.set(1.38, 0, 3.12)
  dolly.rotation.y = 0.42
  const redFrameMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.48, roughness: 0.34 })
  for (const sx of [-0.18, 0.18]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.18, 10), redFrameMat)
    rail.position.set(sx, 0.6, 0)
    rail.rotation.x = -0.14
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.045, 16), hoseMat)
    wheel.rotation.z = Math.PI / 2
    wheel.position.set(sx * 1.18, 0.11, -0.06)
    dolly.add(rail, wheel)
  }
  const redTank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.92, 18),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.58, roughness: 0.28 }),
  )
  redTank.position.set(0, 0.54, 0.12)
  redTank.rotation.x = -0.14
  dumeFloorBase.castShadow = true
  const valve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.03, 0.1, 10),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.88, roughness: 0.22 }),
  )
  valve.position.set(0, 1.04, 0.05)
  const dollyCollider = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 1.35, 0.65),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  dollyCollider.position.set(0, 0.68, 0.04)
  dollyCollider.userData.interactiveId = 'extinguisher'
  dollyCollider.userData.animTarget = dolly
  dolly.add(redTank, valve, dollyCollider)
  group.add(dolly)

  // Thick Red & Black Power/Hydraulic Cables Snaking Across the Floor (Photo 10)
  const floorCableRoutes: { pts: [number, number][]; red: boolean; rad: number }[] = [
    { pts: [[1.6, 1.3], [0.9, 1.7], [0.4, 2.1]], red: true, rad: 0.015 },
    { pts: [[1.4, 1.5], [0.6, 2.2], [-0.4, 3.6], [-0.8, 4.1]], red: false, rad: 0.022 },
    { pts: [[1.9, 1.6], [1.6, 2.5], [1.4, 3.1]], red: true, rad: 0.014 },
    { pts: [[2.1, 1.65], [2.0, 3.2], [1.85, 5.1]], red: false, rad: 0.02 },
    { pts: [[4.1, -0.9], [4.6, -0.8], [5.0, -0.75]], red: false, rad: 0.018 },
  ]
  for (const route of floorCableRoutes) {
    const curve = new THREE.CatmullRomCurve3(
      route.pts.map(([x, z]) => new THREE.Vector3(x, route.rad, z)),
    )
    group.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, route.rad, 8, false),
        route.red ? redWireMat : hoseMat,
      ),
    )
  }

  // =========================================================================
  // 3. SERVER RACKS ON EXACT WORKSHOP BACK WALL SLOT (X=4.4, Z=11.15)
  // =========================================================================
  const racksGroup = new THREE.Group()
  racksGroup.position.set(4.4, 0, 11.15)
  racksGroup.rotation.y = Math.PI
  const rackMat = new THREE.MeshStandardMaterial({
    map: textures.aiDumeRobot,
    color: 0x1a2028,
    metalness: 0.76,
    roughness: 0.42,
  })
  const rackFrontMat = new THREE.MeshStandardMaterial({
    map: textures.aiServerRackFront,
    roughness: 0.38,
    metalness: 0.55,
  })

  for (let r = 0; r < 3; r++) {
    const rack = new THREE.Group()
    rack.position.x = (r - 1) * 0.9
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.35, 0.88), rackMat)
    cabinet.position.y = 1.175
    cabinet.castShadow = true
    rack.add(cabinet)

    const frontDoor = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 2.2),
      rackFrontMat,
    )
    frontDoor.position.set(0, 1.18, 0.443)
    rack.add(frontDoor)

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 0.92), gantryMat)
    topCap.position.y = 2.36
    rack.add(topCap)

    racksGroup.add(rack)
  }
  const serverCollider = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 2.4, 1.0),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  serverCollider.position.set(0, 1.2, 0.2)
  serverCollider.userData.interactiveId = 'server-racks'
  serverCollider.userData.animTarget = racksGroup
  racksGroup.add(serverCollider)
  group.add(racksGroup)

  // =========================================================================
  // 3B. ARCHITECTURAL STAIRCASE INSIDE BACK YELLOW GLASS ROOM (Photo 11 & 12)
  // =========================================================================
  const stairGroup = new THREE.Group()
  stairGroup.position.set(8.2, 0, 13.6)
  const treadMat = new THREE.MeshStandardMaterial({
    color: 0x3b3f44,
    roughness: 0.78,
    metalness: 0.1,
  })
  for (let s = 0; s < 10; s++) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 1.35), treadMat)
    tread.position.set(s * 0.44, 0.24 + s * 0.25, 0)
    stairGroup.add(tread)
  }
  const railPts = [
    new THREE.Vector3(-0.2, 1.05, -0.62),
    new THREE.Vector3(4.2, 3.4, -0.62),
  ]
  const handrail = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.LineCurve3(railPts[0], railPts[1]), 8, 0.025, 8, false),
    chromeMat,
  )
  stairGroup.add(handrail)
  group.add(stairGroup)

  // =========================================================================
  // 3C. LIVING TV BAY MICRO-PROPS & TONY POSTER FRAME (Images 7 & 8)
  // =========================================================================
  const loungeProps = new THREE.Group()

  // tony_poster.png mounted flush inside white-matted gallery frame Plane.019 (26.369, 1.728, 11.664)
  const posterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.86),
    new THREE.MeshStandardMaterial({
      map: textures.tonyPoster,
      roughness: 0.32,
      metalness: 0.04,
      side: THREE.FrontSide,
    }),
  )
  posterMesh.position.set(26.3686, 1.728, 11.664)
  posterMesh.rotation.y = Math.PI
  loungeProps.add(posterMesh)

  // Live Interactive Widescreen Smart TV Panel mounted flush in Plane.020 bezel (24.239, 1.768, 11.505)
  const tvScreenPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.82, 1.01),
    new THREE.MeshBasicMaterial({ color: 0x090f15 }),
  )
  tvScreenPanel.position.set(24.2392, 1.7679, 11.504)
  tvScreenPanel.rotation.order = 'YXZ'
  tvScreenPanel.rotation.y = Math.PI
  tvScreenPanel.rotation.x = 0.08
  loungeProps.add(tvScreenPanel)

  // Dual Brushed Chrome Cylindrical Trash Bins beside Kitchen & Sideboard (Image 7)
  for (const bx of [25.18, 25.49]) {
    const binBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.13, 0.66, 22),
      stainlessMat,
    )
    binBody.position.set(bx, 0.33, 11.34)
    binBody.castShadow = true
    const binCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.142, 0.142, 0.045, 22),
      chromeMat,
    )
    binCollar.position.set(bx, 0.65, 11.34)
    loungeProps.add(binBody, binCollar)
  }

  // Vertical Brushed Chrome 2-Blade Aviation Propeller Sculpture beside TV (Centered pivot for spin animation!)
  const propRotor = new THREE.Group()
  propRotor.position.set(22.98, 1.78, 11.58)
  const propHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.08, 16),
    chromeMat,
  )
  propHub.rotation.x = Math.PI / 2
  const bladeShape = new THREE.Shape()
  bladeShape.moveTo(0, -0.04)
  bladeShape.quadraticCurveTo(0.09, 0.25, 0.04, 0.68)
  bladeShape.lineTo(-0.02, 0.68)
  bladeShape.quadraticCurveTo(-0.07, 0.25, 0, -0.04)
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.018, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004 })
  const bladeUp = new THREE.Mesh(bladeGeo, stainlessMat)
  bladeUp.position.set(0, 0, -0.02)
  const bladeDown = new THREE.Mesh(bladeGeo, stainlessMat)
  bladeDown.position.set(0, 0, -0.02)
  bladeDown.rotation.z = Math.PI
  propRotor.add(propHub, bladeUp, bladeDown)
  loungeProps.add(propRotor)

  const propCollider = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.45, 0.35),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  propCollider.position.set(22.98, 1.78, 11.52)
  propCollider.userData.interactiveId = 'lounge-prop'
  propCollider.userData.animTarget = propRotor
  const posterCollider = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1.0, 0.3),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  posterCollider.position.set(26.37, 1.73, 11.55)
  posterCollider.userData.interactiveId = 'lounge-prop'
  posterCollider.userData.animTarget = propRotor
  const cratesMainCollider = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.3, 1.3),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  cratesMainCollider.position.set(-1.35, 0.65, 4.65)
  cratesMainCollider.userData.interactiveId = 'crates-tools'
  const cratesBayCollider = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.3, 2.4),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  cratesBayCollider.position.set(-3.6, 0.65, 8.8)
  cratesBayCollider.userData.interactiveId = 'crates-tools'
  loungeProps.add(propCollider, posterCollider, cratesMainCollider, cratesBayCollider)

  // Silver Bowl + Fruit & Sculpture on TV Sideboard Cube.028 (24.3, 0.72, 11.35)
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.1, 0.09, 20),
    chromeMat,
  )
  bowl.position.set(24.0, 0.745, 11.32)
  const sculpture = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.075, 0.022, 48, 10),
    chromeMat,
  )
  sculpture.position.set(24.62, 0.8, 11.32)
  loungeProps.add(bowl, sculpture)

  // Articulated Chrome Reading Lamp Beside Sofa (Image 7 right)
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.03, 18), chromeMat)
  lampBase.position.set(21.9, 0.015, 6.25)
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.15, 10), chromeMat)
  lampPost.position.set(21.9, 0.58, 6.25)
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 8), chromeMat)
  lampArm.position.set(22.02, 1.24, 6.25)
  lampArm.rotation.z = -0.75
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.12, 16), chromeMat)
  lampShade.position.set(22.18, 1.32, 6.25)
  loungeProps.add(lampBase, lampPost, lampArm, lampShade)

  // Clickable Collider Over Living Lounge TV Screen (Plane.020)
  const tvCollider = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.1, 0.25),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  tvCollider.position.set(24.24, 1.77, 11.46)
  tvCollider.userData.interactiveId = 'tv-hyle'
  loungeProps.add(tvCollider)

  group.add(loungeProps)

  // =========================================================================
  // 4. ROLLING LINCOLN PRECISION TIG 265 WELDER (Facing +X toward Command Desk!)
  // =========================================================================
  const welder = new THREE.Group()
  welder.position.set(5.05, 0, -0.75)
  welder.rotation.y = Math.PI * 0.44

  const welderChassisMat = new THREE.MeshStandardMaterial({
    color: 0x262b33,
    roughnessMap: textures.brushedSteelRoughness,
    metalness: 0.72,
    roughness: 0.44,
  })
  const welderBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.9, 0.94), welderChassisMat)
  welderBody.position.y = 0.58
  welderBody.castShadow = true
  const welderRedRoof = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.06, 0.96),
    new THREE.MeshStandardMaterial({
      map: textures.aiRedToolboxFront,
      color: 0x991b1b,
      metalness: 0.42,
      roughness: 0.36,
    }),
  )
  welderRedRoof.position.y = 1.04
  welder.add(welderRedRoof)

  // Louver Air Vents + Tubular Chrome Push Handle + Digital Control Faceplate
  for (let v = 0; v < 5; v++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.46), dumeDarkMat)
    louver.position.set(-0.345, 0.42 + v * 0.07, 0)
    welder.add(louver)
  }
  const pushHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.72, 10), chromeMat)
  pushHandle.rotation.z = Math.PI / 2
  pushHandle.position.set(0, 1.06, -0.52)
  welder.add(pushHandle)

  const faceplate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.68),
    new THREE.MeshStandardMaterial({
      map: textures.aiWelderPanel,
      roughness: 0.34,
      metalness: 0.42,
    }),
  )
  faceplate.position.set(0, 0.64, 0.474)
  for (const kx of [-0.14, 0.14]) {
    const dialKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.035, 14), chromeMat)
    dialKnob.rotation.x = Math.PI / 2
    dialKnob.position.set(kx, 0.54, 0.49)
    welder.add(dialKnob)
  }

  // Dual Coiled Welding Lead Holder on Side
  const copperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.36, 0.68, 0.25),
    new THREE.Vector3(0.44, 0.42, 0.14),
    new THREE.Vector3(0.37, 0.65, -0.04),
  ])
  const copperCable = new THREE.Mesh(
    new THREE.TubeGeometry(copperCurve, 16, 0.014, 8, false),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 }),
  )

  // High-pressure Argon/CO2 Cylinder (Satin emerald enamel tank + weld neck + brass CGA-580 valve + dual gauges + feed line!)
  const gasTex = createGasCylinderTexture()
  const dialTex = createPressureDialTexture()
  const gasCylinderMat = new THREE.MeshPhysicalMaterial({
    map: gasTex,
    metalness: 0.42,
    roughness: 0.34,
    clearcoat: 0.28,
    clearcoatRoughness: 0.25,
  })
  const gasTank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 1.24, 28),
    gasCylinderMat,
  )
  gasTank.position.set(0, 0.78, -0.64)
  const tankFootRing = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.156, 0.08, 28), dumeDarkMat)
  tankFootRing.position.set(0, 0.16, -0.64)
  const tankShoulder = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    gasCylinderMat,
  )
  tankShoulder.position.set(0, 1.4, -0.64)
  const bottleRingCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.06, 18), dumeArmSteelMat)
  bottleRingCollar.position.set(0, 1.545, -0.64)
  const cageHalo = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.011, 10, 24), dumeDarkMat)
  cageHalo.rotation.x = Math.PI / 2
  cageHalo.position.set(0, 1.66, -0.64)
  for (const sy of [0.42, 0.96]) {
    const chainStrap = new THREE.Mesh(new THREE.TorusGeometry(0.151, 0.011, 8, 24), chromeMat)
    chainStrap.rotation.x = Math.PI / 2
    chainStrap.position.set(0, sy, -0.64)
    welder.add(chainStrap)
  }
  const tankShelf = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.42), dumeDarkMat)
  tankShelf.position.set(0, 0.11, -0.62)
  welder.add(tankFootRing, tankShelf)

  const brassReg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.032, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.88, roughness: 0.22 }),
  )
  brassReg.position.set(0, 1.61, -0.64)
  const regHandwheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.007, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55 }),
  )
  regHandwheel.rotation.x = Math.PI / 2
  regHandwheel.position.set(0, 1.69, -0.64)
  for (const gx of [-0.048, 0.048]) {
    const dialCase = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.024, 18), brassReg.material)
    dialCase.rotation.x = Math.PI / 2
    dialCase.position.set(gx, 1.62, -0.585)
    const dialFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.031, 18),
      new THREE.MeshBasicMaterial({ map: dialTex }),
    )
    dialFace.position.set(gx, 1.62, -0.572)
    welder.add(dialCase, dialFace)
  }
  const argonFeedCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 1.58, -0.58),
    new THREE.Vector3(-0.18, 1.38, -0.53),
    new THREE.Vector3(-0.14, 0.92, -0.45),
  ])
  welder.add(
    tankShoulder,
    bottleRingCollar,
    cageHalo,
    regHandwheel,
    new THREE.Mesh(new THREE.TubeGeometry(argonFeedCurve, 14, 0.01, 7, false), hoseMat),
  )

  for (const wx of [-0.34, 0.34]) {
    for (const wz of [-0.36, 0.36]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.045, 14),
        hoseMat,
      )
      wheel.rotation.z = Math.PI / 2
      wheel.position.set(wx, 0.075, wz)
      welder.add(wheel)
    }
  }

  const welderCollider = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 1.2, 1.2),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  welderCollider.position.y = 0.65
  welderCollider.userData.interactiveId = 'tig-welder'
  welderCollider.userData.animTarget = welder

  welder.add(welderBody, faceplate, copperCable, gasTank, brassReg, welderCollider)
  group.add(welder)

  const extraColliders: THREE.Object3D[] = [
    dollyCollider,
    propCollider,
    posterCollider,
    cratesMainCollider,
    cratesBayCollider,
  ]

  // Ensure every crate, bin, cable, tank, server rack & lounge accessory casts real shadows
  group.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh &&
      obj !== gantryCollider &&
      obj !== welderCollider &&
      obj !== dumeCollider &&
      obj !== serverCollider &&
      obj !== tvCollider &&
      !extraColliders.includes(obj)
    ) {
      obj.castShadow = true
      obj.receiveShadow = true
    }
  })

  // Inspect camera coordinates for [7] Exoskeleton Gantry & Welder
  const inspectPos = new THREE.Vector3(0.45, 2.15, 3.15)
  const inspectLook = new THREE.Vector3(0, 2.05, 0)
  inspectPos.applyAxisAngle(new THREE.Vector3(0, 1, 0), gantryRotY).add(gantryPos)
  inspectLook.applyAxisAngle(new THREE.Vector3(0, 1, 0), gantryRotY).add(gantryPos)

  return {
    group,
    suitSlot,
    gantryCollider,
    welderCollider,
    dumeCollider,
    serverCollider,
    tvCollider,
    extraColliders,
    tvScreenPanel,
    cableFibers,
    inspectPos,
    inspectLook,
    dispose: () => {
      gasTex.dispose()
      dialTex.dispose()
      const geos = new Set<THREE.BufferGeometry>()
      const mats = new Set<THREE.Material>()
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry) geos.add(obj.geometry)
          if (Array.isArray(obj.material)) obj.material.forEach((m) => mats.add(m))
          else if (obj.material) mats.add(obj.material)
        }
      })
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
    },
  }
}
