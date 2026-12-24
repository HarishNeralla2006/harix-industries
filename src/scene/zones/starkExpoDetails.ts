import * as THREE from 'three'
import type { StudioTextures } from '../textures'

export interface StarkExpoDetailsResult {
  group: THREE.Group
  holoTableCollider: THREE.Mesh
  jukeboxCollider: THREE.Mesh
  extraColliders: THREE.Object3D[]
  holoCoreGroup: THREE.Group
  holoLight: THREE.PointLight
  dispose: () => void
}

function createGlassEquationTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 640
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, 1024, 640)

  ctx.fillStyle = 'rgba(10, 28, 36, 0.28)'
  ctx.fillRect(0, 0, 1024, 640)

  ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)'
  ctx.lineWidth = 2
  ctx.strokeRect(18, 18, 988, 604)

  ctx.fillStyle = 'rgba(224, 242, 254, 0.92)'
  ctx.font = '600 26px "JetBrains Mono", monospace'
  ctx.fillText('HARIX // PARTIAL DIFFERENTIAL + REACTOR CONTAINMENT', 44, 72)

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(760, 320, 140, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(760, 320, 92, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(760, 320, 165, 58, -0.45, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(760, 320, 165, 58, 0.45, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = 'rgba(186, 230, 253, 0.85)'
  ctx.font = '500 22px "JetBrains Mono", monospace'
  const lines = [
    '∇²Φ - μ₀ ∂J/∂t = λ (Pd -> New Element Synthesizing)',
    'det(A - λI) = 0   |   dim(ker L) + rank(L) = 16',
    'ReactorGrid Sandbox -> seccomp_filter(BPF_JMP)',
    'P(X = k) = e^(-λ) λ^k / k!   [SYNTHESIS TARGET]',
    'M.A.K.E.R. B-Rep Kernel Tolerance: 1.0e-7 mm',
  ]
  lines.forEach((line, i) => {
    ctx.fillText(line, 48, 160 + i * 74)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createHoloLightTableTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 640
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createRadialGradient(512, 320, 30, 512, 320, 560)
  grad.addColorStop(0, '#ecfeff')
  grad.addColorStop(0.28, '#a5f3fc')
  grad.addColorStop(0.7, '#38bdf8')
  grad.addColorStop(1, '#082f49')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1024, 640)

  ctx.strokeStyle = 'rgba(255,255,255,0.45)'
  ctx.lineWidth = 2
  for (let r = 80; r <= 300; r += 55) {
    ctx.beginPath()
    ctx.arc(512, 320, r, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(12, 74, 110, 0.4)'
  ctx.lineWidth = 1.5
  for (let x = 64; x < 1024; x += 64) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 640)
    ctx.stroke()
  }
  for (let y = 64; y < 640; y += 64) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(1024, y)
    ctx.stroke()
  }

  ctx.fillStyle = 'rgba(12, 74, 110, 0.85)'
  ctx.font = '700 22px "JetBrains Mono", monospace'
  ctx.fillText('PRISM ELEMENT SYNTHESIZER // CLICK TO PLAY HOLOGRAM GAME', 72, 54)
  ctx.strokeStyle = 'rgba(12, 74, 110, 0.65)'
  ctx.strokeRect(720, 42, 240, 140)
  ctx.strokeRect(720, 200, 240, 380)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createPurolPepSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, 512, 512)

  ctx.fillStyle = '#0f172a'
  ctx.beginPath()
  ctx.arc(256, 256, 244, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#e2e8f0'
  ctx.lineWidth = 14
  ctx.beginPath()
  ctx.arc(256, 256, 224, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = '#991b1b'
  ctx.beginPath()
  ctx.arc(256, 256, 178, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#fefce8'
  ctx.textAlign = 'center'
  ctx.font = 'italic 700 72px Georgia, serif'
  ctx.fillText('Purol', 256, 232)
  ctx.font = 'italic 700 78px Georgia, serif'
  ctx.fillText('PEP', 256, 312)
  ctx.font = '700 22px sans-serif'
  ctx.fillStyle = '#cbd5e1'
  ctx.fillText('HARIX GASOLINE · MALIBU', 256, 386)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createWurlitzerFrontTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 768
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#2d160b'
  ctx.fillRect(0, 0, 512, 768)

  // Glowing inner amber-gold sunburst dome
  const dome = ctx.createRadialGradient(256, 260, 20, 256, 260, 210)
  dome.addColorStop(0, '#fef08a')
  dome.addColorStop(0.55, '#f59e0b')
  dome.addColorStop(1, '#78350f')
  ctx.fillStyle = dome
  ctx.beginPath()
  ctx.arc(256, 260, 175, Math.PI, 0)
  ctx.lineTo(431, 460)
  ctx.lineTo(81, 460)
  ctx.closePath()
  ctx.fill()

  // Vinyl selector carousel display & track strips
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(118, 220, 276, 108)
  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 4
  ctx.strokeRect(118, 220, 276, 108)
  ctx.fillStyle = '#fde68a'
  ctx.font = '700 18px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.fillText('WURLITZER · MALIBU HI-FI', 256, 252)
  ctx.fillStyle = '#f8fafc'
  ctx.font = '600 13px monospace'
  ctx.fillText('01 AC/DC  ·  02 CLASH  ·  03 SUICIDAL', 256, 282)
  ctx.fillText('NOW SPINNING · STEREO PHONOGRAPH', 256, 306)

  // Art-Deco speaker tapestry window (warm amber backlit fabric)
  const spk = ctx.createLinearGradient(0, 380, 0, 700)
  spk.addColorStop(0, '#f59e0b')
  spk.addColorStop(0.5, '#b45309')
  spk.addColorStop(1, '#451a03')
  ctx.fillStyle = spk
  ctx.fillRect(108, 375, 296, 310)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createSnapOnBadgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 64
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#111827'
  ctx.fillRect(0, 0, 256, 64)
  ctx.strokeStyle = '#9ca3af'
  ctx.lineWidth = 4
  ctx.strokeRect(3, 3, 250, 58)
  ctx.fillStyle = '#f8fafc'
  ctx.font = 'italic 700 34px Georgia, serif'
  ctx.fillText('Snap-on', 28, 43)
  ctx.fillStyle = '#ef4444'
  ctx.fillRect(195, 22, 36, 18)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Adds iconic Iron Man 1 & 2 Malibu workshop details inspired by the attached screenshots:
 * 1) Glowing Cyan Holographic Drafting Light-Table & 3D Floating Element Hologram (launches Hologram Game!)
 * 2) Vintage Illuminated Wurlitzer Jukebox near back frosted doors
 * 3) Twin Snap-On Matte-Black & Chrome Rolling Tool Drawer Cabinets
 * 4) Circular Retro "Purol Pep" Enamel Sign & Wall Fire Extinguisher near stairwell doors
 * 5) Illuminated 1974 Expo Diorama Table, Etched Glass Equation Board, and Chlorophyll Cup
 */
export function buildStarkExpoDetails(textures: StudioTextures): StarkExpoDetailsResult {
  const group = new THREE.Group()
  const disposableTex: THREE.Texture[] = []

  const steelMat = new THREE.MeshStandardMaterial({
    map: textures.aiBrushedSteel,
    normalMap: textures.metalNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: textures.metalRoughness,
    metalness: 0.85,
    roughness: 0.28,
    color: 0xcbd5e1,
  })
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    metalness: 0.82,
    roughness: 0.34,
  })
  const glossBlackSteelMat = new THREE.MeshStandardMaterial({
    color: 0x101419,
    metalness: 0.72,
    roughness: 0.24,
  })
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.96,
    roughness: 0.12,
  })
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.1,
    depthWrite: false,
  })

  // =========================================================================
  // 1. GLOWING CYAN HOLOGRAPHIC DRAFTING LIGHT-TABLE (Screenshot 1 & 2)
  // =========================================================================
  const holoTable = new THREE.Group()
  holoTable.position.set(13.8, 0, 5.85)
  holoTable.rotation.y = -0.22

  const htFrame = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.09, 1.3), darkMetalMat)
  htFrame.position.y = 0.78
  holoTable.add(htFrame)

  for (const [lx, lz] of [
    [-0.86, -0.56],
    [0.86, -0.56],
    [-0.86, 0.56],
    [0.86, 0.56],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.06), steelMat)
    leg.position.set(lx, 0.39, lz)
    holoTable.add(leg)
  }

  const holoBezel = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.045, 1.12), chromeMat)
  holoBezel.position.set(0, 0.84, 0)
  holoTable.add(holoBezel)

  const holoTex = createHoloLightTableTexture()
  disposableTex.push(holoTex)
  const holoSurfaceMat = new THREE.MeshStandardMaterial({
    map: holoTex,
    emissive: 0x38bdf8,
    emissiveMap: holoTex,
    emissiveIntensity: 0.92,
    roughness: 0.14,
    metalness: 0.1,
  })
  const holoGlassTop = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 1.04), holoSurfaceMat)
  holoGlassTop.rotation.x = -Math.PI / 2
  holoGlassTop.position.set(0, 0.864, 0)
  holoTable.add(holoGlassTop)

  // Floating 3D Holographic Armor & Element Core spinning above the table
  const holoCoreGroup = new THREE.Group()
  holoCoreGroup.position.set(0, 1.32, 0)

  const holoWireMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    wireframe: true,
    transparent: true,
    opacity: 0.78,
  })
  const holoRingMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.72,
  })
  const elementNucleus = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), holoWireMat)
  const holoTorsoWire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.36, 10, 2, true), holoWireMat)
  holoTorsoWire.position.y = 0.04
  const orbitRingA = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.006, 8, 40), holoRingMat)
  orbitRingA.rotation.x = Math.PI / 2
  const orbitRingB = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.005, 8, 36), holoRingMat)
  orbitRingB.rotation.set(0.8, 0.4, 0)
  holoCoreGroup.add(elementNucleus, holoTorsoWire, orbitRingA, orbitRingB)
  holoTable.add(holoCoreGroup)

  const holoLight = new THREE.PointLight(0x38bdf8, 2.2, 5.5, 1.8)
  holoLight.position.set(0, 1.15, 0)
  holoTable.add(holoLight)

  const holoTableCollider = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 1.4, 1.35),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  holoTableCollider.position.y = 1.0
  holoTableCollider.userData.actionId = 'hologram-game'
  holoTable.add(holoTableCollider)
  group.add(holoTable)

  // =========================================================================
  // 2. VINTAGE GLOWING WURLITZER JUKEBOX (Positioned clear of stairs between Propeller & Glass -> 22.02, 0, 11.40)
  // =========================================================================
  const jukebox = new THREE.Group()
  jukebox.position.set(22.02, 0, 11.4)
  jukebox.rotation.y = Math.PI

  const wurlitzerTex = createWurlitzerFrontTexture()
  disposableTex.push(wurlitzerTex)

  const walnutCabinetMat = new THREE.MeshStandardMaterial({
    map: textures.walnutWood,
    color: 0x6b3a1e,
    roughness: 0.34,
    metalness: 0.14,
  })
  const wurlitzerFaceMat = new THREE.MeshStandardMaterial({
    map: wurlitzerTex,
    emissive: 0xf59e0b,
    emissiveMap: wurlitzerTex,
    emissiveIntensity: 0.65,
    roughness: 0.28,
  })
  const amberTubeMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  })
  const greenPilasterMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: 0x10b981,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  })
  const rubyCrestMat = new THREE.MeshStandardMaterial({
    color: 0xfca5a5,
    emissive: 0xdc2626,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  })

  const jukeBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.04, 0.56), walnutCabinetMat)
  jukeBase.position.y = 0.52
  const jukePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.1, 0.62), darkMetalMat)
  jukePlinth.position.y = 0.05
  const jukeArch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.56, 28, 1, false, 0, Math.PI),
    walnutCabinetMat,
  )
  jukeArch.rotation.z = Math.PI / 2
  jukeArch.rotation.y = Math.PI / 2
  jukeArch.position.y = 1.04

  const jukeFrontPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.32), wurlitzerFaceMat)
  jukeFrontPanel.position.set(0, 0.82, 0.284)

  // Glowing Outer Bubble Arch + Dual Chrome Trim Arch
  const archNeon = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.044, 12, 32, Math.PI), amberTubeMat)
  archNeon.position.set(0, 1.04, 0.292)
  const archChromeRim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.016, 10, 28, Math.PI), chromeMat)
  archChromeRim.position.set(0, 1.04, 0.296)

  for (const sx of [-0.44, 0.44]) {
    const pilaster = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.72, 12), greenPilasterMat)
    pilaster.position.set(sx, 0.68, 0.292)
    const chromeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.76, 0.03), chromeMat)
    chromeTrim.position.set(sx * 0.84, 0.68, 0.296)
    jukebox.add(pilaster, chromeTrim)
  }

  // Horizontal Art-Deco Chrome Speaker Slats Across Lower Grille
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.018, 0.03), chromeMat)
    slat.position.set(0, 0.24 + i * 0.095, 0.296)
    jukebox.add(slat)
  }

  const jukeCrown = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), rubyCrestMat)
  jukeCrown.position.set(0, 1.48, 0.3)
  const jukeboxCollider = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 1.6, 0.7),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  jukeboxCollider.position.y = 0.8
  jukeboxCollider.userData.actionId = 'jukebox-hifi'
  jukeboxCollider.userData.animTarget = jukebox
  jukebox.add(jukeBase, jukePlinth, jukeArch, jukeFrontPanel, archNeon, archChromeRim, jukeCrown, jukeboxCollider)
  group.add(jukebox)

  // =========================================================================
  // 3. TWIN SNAP-ON MATTE BLACK & CHROME ROLLING TOOL CABINETS (Screenshot 4)
  // =========================================================================
  const cabinetsGroup = new THREE.Group()
  cabinetsGroup.position.set(0.35, 0, 7.65)
  cabinetsGroup.rotation.y = 0.15

  const snapBadgeTex = createSnapOnBadgeTexture()
  disposableTex.push(snapBadgeTex)
  const snapBadgeMat = new THREE.MeshBasicMaterial({ map: snapBadgeTex })

  const cabSpecs: [number, number, number][] = [
    [-0.78, 1.48, 0.72],
    [0.64, 1.18, 0.72],
  ]
  for (const [cx, cw, cd] of cabSpecs) {
    const cab = new THREE.Group()
    cab.position.x = cx
    const body = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.96, cd), glossBlackSteelMat)
    body.position.y = 0.56
    const steelTop = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.02, 0.045, cd + 0.02), steelMat)
    steelTop.position.y = 1.06

    // 4 Caster Wheels
    for (const wx of [-cw * 0.42, cw * 0.42]) {
      for (const wz of [-cd * 0.38, cd * 0.38]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), darkMetalMat)
        wheel.rotation.z = Math.PI / 2
        wheel.position.set(wx, 0.055, wz)
        cab.add(wheel)
      }
    }

    // Stacked Horizontal Chrome Pull Handles (matching iconic wide Snap-On look)
    const rowY = [0.22, 0.36, 0.5, 0.64, 0.78, 0.92]
    rowY.forEach((ry) => {
      for (const sideX of [-cw * 0.24, cw * 0.24]) {
        const pull = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.42, 0.018, 0.026), chromeMat)
        pull.position.set(sideX, ry, cd / 2 + 0.014)
        cab.add(pull)
      }
    })

    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.06), snapBadgeMat)
    badge.position.set(cw * 0.3, 0.98, cd / 2 + 0.008)
    const pushBar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, cd * 0.75, 10), chromeMat)
    pushBar.rotation.x = Math.PI / 2
    pushBar.position.set(-cw / 2 - 0.05, 0.94, 0)
    cab.add(body, steelTop, badge, pushBar)
    cabinetsGroup.add(cab)
  }
  group.add(cabinetsGroup)

  // =========================================================================
  // 4. RETRO CIRCULAR "PUROL PEP" SIGN & RED WALL FIRE EXTINGUISHER (Clear Wall x=6.85)
  // =========================================================================
  const signTex = createPurolPepSignTexture()
  disposableTex.push(signTex)
  const wallPropGroup = new THREE.Group()
  wallPropGroup.position.set(6.85, 0, 11.78)
  wallPropGroup.rotation.y = Math.PI

  const purolDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.29, 0.02, 28),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.38, metalness: 0.3 }),
  )
  purolDisc.rotation.x = Math.PI / 2
  purolDisc.position.set(0, 2.42, 0.02)

  const extTank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.48, 16),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.28, metalness: 0.35 }),
  )
  extTank.position.set(0, 1.38, 0.1)
  const extValve = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.09, 10), chromeMat)
  extValve.position.set(0, 1.66, 0.1)
  const extHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.18, 10), darkMetalMat)
  extHorn.rotation.z = -0.38
  extHorn.position.set(0.07, 1.56, 0.12)
  wallPropGroup.add(purolDisc, extTank, extValve, extHorn)
  group.add(wallPropGroup)

  // =========================================================================
  // 5. ETCHED GLASS EQUATION BOARD ON ROLLING STAND
  // =========================================================================
  const boardGroup = new THREE.Group()
  boardGroup.position.set(11.6, 0, 3.55)
  boardGroup.rotation.y = 0.92
  for (const sx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.85, 12), steelMat)
    leg.position.set(sx, 0.96, 0)
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.56), darkMetalMat)
    foot.position.set(sx, 0.04, 0)
    boardGroup.add(leg, foot)
  }

  const eqTex = createGlassEquationTexture()
  disposableTex.push(eqTex)
  const glassBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.88),
    new THREE.MeshBasicMaterial({
      map: eqTex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  )
  glassBoard.position.set(0, 1.38, 0)
  boardGroup.add(glassBoard)
  group.add(boardGroup)

  // Chlorophyll smoothie cup on Command Desk inner edge
  const smoothieGroup = new THREE.Group()
  const sRad = THREE.MathUtils.degToRad(-15)
  const lx = Math.sin(sRad) * 3.42
  const lz = 3.25 - Math.cos(sRad) * 3.42
  smoothieGroup.position.set(16.0 + lz, 0.816, 0.2 - lx)
  const cupGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.13, 18), glassMat)
  cupGlass.position.y = 0.065
  const chlorophyllLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.029, 0.095, 16),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.25 }),
  )
  chlorophyllLiquid.position.y = 0.052
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.17, 8), steelMat)
  straw.position.set(0.01, 0.095, 0)
  straw.rotation.z = -0.18
  smoothieGroup.add(cupGlass, chlorophyllLiquid, straw)
  group.add(smoothieGroup)

  // Lightweight Hit Colliders for Every Stark Expo Workshop Prop
  const invisibleMat = new THREE.MeshBasicMaterial({ visible: false })
  const cabinetsCollider = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.25, 0.95), invisibleMat)
  cabinetsCollider.position.set(0, 0.62, 0)
  cabinetsCollider.userData.interactiveId = 'crates-tools'
  cabinetsCollider.userData.animTarget = cabinetsGroup
  cabinetsGroup.add(cabinetsCollider)

  const wallPropCollider = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.85, 0.55), invisibleMat)
  wallPropCollider.position.set(0, 1.7, 0.1)
  wallPropCollider.userData.interactiveId = 'extinguisher'
  wallPropCollider.userData.animTarget = wallPropGroup
  wallPropGroup.add(wallPropCollider)

  const boardCollider = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.4, 0.6), invisibleMat)
  boardCollider.position.set(0, 1.35, 0)
  boardCollider.userData.interactiveId = 'equations-board'
  boardCollider.userData.animTarget = boardGroup
  boardGroup.add(boardCollider)

  const smoothieCollider = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), invisibleMat)
  smoothieCollider.position.y = 0.14
  smoothieCollider.userData.interactiveId = 'desk-coffee'
  smoothieCollider.userData.animTarget = smoothieGroup
  smoothieGroup.add(smoothieCollider)

  const extraColliders: THREE.Object3D[] = [
    cabinetsCollider,
    wallPropCollider,
    boardCollider,
    smoothieCollider,
  ]

  // Enable real shadow casting & receiving on all solid props
  group.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh &&
      obj !== holoTableCollider &&
      obj !== jukeboxCollider &&
      !extraColliders.includes(obj) &&
      obj !== glassBoard &&
      obj !== cupGlass &&
      obj !== holoGlassTop &&
      obj.material !== holoWireMat &&
      obj.material !== holoRingMat
    ) {
      obj.castShadow = true
      obj.receiveShadow = true
    }
  })

  return {
    group,
    holoTableCollider,
    jukeboxCollider,
    extraColliders,
    holoCoreGroup,
    holoLight,
    dispose: () => {
      disposableTex.forEach((t) => t.dispose())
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
