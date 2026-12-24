import * as THREE from 'three'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { StudioTextures } from './textures'

export interface GlbLightMatRefs {
  whiteLights: THREE.MeshStandardMaterial[]
  amberRimLights: THREE.MeshStandardMaterial[]
  rampCurbLeds: THREE.MeshStandardMaterial[]
  roundDownlights: THREE.MeshStandardMaterial[]
  windowMats: THREE.MeshStandardMaterial[]
}

function optimizeLoadedGltf(
  root: THREE.Group,
  walkableMeshes: THREE.Mesh[],
  isStage: boolean,
  textures?: StudioTextures,
  lightMats?: GlbLightMatRefs,
  isMobile = false,
): void {
  const size = new THREE.Vector3()

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.frustumCulled = true
      obj.updateMatrix()

      const name = obj.name.toLowerCase()
      // Hide stray generator inside the yellow stairwell room (Image 11) and wall-clipping exterior light meshes
      if (
        name.includes('texturescom_machineryheavy0038_2_m.001') ||
        name === 'furnoture.002' ||
        name === 'plane.027' ||
        name === 'plane.028' ||
        name === 'plane.029' ||
        name === 'plane.030' ||
        name === 'plane.032'
      ) {
        obj.visible = false
        return
      }
      // Drop recessed round downlights (Furnoture.001) flush onto the Living/TV ceiling underside (y=2.76)
      if (name === 'furnoture.001') {
        obj.position.y -= 0.12
      }
      // Keep Blender ceiling panels (Plane.017) cleanly visible as recessed troffers (zero duplicate fixtures)
      if (name === 'plane.017' || name === 'plane_017') {
        obj.visible = true
      }

      if (
        isStage &&
        (name === 'plane.004' ||
          name === 'plane_004' ||
          name === 'plane.041' ||
          name === 'plane_041' ||
          name === 'plane.021' ||
          name === 'plane_021' ||
          name.includes('floor'))
      ) {
        obj.userData.isWalkableFloor = true
        obj.receiveShadow = true
        walkableMeshes.push(obj)
      } else {
        obj.receiveShadow = true
      }

      if (obj.geometry) {
        obj.geometry.computeBoundingBox()
        if (obj.geometry.boundingBox) {
          obj.geometry.boundingBox.getSize(size)
          const maxDim = Math.max(size.x, size.y, size.z)
          const isArchitecturalShell =
            name === 'plane' ||
            name === 'plane.001' ||
            name === 'plane.017' ||
            name === 'plane.031' ||
            name.includes('floor') ||
            name.includes('wall') ||
            name.includes('ceiling')
          obj.castShadow = !isMobile && !isArchitecturalShell && maxDim > 0.03 && maxDim < 22
        }
      }

      const sharedTexSet = new Set<THREE.Texture>(
        textures ? Object.values(textures) : [],
      )
      const replaceTex = (
        oldTex: THREE.Texture | null,
        nextTex: THREE.Texture,
      ): THREE.Texture => {
        if (oldTex && oldTex !== nextTex && !sharedTexSet.has(oldTex)) {
          oldTex.dispose()
          const oldImg = oldTex.image as { close?: () => void } | null
          if (typeof oldImg?.close === 'function') oldImg.close()
        }
        return nextTex
      }

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      const isStairGlass = name === 'plane.031' || name === 'plane_031'
      mats.forEach((mat) => {
        if (mat instanceof THREE.MeshStandardMaterial) {
          const matName = mat.name.toLowerCase()
          const isMonitorScreen =
            matName.includes('hologram') || matName.includes('holagram')

          const isIntentionalAlpha =
            isMonitorScreen ||
            matName.includes('glass') ||
            matName.includes('window') ||
            matName.includes('frosted') ||
            matName.includes('sticker') ||
            matName.includes('logo') ||
            matName.includes('refraction') ||
            matName.includes('coat')

          // Make back yellow-room staircase partition (Plane.031 / Stairwell glass) clear architectural glass
          if (matName.includes('stairwell glass') || (isStairGlass && matName.includes('frosted windows'))) {
            const clearGlass = mat.clone()
            clearGlass.transparent = true
            clearGlass.opacity = 0.2
            clearGlass.roughness = 0.06
            clearGlass.metalness = 0.14
            clearGlass.color.setHex(0xe2e8f0)
            clearGlass.emissive.setHex(0x000000)
            clearGlass.emissiveIntensity = 0
            clearGlass.envMapIntensity = 0.9
            clearGlass.depthWrite = false
            obj.material = clearGlass
            return
          }

          if (isMonitorScreen) {
            mat.side = THREE.DoubleSide
            mat.transparent = true
            mat.opacity = 0.72
            mat.emissiveIntensity = 0.55
            mat.depthWrite = false
          } else if (matName.includes('white lights round')) {
            // Existing Living/TV recessed ceiling downlights (Furnoture.001)
            mat.color.setHex(0xfff0d4)
            mat.emissive = new THREE.Color(0xffd28f)
            mat.emissiveIntensity = 1.45
            if (lightMats && !lightMats.roundDownlights.includes(mat)) {
              lightMats.roundDownlights.push(mat)
            }
          } else if (
            matName.includes('inside window light') ||
            matName.includes('white strong light')
          ) {
            mat.color.setHex(0xffffff)
            mat.emissive = new THREE.Color(0xfff7e6)
            mat.emissiveIntensity = 1.65
          } else if (
            matName.includes('frosted windows') ||
            matName === 'windows' ||
            matName === 'window'
          ) {
            // Existing 4 tilted North wall windows: warm pale-cream backlit frosted glass
            mat.emissive = new THREE.Color(0xf3ebd2)
            mat.emissiveIntensity = 0.58
            if (lightMats && !lightMats.windowMats.includes(mat)) {
              lightMats.windowMats.push(mat)
            }
          } else if (matName.includes('white lights')) {
            // Existing overhead ceiling softbox panels & lower overhang fluorescent rows (Plane.017)
            mat.color.setHex(0xfff3db)
            mat.emissive = new THREE.Color(0xfff3db)
            mat.emissiveIntensity = 1.48
            if (lightMats && !lightMats.whiteLights.includes(mat)) {
              lightMats.whiteLights.push(mat)
            }
          } else if (matName.includes('blue light')) {
            // Existing curved curb LED runway dots inside garage exit tunnel (Circle.023)
            mat.color.setHex(0xfff8e6)
            mat.emissive = new THREE.Color(0xffe9bf)
            mat.emissiveIntensity = 1.85
            if (lightMats && !lightMats.rampCurbLeds.includes(mat)) {
              lightMats.rampCurbLeds.push(mat)
            }
          } else if (matName.includes('red lights')) {
            // Existing ceiling rim pin-spots along north concrete slope (Circle.009) -> warm amber tungsten
            mat.color.setHex(0xffe4bd)
            mat.emissive = new THREE.Color(0xffb35c)
            mat.emissiveIntensity = 1.65
            if (lightMats && !lightMats.amberRimLights.includes(mat)) {
              lightMats.amberRimLights.push(mat)
            }
          } else if (matName.includes('black painting')) {
            // Blend narrow strip into white gallery passe-partout so tony_poster.png sits cleanly inside Plane.019
            mat.color.setHex(0xf3f4f6)
            mat.roughness = 0.85
            mat.metalness = 0.02
          } else if (
            matName.includes('light') ||
            matName.includes('emissive') ||
            matName.includes('screen')
          ) {
            mat.emissiveIntensity = Math.min(mat.emissiveIntensity || 0.65, 0.8)
          } else if (
            mat.emissiveIntensity > 0 &&
            mat.emissive.r + mat.emissive.g + mat.emissive.b === 0
          ) {
            mat.emissiveIntensity = 0
          }

          // AI Dark Architectural Concrete Slab Floor + 1K PBR Normal/Roughness + Zero-VRAM Anti-Tiling Macro Shader
          if (matName.includes('concrete floor') || matName === 'tiles') {
            obj.userData.isWalkableFloor = true
            obj.receiveShadow = true
            obj.castShadow = false
            if (!walkableMeshes.includes(obj)) walkableMeshes.push(obj)
            if (textures && matName.includes('concrete floor')) {
              mat.map = replaceTex(mat.map, textures.aiDarkSlabFloor)
              mat.normalMap = replaceTex(mat.normalMap, textures.floorNormal)
              mat.normalScale = new THREE.Vector2(0.58, 0.58)
              mat.roughnessMap = replaceTex(mat.roughnessMap, textures.floorRoughness)
              mat.color.setHex(0xffffff)
            } else {
              mat.color.multiplyScalar(0.38)
            }
            if (mat.metalnessMap && !sharedTexSet.has(mat.metalnessMap)) {
              mat.metalnessMap.dispose()
            }
            mat.metalnessMap = null
            mat.roughness = 0.52
            mat.metalness = 0.14
            mat.envMapIntensity = 0.38
            mat.onBeforeCompile = (shader) => {
              shader.vertexShader = shader.vertexShader
                .replace('#include <common>', '#include <common>\nvarying vec3 vMacroWorldPos;')
                .replace(
                  '#include <worldpos_vertex>',
                  '#include <worldpos_vertex>\nvMacroWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
                )
              shader.fragmentShader = shader.fragmentShader
                .replace('#include <common>', '#include <common>\nvarying vec3 vMacroWorldPos;')
                .replace(
                  '#include <color_fragment>',
                  `#include <color_fragment>
                  float mw = sin(vMacroWorldPos.x * 0.37) * cos(vMacroWorldPos.z * 0.43) * 0.5
                    + sin((vMacroWorldPos.x + vMacroWorldPos.z) * 0.19) * 0.5;
                  diffuseColor.rgb *= mix(0.86, 1.12, clamp(mw * 0.5 + 0.5, 0.0, 1.0));`,
                )
                .replace(
                  '#include <roughnessmap_fragment>',
                  `#include <roughnessmap_fragment>
                  float rMod = sin(vMacroWorldPos.x * 0.51 + vMacroWorldPos.z * 0.29) * 0.075;
                  roughnessFactor = clamp(roughnessFactor + rMod, 0.28, 0.88);`,
                )
            }
            mat.customProgramCacheKey = () => 'harix-concrete-floor-macro'
            mat.needsUpdate = true
          } else if (matName.includes('concrete wall')) {
            // AI Seamless Poured Architectural Concrete Wall + Zero-VRAM Macro Weathering
            if (textures) {
              mat.map = replaceTex(mat.map, textures.aiConcreteWall)
              mat.normalMap = replaceTex(mat.normalMap, textures.wallNormal)
              mat.normalScale = new THREE.Vector2(0.62, 0.62)
              mat.roughnessMap = replaceTex(mat.roughnessMap, textures.wallRoughness)
            }
            mat.color.setHex(0xe5ddd2)
            mat.roughness = 0.78
            mat.metalness = 0.04
            mat.onBeforeCompile = (shader) => {
              shader.vertexShader = shader.vertexShader
                .replace('#include <common>', '#include <common>\nvarying vec3 vWallWorldPos;')
                .replace(
                  '#include <worldpos_vertex>',
                  '#include <worldpos_vertex>\nvWallWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
                )
              shader.fragmentShader = shader.fragmentShader
                .replace('#include <common>', '#include <common>\nvarying vec3 vWallWorldPos;')
                .replace(
                  '#include <color_fragment>',
                  `#include <color_fragment>
                  float ww = sin(vWallWorldPos.x * 0.27 + vWallWorldPos.y * 0.62) * cos(vWallWorldPos.z * 0.31);
                  diffuseColor.rgb *= mix(0.89, 1.09, clamp(ww * 0.5 + 0.5, 0.0, 1.0));`,
                )
            }
            mat.customProgramCacheKey = () => 'harix-concrete-wall-macro'
            mat.needsUpdate = true
          } else if (matName === 'steel' && (name === 'cube.028' || name === 'cube.006')) {
            // Tame bright white specular wash on TV sideboard & workshop locker
            mat.color.setHex(0x8e98a2)
            mat.roughness = 0.45
            mat.metalness = 0.65
          } else if (!isStage) {
            // Upgrade supercar lacquer paint clearcoat & matte tire rubber without adding VRAM!
            const isTire = matName.includes('tire') || matName.includes('tyre') || matName.includes('rubber')
            const isCarGlass = matName.includes('glass') || matName.includes('window') || matName.includes('windshield')
            const isCarPaint =
              !isTire &&
              !isCarGlass &&
              (matName.includes('car') ||
                matName.includes('paint') ||
                matName.includes('body') ||
                matName.includes('lacquer') ||
                matName.includes('audi') ||
                matName.includes('porsche') ||
                matName.includes('pagani') ||
                matName.includes('huayra'))
            if (isTire) {
              mat.roughness = 0.88
              mat.metalness = 0.02
            } else if (isCarPaint) {
              mat.roughness = Math.min(mat.roughness || 0.22, 0.16)
              mat.metalness = Math.max(mat.metalness || 0.72, 0.82)
              if (mat instanceof THREE.MeshPhysicalMaterial) {
                mat.clearcoat = 1.0
                mat.clearcoatRoughness = 0.08
              }
              mat.envMapIntensity = 0.65
            }
          }

          if (!isIntentionalAlpha && mat.transparent && mat.opacity >= 0.95) {
            mat.transparent = false
            mat.depthWrite = true
          }

          if (!matName.includes('concrete floor') && matName !== 'tiles' && !isStairGlass) {
            mat.envMapIntensity = mat instanceof THREE.MeshPhysicalMaterial && mat.clearcoat > 0.5 ? 0.65 : 0.45
          }
        }
      })
    }
  })
}

