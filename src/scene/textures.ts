import * as THREE from 'three'

export interface StudioTextures {
  brushedSteelRoughness: THREE.CanvasTexture
  brushedSteelBump: THREE.CanvasTexture
  notebookPages: THREE.CanvasTexture
  oscilloscopeScreen: THREE.CanvasTexture
  multimeterLcd: THREE.CanvasTexture
  explodedCadScreen: THREE.CanvasTexture
  aiBrushedSteel: THREE.Texture
  aiServerRackFront: THREE.Texture
  aiWelderPanel: THREE.Texture
  aiRedToolboxFront: THREE.Texture
  aiTurntableArc: THREE.Texture
  aiDumeRobot: THREE.Texture
  aiConcreteWall: THREE.Texture
  aiDarkSlabFloor: THREE.Texture
  tonyPoster: THREE.Texture
  wallNormal: THREE.Texture
  wallRoughness: THREE.Texture
  floorNormal: THREE.Texture
  floorRoughness: THREE.Texture
  metalNormal: THREE.Texture
  metalRoughness: THREE.Texture
  woodCrateTex: THREE.CanvasTexture
  yellowBinTex: THREE.CanvasTexture
  oliveCaseTex: THREE.CanvasTexture
  walnutWood: THREE.CanvasTexture
  contactAo: THREE.CanvasTexture
}

function loadPropTexture(
  loader: THREE.TextureLoader,
  path: string,
  repeatX = 1,
  repeatY = 1,
  isSrgb = true,
): THREE.Texture {
  const tex = loader.load(path)
  tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeatX, repeatY)
  }
  return tex
}

function configureRepeat(
  canvas: HTMLCanvasElement,
  rx: number,
  ry: number,
  isSrgb: boolean,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  if (isSrgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(rx, ry)
  return tex
}

function createBrushedSteelMaps() {
  const rCanvas = document.createElement('canvas')
  rCanvas.width = 256
  rCanvas.height = 256
  const rCtx = rCanvas.getContext('2d')!

  const bCanvas = document.createElement('canvas')
  bCanvas.width = 256
  bCanvas.height = 256
  const bCtx = bCanvas.getContext('2d')!

  rCtx.fillStyle = '#3d3d3d'
  rCtx.fillRect(0, 0, 256, 256)
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, 256, 256)

  for (let y = 0; y < 256; y++) {
    const rv = 46 + Math.floor(Math.random() * 32)
    rCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`
    rCtx.fillRect(0, y, 256, 1)
    const bv = 116 + Math.floor(Math.random() * 24)
    bCtx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`
    bCtx.fillRect(0, y, 256, 1)
  }

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    const len = 28 + Math.random() * 110
    rCtx.fillStyle = 'rgba(24, 24, 24, 0.25)'
    rCtx.fillRect(x, y, len, 1)
    bCtx.fillStyle = 'rgba(175, 175, 175, 0.25)'
    bCtx.fillRect(x, y, len, 1)
  }

  return {
    roughness: configureRepeat(rCanvas, 3, 3, false),
    bump: configureRepeat(bCanvas, 3, 3, false),
  }
}

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  isSrgb = true,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (ctx) draw(ctx)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  return tex
}

