import * as THREE from 'three'
import type { StudioTextures } from '../textures'

export interface CommandDeskResult {
  group: THREE.Group
  monitorAnchors: THREE.Group[]
  monitorColliders: THREE.Mesh[]
  chestCollider: THREE.Mesh
  chestCoreRing: THREE.Mesh
  chestLight: THREE.PointLight
  transceiverLeds: THREE.Mesh[]
}

export const DESK_CENTER_X = 16.0
export const DESK_CENTER_Z = 0.2
export const DESK_HEIGHT = 0.8
export const MONITOR_ARC_CENTER_Z = 4.3
export const MONITOR_ARC_RADIUS = 4.65
export const MONITOR_WIDTH_3D = 1.44
export const MONITOR_HEIGHT_3D = 0.88
export const CHAIR_EYE_WORLD_POS = new THREE.Vector3(DESK_CENTER_X + 4.55, 1.6, DESK_CENTER_Z)
export const CHAIR_LOOK_WORLD_POS = new THREE.Vector3(DESK_CENTER_X - 1.8, 1.24, DESK_CENTER_Z)

function createArchedPageGeometry(width: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(0, 0)
  shape.quadraticCurveTo(width * 0.45, 0.022, width, 0.008)
  shape.lineTo(width, 0.028)
  shape.quadraticCurveTo(width * 0.45, 0.044, 0, 0.02)
  shape.closePath()
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 })
  geo.translate(0, 0, -depth / 2)
  return geo
}

