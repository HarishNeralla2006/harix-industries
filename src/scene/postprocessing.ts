import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import type { GlbLightMatRefs } from './blenderWorkshopLoader'

export type LightingMode = 'night' | 'day'

export interface PostProcessingRig {
  composer: EffectComposer | null
  bloomPass: UnrealBloomPass | null
  render: (tSec?: number) => void
  setSize: (w: number, h: number) => void
  setLightingMode: (mode: LightingMode, lightMats: GlbLightMatRefs) => void
  requestShadowUpdate: () => void
  toggleLamp: (lamp: 'bench' | 'living' | 'desk' | 'jukebox' | 'stair') => boolean
  getLightStats: () => {
    totalLights: number
    shadowCasters: number
    estShadowVramMB: number
    estComposerVramMB: number
    isSoftwareGpu: boolean
  }
  dispose: () => void
}

/**
 * Phase 4 Existing-Lights-Only Cinema Lighting Pipeline:
 * - Zero floating duplicate light fixtures, fake tubes, ceiling-seam smears, or straight runway dots!
 * - Restyles ONLY existing Blender GLB materials (`Plane.017`, `Circle.009`, `Circle.023`, `Furnoture.001`, `Frosted windows`)
 * - 7 upward tungsten wall washes positioned flush along the ACTUAL decoded outer curved wall of `Plane.021`
 * - Natural half-res UnrealBloomPass optical glow + `uDarkGrade = 0.5` emerald-teal 35mm DI grade
 * - Static shadowMap.autoUpdate = false (zero per-frame shadow re-renders!)
 */