export function loadBlenderWorkshop(options: {
  onStageLoaded: (
    group: THREE.Group,
    walkable: THREE.Mesh[],
    lightMats: GlbLightMatRefs,
  ) => void
  onVehiclesLoaded: (group: THREE.Group) => void
  onProgress: (label: string, percent: number) => void
  onError: (err: unknown) => void
  textures?: StudioTextures
  isMobile?: boolean
}): () => void {
  let cancelled = false
  let stagePct = 0
  let vehPct = 0
  let pendingLoads = 2
  let dracoDisposed = false

  const dracoLoader = new DRACOLoader()
  dracoLoader.setDecoderPath('/draco/')
  const gltfLoader = new GLTFLoader()
  gltfLoader.setDRACOLoader(dracoLoader)

  const loadedRoots: THREE.Group[] = []
  const walkableMeshes: THREE.Mesh[] = []
  const lightMats: GlbLightMatRefs = {
    whiteLights: [],
    amberRimLights: [],
    rampCurbLeds: [],
    roundDownlights: [],
    windowMats: [],
  }

  const releaseDraco = () => {
    pendingLoads -= 1
    if (pendingLoads <= 0 && !dracoDisposed) {
      dracoDisposed = true
      dracoLoader.dispose()
    }
  }
  const emitProgress = (label: string) => {
    const combined = Math.round(stagePct * 0.48 + vehPct * 0.52)
    options.onProgress(label, Math.min(99, 8 + Math.round(combined * 0.91)))
  }

  options.onProgress('STREAMING STUDIO & VEHICLES IN PARALLEL...', 10)

  // Load workshop_stage.glb & workshop_vehicles_lounge.glb concurrently (cuts boot wait time!)
  gltfLoader.load(
    '/models/workshop_stage.glb',
    (gltf: GLTF) => {
      if (cancelled) return
      const stageRoot = gltf.scene
      loadedRoots.push(stageRoot)
      optimizeLoadedGltf(
        stageRoot,
        walkableMeshes,
        true,
        options.textures,
        lightMats,
        Boolean(options.isMobile),
      )
      stagePct = 100
      options.onStageLoaded(stageRoot, walkableMeshes, lightMats)
      releaseDraco()
      if (pendingLoads <= 0) {
        options.onProgress('STUDIO ONLINE // 60 FPS', 100)
      } else {
        emitProgress('STREAMING SUPERCARS & LOUNGE...')
      }
    },
    (evt) => {
      if (cancelled || !evt.total) return
      stagePct = Math.round((evt.loaded / evt.total) * 100)
      emitProgress('STREAMING BLENDER STUDIO ARCHITECTURE...')
    },
    (err) => {
      releaseDraco()
      if (!cancelled) options.onError(err)
    },
  )

  gltfLoader.load(
    '/models/workshop_vehicles_lounge.glb',
    (vehGltf: GLTF) => {
      if (cancelled) return
      const vehRoot = vehGltf.scene
      loadedRoots.push(vehRoot)
      optimizeLoadedGltf(
        vehRoot,
        walkableMeshes,
        false,
        options.textures,
        undefined,
        Boolean(options.isMobile),
      )
      vehPct = 100
      options.onVehiclesLoaded(vehRoot)
      releaseDraco()
      if (pendingLoads <= 0) {
        options.onProgress('STUDIO ONLINE // 60 FPS', 100)
      } else {
        emitProgress('FINISHING STUDIO ARCHITECTURE...')
      }
    },
    (evt) => {
      if (cancelled || !evt.total) return
      vehPct = Math.round((evt.loaded / evt.total) * 100)
      emitProgress('STREAMING SUPERCARS & LOUNGE...')
    },
    (err) => {
      releaseDraco()
      if (!cancelled) options.onError(err)
    },
  )

  return () => {
    cancelled = true
    if (!dracoDisposed) {
      dracoDisposed = true
      dracoLoader.dispose()
    }
    const geos = new Set<THREE.BufferGeometry>()
    const mats = new Set<THREE.Material>()
    const texs = new Set<THREE.Texture>()
    const sharedSet = new Set<THREE.Texture>(
      options.textures ? Object.values(options.textures) : [],
    )
    loadedRoots.forEach((root) => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry) geos.add(obj.geometry)
          const list = Array.isArray(obj.material) ? obj.material : [obj.material]
          list.forEach((m) => {
            if (!m) return
            mats.add(m)
            Object.values(m).forEach((val) => {
              if (val instanceof THREE.Texture && !sharedSet.has(val)) {
                texs.add(val)
              }
            })
          })
        }
      })
    })
    geos.forEach((g) => g.dispose())
    mats.forEach((m) => m.dispose())
    texs.forEach((t) => t.dispose())
  }
}