export function buildCommandDesk(
  textures: StudioTextures,
  chairPos: THREE.Vector3,
): CommandDeskResult {
  const group = new THREE.Group()
  const deskOrigin = new THREE.Group()
  deskOrigin.position.set(DESK_CENTER_X, 0, DESK_CENTER_Z)
  deskOrigin.rotation.y = Math.PI / 2
  group.add(deskOrigin)

  const innerR = 2.95
  const outerR = 4.05 // centerline radius ~ 3.5
  const halfSweep = THREE.MathUtils.degToRad(75) // 150 degree arc
  const startAngle = Math.PI / 2 - halfSweep
  const endAngle = Math.PI / 2 + halfSweep

  // 1. Curved Brushed-Steel Horseshoe Desk
  const shape = new THREE.Shape()
  shape.absarc(0, 0, outerR, startAngle, endAngle, false)
  shape.absarc(0, 0, innerR, endAngle, startAngle, true)
  shape.closePath()

  const deskGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 4,
    curveSegments: 76,
  })
  deskGeo.rotateX(-Math.PI / 2)

  const steelMat = new THREE.MeshStandardMaterial({
    map: textures.aiBrushedSteel,
    normalMap: textures.metalNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: textures.metalRoughness,
    metalness: 0.88,
    roughness: 0.26,
    color: 0xc8d2dc,
  })

  const tabletop = new THREE.Mesh(deskGeo, steelMat)
  tabletop.position.set(0, DESK_HEIGHT - 0.068, 3.25)
  tabletop.castShadow = true
  tabletop.receiveShadow = true
  deskOrigin.add(tabletop)

  const legMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.86,
    roughness: 0.28,
  })
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.14,
  })
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    roughness: 0.88,
    metalness: 0.08,
  })

  // 6 Tubular Steel Legs with Locking Swivel Caster Wheels
  const legHeight = DESK_HEIGHT - 0.15
  for (const [deg, r] of [
    [-64, innerR + 0.2],
    [-64, outerR - 0.2],
    [-26, innerR + 0.22],
    [26, innerR + 0.22],
    [64, innerR + 0.2],
    [64, outerR - 0.2],
  ] as [number, number][]) {
    const rad = THREE.MathUtils.degToRad(deg)
    const lx = Math.sin(rad) * r
    const lz = 3.25 - Math.cos(rad) * r

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, legHeight, 14), legMat)
    leg.position.set(lx, 0.095 + legHeight / 2, lz)
    leg.castShadow = true
    deskOrigin.add(leg)

    const forkTop = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.016, 0.052), chromeMat)
    forkTop.position.set(lx, 0.088, lz)
    const forkSideL = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.056, 0.036), chromeMat)
    forkSideL.position.set(lx - 0.024, 0.058, lz)
    const forkSideR = forkSideL.clone()
    forkSideR.position.x = lx + 0.024
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.064, 10), chromeMat)
    axle.rotation.z = Math.PI / 2
    axle.position.set(lx, 0.042, lz)
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 18), rubberMat)
    wheel.rotation.z = Math.PI / 2
    wheel.position.set(lx, 0.042, lz)
    deskOrigin.add(forkTop, forkSideL, forkSideR, axle, wheel)
  }

  // Contoured Black-Leather & Chrome Hydraulic Lab Chair with 5-Star Caster Base
  const chair = new THREE.Group()
  chair.position.set(0, 0, 4.04)
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.52 })
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.44, 16), chromeMat)
  piston.position.y = 0.26
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.44), leatherMat)
  seat.position.y = 0.5
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.07), leatherMat)
  back.position.set(0, 0.78, 0.2)
  back.rotation.x = -0.14
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.28), chromeMat)
    spoke.position.set(Math.sin(a) * 0.14, 0.045, Math.cos(a) * 0.14)
    spoke.rotation.y = a
    const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 12), rubberMat)
    cw.rotation.z = Math.PI / 2
    cw.position.set(Math.sin(a) * 0.26, 0.024, Math.cos(a) * 0.26)
    chair.add(spoke, cw)
  }
  chair.add(piston, seat, back)
  deskOrigin.add(chair)

  // === MICRO-PROPS ON DESK SURFACE ===
  const topY = DESK_HEIGHT + 0.016

  // Left: 2 Open Hardcover Notebooks (curved matte pages, schematics, ribbon bookmark)
  const coverMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 })
  const paperMat = new THREE.MeshStandardMaterial({
    map: textures.notebookPages,
    roughness: 0.94,
    metalness: 0.0,
  })
  const pageArchGeo = createArchedPageGeometry(0.185, 0.26)
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 })

  const addNotebook = (x: number, y: number, z: number, rotY: number) => {
    const nb = new THREE.Group()
    nb.add(new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.018, 0.28), coverMat))
    const rightArch = new THREE.Mesh(pageArchGeo, paperMat)
    rightArch.position.set(0.004, 0.008, 0)
    const leftArch = new THREE.Mesh(pageArchGeo, paperMat)
    leftArch.rotation.y = Math.PI
    leftArch.position.set(-0.004, 0.008, 0)
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 0.18), ribbonMat)
    ribbon.position.set(0.02, 0.036, 0.08)
    ribbon.rotation.y = 0.2
    nb.add(rightArch, leftArch, ribbon)
    nb.position.set(x, y, z)
    nb.rotation.y = rotY
    deskOrigin.add(nb)
  }
  addNotebook(-1.62, topY + 0.01, 0.58, 0.56)
  addNotebook(-1.42, topY + 0.048, 0.38, 0.48)

  // Rugged Black Pelican Field Case (molded ribs, twin latches, plucked foam interior)
  const pelican = new THREE.Group()
  pelican.position.set(-2.22, topY + 0.036, 1.06)
  pelican.rotation.y = 0.72
  pelican.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.068, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.65 }),
    ),
  )
  const foamTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.01, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 }),
  )
  foamTop.position.y = 0.036
  pelican.add(foamTop)
  for (const rx of [-0.09, 0.0, 0.09]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.072, 0.224), rubberMat)
    rib.position.x = rx
    pelican.add(rib)
  }
  for (const lx of [-0.09, 0.09]) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.028, 0.015), chromeMat)
    latch.position.set(lx, 0.01, 0.114)
    pelican.add(latch)
  }
  deskOrigin.add(pelican)

  // Center: Textured Walnut Instrument Organizer Box (gentle internal glow, no clutter)
  const chestGroup = new THREE.Group()
  chestGroup.position.set(-0.46, topY + 0.085, 0.08)
  chestGroup.rotation.y = 0.22
  const walnutMat = new THREE.MeshStandardMaterial({ map: textures.walnutWood, roughness: 0.56 })
  const chestCollider = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.17, 0.22), walnutMat)
  chestCollider.castShadow = true

  const chestLid = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.22), legMat)
  chestLid.position.set(0, 0.16, -0.1)
  chestLid.rotation.x = -1.18
  for (const sx of [-0.145, 0.145]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.012), chromeMat)
    strut.position.set(sx, 0.12, -0.04)
    strut.rotation.x = 0.45
    chestGroup.add(strut)
  }
  const chestCoreRing = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.012, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x92400e, emissive: 0xd97706, emissiveIntensity: 0.32, roughness: 0.5 }),
  )
  chestCoreRing.position.y = 0.086
  const chestLight = new THREE.PointLight(0xf59e0b, 0.28, 0.9)
  chestLight.position.set(0, 0.13, 0.02)
  chestCollider.userData.interactiveId = 'desk-coffee'
  chestCollider.userData.animTarget = chestGroup
  chestGroup.add(chestCollider, chestLid, chestCoreRing, chestLight)
  deskOrigin.add(chestGroup)

  const deskCoffeeHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.36, 0.55),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  deskCoffeeHit.position.set(-0.22, topY + 0.14, 0.12)
  deskCoffeeHit.userData.interactiveId = 'desk-coffee'
  deskCoffeeHit.userData.animTarget = chestGroup
  deskOrigin.add(deskCoffeeHit)

  // Heavy Glass Tumbler with Dark Espresso (Matches Reference 89165446)
  const tumbler = new THREE.Group()
  tumbler.position.set(0.55, topY + 0.055, 0.16)
  tumbler.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.036, 0.11, 20, 1, true),
      new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.35, roughness: 0.08 }),
    ),
  )
  const espresso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.034, 0.065, 18),
    new THREE.MeshStandardMaterial({ color: 0x1c0f07, roughness: 0.12 }),
  )
  espresso.position.y = -0.018
  tumbler.add(espresso)
  deskOrigin.add(tumbler)

  // === 5 LARGE TRANSPARENT HOLOGRAPHIC GLASS MONITORS + TOP LED LIGHT RAIL ===
  const monitorAnglesDeg = [-37, -18.5, 0, 18.5, 37]
  const monitorY = 1.36
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a242b,
    transparent: true,
    opacity: 0.08,
    roughness: 0.06,
    metalness: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const frameEdgeMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.55,
  })
  const topLedBarMat = new THREE.MeshStandardMaterial({
    color: 0xe0f7ff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  })

  const glassGeo = new THREE.PlaneGeometry(MONITOR_WIDTH_3D, MONITOR_HEIGHT_3D)
  const glassEdgesGeo = new THREE.EdgesGeometry(glassGeo)
  const topRailGeo = new THREE.BoxGeometry(MONITOR_WIDTH_3D + 0.02, 0.022, 0.032)
  const topLedTubeGeo = new THREE.CylinderGeometry(0.006, 0.006, MONITOR_WIDTH_3D - 0.02, 10)
  topLedTubeGeo.rotateZ(Math.PI / 2)
  const monitorAnchors: THREE.Group[] = []
  const monitorColliders: THREE.Mesh[] = []

  // Parent monitors inside rotated deskOrigin so they face the Chair along +X -> looking -X!
  deskOrigin.updateMatrixWorld(true)
  const localChair = deskOrigin.worldToLocal(chairPos.clone())

  monitorAnglesDeg.forEach((deg, idx) => {
    const rad = THREE.MathUtils.degToRad(deg)
    const mx = Math.sin(rad) * MONITOR_ARC_RADIUS
    const mz = MONITOR_ARC_CENTER_Z - Math.cos(rad) * MONITOR_ARC_RADIUS

    const anchor = new THREE.Group()
    anchor.position.set(mx, monitorY, mz)
    deskOrigin.add(anchor)
    anchor.lookAt(
      deskOrigin.localToWorld(new THREE.Vector3(localChair.x, monitorY - 0.04, localChair.z)),
    )

    const glassPane = new THREE.Mesh(glassGeo, glassMat)
    glassPane.position.z = -0.004
    glassPane.userData.monitorIndex = idx

    const borderLines = new THREE.LineSegments(glassEdgesGeo, frameEdgeMat)
    borderLines.position.z = 0.002

    // Brushed Aluminum Edge Clamp + Illuminated LED Bar Mounted Above Monitor Glass
    const topRail = new THREE.Mesh(topRailGeo, legMat)
    topRail.position.set(0, MONITOR_HEIGHT_3D / 2 + 0.015, 0)
    const topLedTube = new THREE.Mesh(topLedTubeGeo, topLedBarMat)
    topLedTube.position.set(0, MONITOR_HEIGHT_3D / 2 + 0.003, 0.004)

    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.024), legMat)
    neck.position.set(0, -MONITOR_HEIGHT_3D / 2 - 0.055, -0.022)
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.016, 20), chromeMat)
    foot.position.set(0, -MONITOR_HEIGHT_3D / 2 - 0.115, -0.022)

    anchor.add(glassPane, borderLines, topRail, topLedTube, neck, foot)
    monitorAnchors.push(anchor)
    monitorColliders.push(glassPane)
  })
  group.updateMatrixWorld(true)

  // Enable real castShadow + receiveShadow on ALL desk & micro-prop meshes
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.material !== glassMat && obj.material !== topLedBarMat && obj !== deskCoffeeHit) {
        obj.castShadow = true
        obj.receiveShadow = true
      }
    }
  })

  return {
    group,
    monitorAnchors,
    monitorColliders,
    chestCollider: deskCoffeeHit,
    chestCoreRing,
    chestLight,
    transceiverLeds: [],
  }
}