export function setupPostProcessingAndLights(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  isMobile = false,
): PostProcessingRig {
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.62
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = isMobile ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.localClippingEnabled = true

  // Detect software WebGL (SwiftShader/llvmpipe) to save HalfFloat RT VRAM on CPU renderers
  let isSoftwareGpu = false
  try {
    const gl = renderer.getContext()
    const dbg = gl.getExtension('WEBGL_debug_renderer_info')
    if (dbg) {
      const rStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      isSoftwareGpu = /swiftshader|llvmpipe|software/i.test(rStr)
    }
  } catch {
    isSoftwareGpu = false
  }

  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()
  const roomEnv = new RoomEnvironment()
  let activeEnvTarget: THREE.WebGLRenderTarget = pmrem.fromScene(roomEnv, 0.04)
  scene.environment = activeEnvTarget.texture
  scene.environmentIntensity = isMobile ? 0.2 : 0.18
  roomEnv.dispose()

  let disposed = false
  new RGBELoader().load(
    '/hdr/aerodynamics_workshop_1k.hdr',
    (hdrTex) => {
      if (disposed) {
        hdrTex.dispose()
        pmrem.dispose()
        return
      }
      const nextTarget = pmrem.fromEquirectangular(hdrTex)
      activeEnvTarget.dispose()
      activeEnvTarget = nextTarget
      scene.environment = activeEnvTarget.texture
      hdrTex.dispose()
      pmrem.dispose()
    },
    undefined,
    () => {
      pmrem.dispose()
    },
  )

  const hemi = new THREE.HemisphereLight(0xd6d3cd, 0x100e0c, 0.24)
  scene.add(hemi)

  // Shadow Caster #1 (NIGHT): Primary Overhead Skylight
  const skylightMain = new THREE.DirectionalLight(0xe2e8f0, 0.36)
  skylightMain.position.set(14, 6.2, 0.4)
  skylightMain.target.position.set(4.5, 0, 1.5)
  skylightMain.castShadow = true
  skylightMain.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024)
  skylightMain.shadow.camera.left = -24
  skylightMain.shadow.camera.right = 24
  skylightMain.shadow.camera.top = 16
  skylightMain.shadow.camera.bottom = -16
  skylightMain.shadow.bias = -0.00045
  scene.add(skylightMain, skylightMain.target)

  // Shadow Caster #1 (DAY): Angled California Exterior Sunlight through 4 North windows
  const windowSun = new THREE.DirectionalLight(0xfff4dd, 0.0)
  windowSun.position.set(12.5, 5.6, -15.5)
  windowSun.target.position.set(4.5, 0.0, 2.5)
  windowSun.castShadow = false
  if (!isMobile) {
    windowSun.shadow.mapSize.set(2048, 2048)
    windowSun.shadow.camera.left = -22
    windowSun.shadow.camera.right = 22
    windowSun.shadow.camera.top = 14
    windowSun.shadow.camera.bottom = -14
    windowSun.shadow.bias = -0.0005
  }
  scene.add(windowSun, windowSun.target)

  const dummy = new THREE.Object3D()

  // =========================================================================
  // 1. REAL CURVED GARAGE-EXIT TUNNEL UPLIGHTS (Exact Movie Ref Left Red Circle!)
  //    - ZERO uneven SpotLight wash blobs & ZERO duplicate lens dots overlapping Circle.023
  //    - 7 razor-uniform, tight vertical golden-cream spear cones flush on Plane.021 outer curve!
  // =========================================================================
  const exitWashMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xfff4c6) },
      uStrength: { value: 0.62 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 uColor;
      uniform float uStrength;
      void main() {
        // Tight vertical movie-style architectural spear cone flaring cleanly upward
        float widthScale = mix(0.09, 0.56, pow(vUv.y, 0.82));
        float distX = abs(vUv.x - 0.5) / widthScale;
        float cone = exp(-distX * distX * 6.4);
        float bottomPin = smoothstep(0.0, 0.04, vUv.y);
        float topDecay = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.15);
        float spearCore = exp(-distX * distX * 26.0) * pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.85) * 0.9;
        float alpha = clamp((cone * bottomPin * topDecay + spearCore) * uStrength, 0.0, 0.95);
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  })
  const exitWashGeo = new THREE.PlaneGeometry(1.18, 2.38)
  const exitReflectGeo = new THREE.PlaneGeometry(0.38, 2.05)
  exitReflectGeo.rotateX(-Math.PI / 2)
  const exitReflectMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xfef0b8) },
      uStrength: { value: 0.14 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 uColor;
      uniform float uStrength;
      void main() {
        float distFade = pow(clamp(vUv.y, 0.0, 1.0), 1.75) * smoothstep(1.0, 0.92, vUv.y);
        float sideFade = exp(-pow((vUv.x - 0.5) * 2.0, 2.0) * 5.6);
        gl_FragColor = vec4(uColor, distFade * sideFade * uStrength);
      }
    `,
  })

  // Exact decoded outer-curve concrete wall points (Plane.021) + inward unit normals (nx, nz)
  const curvedExitWallSpecs: [number, number, number, number][] = [
    [-16.26, -3.1, 0.15, 0.99],
    [-17.45, -2.72, 0.31, 0.95],
    [-18.6, -2.14, 0.46, 0.89],
    [-19.68, -1.36, 0.6, 0.8],
    [-20.66, -0.43, 0.73, 0.68],
    [-21.5, 0.65, 0.84, 0.54],
    [-22.14, 2.05, 0.93, 0.37],
  ]

  const exitWashInstances = new THREE.InstancedMesh(exitWashGeo, exitWashMat, curvedExitWallSpecs.length)
  const exitReflectInstances = new THREE.InstancedMesh(exitReflectGeo, exitReflectMat, curvedExitWallSpecs.length)

  curvedExitWallSpecs.forEach(([wx, wz, nx, nz], ei) => {
    const yaw = Math.atan2(nx, nz)
    dummy.position.set(wx + nx * 0.048, 1.24, wz + nz * 0.048)
    dummy.rotation.set(0, yaw, 0)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    exitWashInstances.setMatrixAt(ei, dummy.matrix)

    dummy.position.set(wx + nx * 1.12, 0.016, wz + nz * 1.12)
    dummy.rotation.set(0, yaw, 0)
    dummy.updateMatrix()
    exitReflectInstances.setMatrixAt(ei, dummy.matrix)
  })
  exitWashInstances.instanceMatrix.needsUpdate = true
  exitReflectInstances.instanceMatrix.needsUpdate = true
  scene.add(exitWashInstances, exitReflectInstances)

  // =========================================================================
  // 1B. EXACT NORTH SLOPED OVERHANG DOWNLIGHT POOLS (Movie Ref Right Red Circle!)
  //     Measured straight off Cube.061: top (y=5.90, z=-5.35) -> bottom (y=3.21, z=-7.29)
  //     Seated slightly below the black ceiling I-beam (y=4.26, z=-6.50, rotX=+0.625) with silky zero-seam falloff!
  // =========================================================================
  const northPoolMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    uniforms: {
      uColor: { value: new THREE.Color(0xffcf87) },
      uStrength: { value: 0.17 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 uColor;
      uniform float uStrength;
      void main() {
        float spread = mix(0.28, 0.92, pow(1.0 - vUv.y, 0.78));
        float dx = abs(vUv.x - 0.5) / spread;
        float cone = exp(-dx * dx * 3.1);
        float edgeMask = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);
        float topLip = smoothstep(1.0, 0.72, vUv.y);
        float botFade = pow(clamp(vUv.y, 0.0, 1.0), 1.25);
        gl_FragColor = vec4(uColor, cone * edgeMask * topLip * botFade * uStrength);
      }
    `,
  })
  const northPoolGeo = new THREE.PlaneGeometry(3.8, 2.35)
  const northPoolX = [-5.0, -0.4, 4.2, 8.8, 13.4, 18.0, 22.6]
  const northPoolInstances = new THREE.InstancedMesh(northPoolGeo, northPoolMat, northPoolX.length)
  northPoolX.forEach((nx, i) => {
    dummy.position.set(nx, 4.26, -6.5)
    dummy.rotation.set(0.625, 0, 0)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    northPoolInstances.setMatrixAt(i, dummy.matrix)
  })
  northPoolInstances.instanceMatrix.needsUpdate = true
  scene.add(northPoolInstances)

  // =========================================================================
  // 2. CONSOLIDATED ZONE KEY LIGHTS (15 Active Lights total — 2 uneven exit spots removed!)
  // =========================================================================
  const stairWarmLight = new THREE.PointLight(0xe8c95a, 18.0, 19.0, 1.45)
  stairWarmLight.position.set(12.2, 2.85, 13.4)
  scene.add(stairWarmLight)

  const livingDownlight = new THREE.SpotLight(0xffe6c4, 19.0, 12.0, 1.05, 0.95, 1.35)
  livingDownlight.position.set(23.8, 2.75, 7.6)
  livingDownlight.target.position.set(23.8, 0.8, 10.0)
  scene.add(livingDownlight, livingDownlight.target)

  // Shadow Caster #2: Focused Command Desk Key Spot (tight 1024px frustum!)
  const deskShadowSpot = new THREE.SpotLight(0x38bdf8, 15.0, 12.5, 0.58, 0.75, 1.3)
  deskShadowSpot.position.set(17.5, 4.4, 0.4)
  deskShadowSpot.target.position.set(15.2, 0.75, 0.2)
  deskShadowSpot.castShadow = true
  deskShadowSpot.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024)
  deskShadowSpot.shadow.bias = -0.00025
  scene.add(deskShadowSpot, deskShadowSpot.target)

  // Shadow Caster #3 (Desktop): Unified Mark-II + Dum-E + Machinist Bench Key Spot
  const suitBenchSpot = new THREE.SpotLight(0xfff6e5, 16.0, 15.0, 0.88, 0.82, 1.35)
  suitBenchSpot.position.set(5.6, 4.85, 3.25)
  suitBenchSpot.target.position.set(3.85, 1.05, 1.85)
  suitBenchSpot.castShadow = !isMobile
  if (!isMobile) {
    suitBenchSpot.shadow.mapSize.set(1024, 1024)
    suitBenchSpot.shadow.bias = -0.0003
  }
  scene.add(suitBenchSpot, suitBenchSpot.target)

  // Pure Silver Mark-II Rim Sculpt + Matte Turntable +47% Arc Base Underglow
  const suitRim = new THREE.PointLight(0xbae6fd, 5.0, 8.8, 1.55)
  suitRim.position.set(1.1, 2.7, -1.6)
  scene.add(suitRim)

  const suitUnderGlow = new THREE.PointLight(0xdbeafe, 0.12, 1.9, 2.1)
  suitUnderGlow.position.set(2.9, 0.35, 0.25)
  scene.add(suitUnderGlow)

  const dumeFill = new THREE.PointLight(0xfef3c7, 5.4, 7.2, 1.5)
  dumeFill.position.set(1.1, 2.5, 2.75)
  scene.add(dumeFill)

  const workshopFill = new THREE.PointLight(0xdbeafe, 2.4, 22.0, 1.65)
  workshopFill.position.set(-1.4, 3.9, 7.8)
  scene.add(workshopFill)

  // Subtle Jukebox Floor Amber Wash Card
  const jukeFloorWashMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xf59e0b) },
      uStrength: { value: 0.22 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 uColor;
      uniform float uStrength;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        gl_FragColor = vec4(uColor, exp(-dot(p, p) * 3.0) * uStrength);
      }
    `,
  })
  const jukeFloorWashGeo = new THREE.PlaneGeometry(2.2, 2.0)
  const jukeFloorWash = new THREE.Mesh(jukeFloorWashGeo, jukeFloorWashMat)
  jukeFloorWash.rotation.x = -Math.PI / 2
  jukeFloorWash.position.set(22.02, 0.015, 10.6)
  scene.add(jukeFloorWash)

  // Realistic 35mm Cinema DI Film Filter ShaderPass (uDarkGrade = 0.5 on Night!)
  const filmShader = {
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uGrain: { value: 0.02 },
      uVignette: { value: 0.25 },
      uDarkGrade: { value: 0.5 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uTime;
      uniform float uGrain;
      uniform float uVignette;
      uniform float uDarkGrade;
      varying vec2 vUv;

      float rand(vec2 co) {
        return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
      }

      void main() {
        vec2 distVec = vUv - 0.5;
        float distSq = dot(distVec, distVec);
        vec2 shift = distVec * distSq * 0.0022;
        float r = texture2D(tDiffuse, vUv + shift).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - shift).b;
        vec3 col = vec3(r, g, b);

        float highlight = smoothstep(0.76, 1.0, max(max(col.r, col.g), col.b));
        col += vec3(0.032, 0.018, 0.008) * highlight;

        col = mix(col, smoothstep(0.0, 1.0, col), 0.15);

        float gradeAmt = clamp(uDarkGrade, 0.0, 1.0);
        if (gradeAmt > 0.001) {
          float luma = dot(col, vec3(0.299, 0.587, 0.114));
          float shadowMask = clamp(1.0 - luma * 1.45, 0.0, 1.0);
          vec3 greenShadowTint = vec3(-0.012, 0.028, 0.016);
          vec3 greenMidGrade = vec3(0.91, 1.045, 0.945);
          vec3 graded = col * greenMidGrade + greenShadowTint * shadowMask;
          col = mix(col, graded, gradeAmt);
        }

        col += (rand(vUv * (uTime + 1.0)) - 0.5) * uGrain;
        col *= 1.0 - distSq * uVignette;

        gl_FragColor = vec4(max(col, 0.0), 1.0);
      }
    `,
  }

  let composerTarget: THREE.WebGLRenderTarget | null = null
  let composer: EffectComposer | null = null
  let bloomPass: UnrealBloomPass | null = null
  let filmPass: ShaderPass | null = null
  let rtWidth = 0
  let rtHeight = 0
  const rtBytesPerPx = isSoftwareGpu ? 4 : 8
  if (!isMobile) {
    rtWidth = Math.max(1, Math.floor(width))
    rtHeight = Math.max(1, Math.floor(height))
    composerTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      type: isSoftwareGpu ? THREE.UnsignedByteType : THREE.HalfFloatType,
      samples: 0,
    })
    composer = new EffectComposer(renderer, composerTarget)
    const renderPass = new RenderPass(scene, camera)
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(rtWidth / 2)), Math.max(1, Math.floor(rtHeight / 2))),
      0.095,
      0.24,
      0.88,
    )
    filmPass = new ShaderPass(filmShader)
    const outputPass = new OutputPass()
    composer.addPass(renderPass)
    composer.addPass(bloomPass)
    composer.addPass(filmPass)
    composer.addPass(outputPass)
  }

  const lampStates = {
    bench: true,
    living: true,
    desk: true,
    jukebox: true,
    stair: true,
  }
  let cachedLightMats: GlbLightMatRefs | null = null
  let currentMode: LightingMode = 'night'

  const setLightingMode = (
    mode: LightingMode,
    lightMats: GlbLightMatRefs,
  ) => {
    currentMode = mode
    cachedLightMats = lightMats
    const isDay = mode === 'day'
    renderer.toneMappingExposure = isDay ? 0.8 : 0.62
    scene.environmentIntensity = isDay ? 0.42 : isMobile ? 0.2 : 0.18
    scene.background = new THREE.Color(isDay ? 0xc8def0 : 0x060b09)
    scene.fog = new THREE.FogExp2(isDay ? 0xc8def0 : 0x0a1310, isDay ? 0.0055 : 0.0175)

    if (filmPass) {
      filmPass.uniforms.uDarkGrade.value = isDay ? 0.0 : 0.5
      filmPass.uniforms.uGrain.value = isDay ? 0.008 : 0.02
    }

    skylightMain.castShadow = !isDay
    windowSun.castShadow = isDay && !isMobile
    if (isDay && skylightMain.shadow.map) {
      skylightMain.shadow.map.dispose()
      skylightMain.shadow.map = null
    } else if (!isDay && windowSun.shadow.map) {
      windowSun.shadow.map.dispose()
      windowSun.shadow.map = null
    }

    exitWashMat.uniforms.uStrength.value = isDay ? 0.08 : 0.62
    exitReflectMat.uniforms.uStrength.value = isDay ? 0.02 : 0.14
    northPoolMat.uniforms.uStrength.value = isDay ? 0.03 : 0.17

    hemi.intensity = isDay ? 0.68 : 0.24
    hemi.color.setHex(isDay ? 0xfff8ec : 0xd6d3cd)
    hemi.groundColor.setHex(isDay ? 0x574c3f : 0x100e0c)

    skylightMain.intensity = isDay ? 0.62 : 0.36
    skylightMain.color.setHex(isDay ? 0xfff9ee : 0xe2e8f0)

    windowSun.intensity = isDay ? 2.05 : 0.0

    stairWarmLight.intensity = lampStates.stair ? (isDay ? 7.0 : 18.0) : 0.0
    livingDownlight.intensity = lampStates.living ? (isDay ? 5.8 : 19.0) : 0.0
    livingDownlight.color.setHex(isDay ? 0xfff3db : 0xffe6c4)

    deskShadowSpot.color.setHex(isDay ? 0xfff4e0 : 0x38bdf8)
    deskShadowSpot.intensity = lampStates.desk ? (isDay ? 7.2 : 15.0) : 0.0

    suitBenchSpot.intensity = lampStates.bench ? (isDay ? 10.0 : 16.0) : 0.0
    suitRim.intensity = isDay ? 2.0 : 5.0
    suitUnderGlow.intensity = isDay ? 0.06 : 0.12
    dumeFill.intensity = isDay ? 2.4 : 5.4
    workshopFill.intensity = isDay ? 3.8 : 2.4
    workshopFill.color.setHex(isDay ? 0xfff7e2 : 0xdbeafe)

    jukeFloorWashMat.uniforms.uStrength.value = lampStates.jukebox ? (isDay ? 0.04 : 0.18) : 0.0

    // Restyle ONLY existing Blender GLB light/window/curb-LED material shades (zero duplicate fixtures!)
    lightMats.whiteLights.forEach((mat) => {
      mat.color.setHex(isDay ? 0xf1f5f9 : 0xfff3db)
      mat.emissive.setHex(isDay ? 0xf1f5f9 : 0xfff3db)
      mat.emissiveIntensity = isDay ? 0.72 : 1.48
    })
    lightMats.amberRimLights.forEach((mat) => {
      mat.color.setHex(isDay ? 0xffe8c6 : 0xffe4bd)
      mat.emissive.setHex(0xffb35c)
      mat.emissiveIntensity = isDay ? 0.42 : 1.65
    })
    lightMats.rampCurbLeds.forEach((mat) => {
      mat.color.setHex(isDay ? 0xfaf6eb : 0xfff8e6)
      mat.emissive.setHex(0xffe9bf)
      mat.emissiveIntensity = isDay ? 0.35 : 1.85
    })
    lightMats.roundDownlights.forEach((mat) => {
      mat.color.setHex(lampStates.living ? (isDay ? 0xfff5e4 : 0xfff0d4) : 0x334155)
      mat.emissive.setHex(0xffd28f)
      mat.emissiveIntensity = lampStates.living ? (isDay ? 0.35 : 1.45) : 0.0
    })
    lightMats.windowMats.forEach((mat) => {
      mat.emissive.setHex(isDay ? 0xf0f6fc : 0xf3ebd2)
      mat.emissiveIntensity = isDay ? 0.85 : 0.58
    })
    renderer.shadowMap.needsUpdate = true
  }

  const toggleLamp = (lamp: 'bench' | 'living' | 'desk' | 'jukebox' | 'stair'): boolean => {
    lampStates[lamp] = !lampStates[lamp]
    if (cachedLightMats) {
      setLightingMode(currentMode, cachedLightMats)
    } else {
      const isDay = currentMode === 'day'
      if (lamp === 'bench') suitBenchSpot.intensity = lampStates.bench ? (isDay ? 10.0 : 16.0) : 0.0
      if (lamp === 'living') livingDownlight.intensity = lampStates.living ? (isDay ? 5.8 : 19.0) : 0.0
      if (lamp === 'desk') deskShadowSpot.intensity = lampStates.desk ? (isDay ? 7.2 : 15.0) : 0.0
      if (lamp === 'stair') stairWarmLight.intensity = lampStates.stair ? (isDay ? 7.0 : 18.0) : 0.0
      if (lamp === 'jukebox') jukeFloorWashMat.uniforms.uStrength.value = lampStates.jukebox ? (isDay ? 0.04 : 0.18) : 0.0
    }
    return lampStates[lamp]
  }

  return {
    composer,
    bloomPass,
    render: (tSec = 0) => {
      if (filmPass) {
        filmPass.uniforms.uTime.value = tSec
      }
      if (composer) composer.render()
      else renderer.render(scene, camera)
    },
    setSize: (w: number, h: number) => {
      rtWidth = Math.max(1, Math.floor(w))
      rtHeight = Math.max(1, Math.floor(h))
      composer?.setSize(rtWidth, rtHeight)
      bloomPass?.setSize(Math.max(1, Math.floor(rtWidth / 2)), Math.max(1, Math.floor(rtHeight / 2)))
    },
    setLightingMode,
    toggleLamp,
    requestShadowUpdate: () => {
      renderer.shadowMap.needsUpdate = true
    },
    getLightStats: () => {
      let totalLights = 0
      let shadowCasters = 0
      let shadowBytes = 0
      scene.traverse((obj) => {
        if (obj instanceof THREE.Light) {
          totalLights += 1
          if (obj.castShadow && 'shadow' in obj) {
            const shadowLight = obj as THREE.DirectionalLight | THREE.SpotLight
            shadowCasters += 1
            shadowBytes += shadowLight.shadow.mapSize.x * shadowLight.shadow.mapSize.y * 4
          }
        }
      })
      const composerBytes = composerTarget ? rtWidth * rtHeight * rtBytesPerPx * 2.75 : 0
      return {
        totalLights,
        shadowCasters,
        estShadowVramMB: Math.round((shadowBytes / 1048576) * 100) / 100,
        estComposerVramMB: Math.round((composerBytes / 1048576) * 100) / 100,
        isSoftwareGpu,
      }
    },
    dispose: () => {
      disposed = true
      activeEnvTarget.dispose()
      exitWashMat.dispose()
      exitWashGeo.dispose()
      exitReflectGeo.dispose()
      exitReflectMat.dispose()
      northPoolMat.dispose()
      northPoolGeo.dispose()
      jukeFloorWashMat.dispose()
      jukeFloorWashGeo.dispose()
      composerTarget?.dispose()
      composer?.dispose()
    },
  }
}