export function createStudioTextures(maxAnisotropy = 4): StudioTextures {
  const sharedLoader = new THREE.TextureLoader()
  const steel = createBrushedSteelMaps()

  const notebookPages = makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#bcc4ce'
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)'
    ctx.lineWidth = 1
    for (let y = 20; y < 240; y += 14) {
      ctx.beginPath()
      ctx.moveTo(16, y)
      ctx.lineTo(240, y)
      ctx.stroke()
    }
    ctx.strokeStyle = '#0369a1'
    ctx.lineWidth = 2
    ctx.strokeRect(36, 44, 88, 68)
    ctx.beginPath()
    ctx.arc(178, 134, 34, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(124, 78)
    ctx.lineTo(178, 78)
    ctx.lineTo(178, 100)
    ctx.stroke()
  })

  const oscilloscopeScreen = makeCanvasTex(256, 160, (ctx) => {
    ctx.fillStyle = '#02150c'
    ctx.fillRect(0, 0, 256, 160)
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)'
    ctx.lineWidth = 1
    for (let x = 0; x <= 256; x += 32) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 160)
      ctx.stroke()
    }
    for (let y = 0; y <= 160; y += 32) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(256, y)
      ctx.stroke()
    }
    ctx.strokeStyle = '#34d399'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    for (let x = 0; x < 256; x++) {
      const y = 52 + Math.sin(x * 0.08) * 26 * Math.cos(x * 0.018)
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
    ctx.strokeStyle = '#22d3ee'
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let x = 0; x < 256; x++) {
      const y = 114 + ((x % 32) < 16 ? -16 : 16)
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  })

  const multimeterLcd = makeCanvasTex(128, 64, (ctx) => {
    ctx.fillStyle = '#94a38b'
    ctx.fillRect(0, 0, 128, 64)
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 28px "JetBrains Mono", monospace'
    ctx.fillText('12.48V', 12, 42)
  })

  const explodedCadScreen = makeCanvasTex(512, 320, (ctx) => {
    ctx.fillStyle = '#04121b'
    ctx.fillRect(0, 0, 512, 320)
    ctx.strokeStyle = '#06b6d4'
    ctx.lineWidth = 3
    ctx.strokeRect(8, 8, 496, 304)
    ctx.fillStyle = '#22d3ee'
    ctx.font = 'bold 18px "JetBrains Mono", monospace'
    ctx.fillText('MARK VII // GAUNTLET & BOOT EXPLODED CAD', 24, 38)
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)'
    ctx.lineWidth = 1.5
    for (const [cx, cy, r] of [[150, 175, 58], [260, 175, 44], [380, 175, 64]]) {
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.stroke()
      ctx.strokeRect(cx - r * 0.5, cy - r * 0.5, r, r)
    }
    ctx.beginPath()
    ctx.moveTo(92, 175)
    ctx.lineTo(444, 175)
    ctx.stroke()
  })

  // Shared single TextureLoader for all active AI & 1K PBR JPG/PNG assets
  const aiBrushedSteel = loadPropTexture(sharedLoader, '/textures/props/brushed_steel_hq.jpg', 2, 2)
  const aiServerRackFront = loadPropTexture(sharedLoader, '/textures/props/server_rack_front.jpg')
  const aiWelderPanel = loadPropTexture(sharedLoader, '/textures/props/tig_welder_panel.jpg')
  const aiRedToolboxFront = loadPropTexture(sharedLoader, '/textures/props/red_toolbox_front.jpg')
  const aiTurntableArc = loadPropTexture(sharedLoader, '/textures/props/ai_turntable_arc.jpg')
  const aiDumeRobot = loadPropTexture(sharedLoader, '/textures/props/dume_robot_tex.jpg', 1, 1)
  const aiConcreteWall = loadPropTexture(sharedLoader, '/textures/props/concrete_malibu_wall.jpg', 7, 4, true)
  const aiDarkSlabFloor = loadPropTexture(sharedLoader, '/textures/props/dark_slab_floor.jpg', 12, 7, true)
  const tonyPoster = loadPropTexture(sharedLoader, '/textures/props/tony_poster.png')

  // Real 1K Architectural Concrete Wall, Epoxy Tile & Brushed Steel PBR Maps (shared across workshop & Mark-II!)
  const wallNormal = loadPropTexture(sharedLoader, '/textures/concrete_wall/nor_gl.jpg', 7, 4, false)
  const wallRoughness = loadPropTexture(sharedLoader, '/textures/concrete_wall/rough.jpg', 7, 4, false)
  const floorNormal = loadPropTexture(sharedLoader, '/textures/epoxy_floor/nor_gl.jpg', 13, 7, false)
  const floorRoughness = loadPropTexture(sharedLoader, '/textures/epoxy_floor/rough.jpg', 13, 7, false)
  const metalNormal = loadPropTexture(sharedLoader, '/textures/steel/Metal009_1K-JPG_NormalGL.jpg', 3, 3, false)
  const metalRoughness = loadPropTexture(sharedLoader, '/textures/steel/Metal009_1K-JPG_Roughness.jpg', 3, 3, false)

  // Stenciled Military-Industrial Pine Shipping Crate (256x256 crisp mipmapped decal)
  const woodCrateTex = makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#8b6a42'
    ctx.fillRect(0, 0, 256, 256)
    for (let p = 0; p < 5; p++) {
      const y = p * 51
      ctx.fillStyle = p % 2 === 0 ? '#8c6940' : '#7f5e37'
      ctx.fillRect(0, y, 256, 50)
      for (let g = 0; g < 35; g++) {
        ctx.fillStyle = 'rgba(42, 28, 14, 0.14)'
        ctx.fillRect(Math.random() * 220, y + Math.random() * 48, 22 + Math.random() * 72, 1)
      }
      ctx.fillStyle = '#332210'
      ctx.fillRect(0, y + 49, 256, 2)
    }
    ctx.strokeStyle = '#5e4324'
    ctx.lineWidth = 12
    ctx.strokeRect(6, 6, 244, 244)
    ctx.beginPath()
    ctx.moveTo(11, 245)
    ctx.lineTo(245, 11)
    ctx.stroke()
    ctx.fillStyle = '#27272a'
    for (const [nx, ny] of [[12, 12], [244, 12], [12, 244], [244, 244], [12, 128], [244, 128]]) {
      ctx.beginPath()
      ctx.arc(nx, ny, 2.5, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = 'rgba(18, 16, 14, 0.78)'
    ctx.font = 'bold 14px "JetBrains Mono", monospace'
    ctx.fillText('HARIX // 74-B', 64, 116)
    ctx.font = 'bold 9px "JetBrains Mono", monospace'
    ctx.fillText('TITANIUM ALLOY // 142 KG', 64, 133)
    ctx.fillText('FRAGILE // MALIBU LAB 02', 64, 148)
  })

  // Ribbed Mustard-Yellow Polypropylene Industrial Tote Crate (256x256)
  const yellowBinTex = makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#ca8a04'
    ctx.fillRect(0, 0, 256, 256)
    for (let x = 12; x < 244; x += 24) {
      ctx.fillStyle = '#a16207'
      ctx.fillRect(x, 18, 8, 220)
      ctx.fillStyle = '#eab308'
      ctx.fillRect(x + 8, 18, 5, 220)
    }
    ctx.fillStyle = '#18181b'
    ctx.fillRect(0, 0, 256, 22)
    ctx.fillStyle = '#27272a'
    ctx.fillRect(105, 12, 46, 24)
    ctx.fillStyle = '#e5e7eb'
    ctx.fillRect(29, 65, 64, 36)
    ctx.fillStyle = '#111827'
    ctx.font = 'bold 8px "JetBrains Mono", monospace'
    ctx.fillText('HX-BIN-09', 34, 78)
    for (let bx = 34; bx < 87; bx += 3) {
      ctx.fillRect(bx, 83, (bx % 2) + 1, 12)
    }
  })

  // Dark Olive Tactical Pelican Case Texture (256x256)
  const oliveCaseTex = makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#2b3426'
    ctx.fillRect(0, 0, 256, 256)
    for (let x = 16; x < 240; x += 28) {
      ctx.fillStyle = '#20281c'
      ctx.fillRect(x, 12, 9, 232)
      ctx.fillStyle = '#384432'
      ctx.fillRect(x + 9, 12, 6, 232)
    }
    ctx.fillStyle = '#141912'
    ctx.fillRect(0, 105, 256, 11)
    ctx.fillStyle = '#71717a'
    ctx.fillRect(52, 99, 21, 22)
    ctx.fillRect(183, 99, 21, 22)
  })

  // Dark Walnut Grain Texture (256x256)
  const walnutWood = makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#3e2414'
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(26, 12, 4, 0.35)' : 'rgba(92, 54, 28, 0.25)'
      ctx.fillRect(0, Math.random() * 256, 256, 2 + Math.random() * 4)
    }
  })

  // Tiny 128x128 Soft Grounding Contact AO Shadow Decal (shared across all cars & hero props!)
  const contactAo = makeCanvasTex(
    128,
    128,
    (ctx) => {
      const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62)
      grad.addColorStop(0, 'rgba(2, 4, 6, 0.88)')
      grad.addColorStop(0.45, 'rgba(2, 4, 6, 0.56)')
      grad.addColorStop(0.76, 'rgba(2, 4, 6, 0.2)')
      grad.addColorStop(1, 'rgba(2, 4, 6, 0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 128, 128)
    },
    false,
  )
  contactAo.generateMipmaps = false

  // Oblique sharpness on hero PBR surfaces without extra VRAM
  const aniso = Math.max(1, Math.min(4, maxAnisotropy))
  for (const tex of [
    aiDarkSlabFloor,
    aiConcreteWall,
    aiTurntableArc,
    aiBrushedSteel,
    wallNormal,
    wallRoughness,
    floorNormal,
    floorRoughness,
    metalNormal,
    metalRoughness,
  ]) {
    tex.anisotropy = aniso
  }

  return {
    brushedSteelRoughness: steel.roughness,
    brushedSteelBump: steel.bump,
    notebookPages,
    oscilloscopeScreen,
    multimeterLcd,
    explodedCadScreen,
    aiBrushedSteel,
    aiServerRackFront,
    aiWelderPanel,
    aiRedToolboxFront,
    aiTurntableArc,
    aiDumeRobot,
    aiConcreteWall,
    aiDarkSlabFloor,
    tonyPoster,
    wallNormal,
    wallRoughness,
    floorNormal,
    floorRoughness,
    metalNormal,
    metalRoughness,
    woodCrateTex,
    yellowBinTex,
    oliveCaseTex,
    walnutWood,
    contactAo,
  }
}

export function disposeStudioTextures(textures: StudioTextures): void {
  Object.values(textures).forEach((tex) => tex.dispose())
}
