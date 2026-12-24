import * as THREE from 'three'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export interface PropLoadResult {
  propsGroup: THREE.Group
  interactiveMeshes: THREE.Object3D[]
  markIiSlot: THREE.Group
  pulseReactor: (boost: number) => void
  dispose: () => void
}

type InteractiveId =
  | 'robot-arm'
  | 'tig-welder'
  | 'exo-gantry'
  | 'server-racks'
  | 'tv-hyle'

interface PlacementSpec {
  path: string
  maxExtent: number
  keepSinglePadOnly?: boolean
  instances: {
    pos: [number, number, number]
    rotY: number
    rotX?: number
    interactiveId?: InteractiveId
  }[]
}

/** Exact local-to-world transform matching buildMachinistBench (pos 5.4, 0, 4.2, rotY = 0.48). */
function benchLocalToWorld(lx: number, ly: number, lz: number): [number, number, number] {
  const v = new THREE.Vector3(lx, ly, lz)
  v.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.48)
  v.add(new THREE.Vector3(5.4, 0, 4.2))
  return [v.x, v.y, v.z]
}

const POLYHAVEN_PROPS: PlacementSpec[] = [
  // === MACHINIST BENCH & DUM-E WORKSTATION (Local-transformed to sit flush on 3m x 1.24m slab) ===
  {
    path: '/models/props/retro_multimeter/retro_multimeter_1k.gltf',
    maxExtent: 0.16,
    instances: [
      { pos: benchLocalToWorld(0.84, 0.896, 0.32), rotY: 0.35, interactiveId: 'tig-welder' },
    ],
  },
  {
    path: '/models/props/bench_vice_01/bench_vice_01_1k.gltf',
    maxExtent: 0.34,
    instances: [
      { pos: benchLocalToWorld(-0.42, 0.896, -0.4), rotY: 0.48 + Math.PI, interactiveId: 'robot-arm' },
    ],
  },
  {
    path: '/models/props/brass_blowtorch/brass_blowtorch_1k.gltf',
    maxExtent: 0.24,
    instances: [
      { pos: benchLocalToWorld(-0.18, 0.896, 0.28), rotY: 1.45, interactiveId: 'tig-welder' },
    ],
  },
  {
    path: '/models/props/adjustable_wrench/adjustable_wrench_1k.gltf',
    maxExtent: 0.25,
    instances: [
      { pos: benchLocalToWorld(0.02, 0.905, -0.32), rotY: 0.85, rotX: Math.PI / 2 },
      { pos: benchLocalToWorld(0.68, 0.905, -0.34), rotY: -0.45, rotX: Math.PI / 2 },
    ],
  },
  {
    path: '/models/props/circuit_board/circuit_board_1k.gltf',
    maxExtent: 0.28,
    instances: [
      { pos: benchLocalToWorld(0.58, 0.896, 0.04), rotY: 0.65 },
    ],
  },
  {
    path: '/models/props/korean_fire_extinguisher_01/korean_fire_extinguisher_01_1k.gltf',
    maxExtent: 0.62,
    instances: [
      { pos: benchLocalToWorld(-1.68, 0.0, 0.38), rotY: 0.4, interactiveId: 'robot-arm' },
    ],
  },

  // === WORKSHOP TOOL CHESTS, CRATES & CARTONS ===
  {
    path: '/models/props/metal_tool_chest/metal_tool_chest_1k.gltf',
    maxExtent: 0.64,
    instances: [
      { pos: benchLocalToWorld(1.78, 0.0, -0.22), rotY: -0.9, interactiveId: 'tig-welder' },
    ],
  },
  {
    path: '/models/props/plastic_crate_03/plastic_crate_03_1k.gltf',
    maxExtent: 0.52,
    instances: [
      { pos: [-1.42, 0.0, 4.78], rotY: 0.24 },
      { pos: [-4.45, 0.0, 8.95], rotY: -0.18 },
      { pos: [2.25, 0.0, 8.85], rotY: 0.14 },
    ],
  },
  {
    path: '/models/props/cardboard_box_01/cardboard_box_01_1k.gltf',
    maxExtent: 0.54,
    instances: [
      { pos: [-2.18, 0.0, 4.55], rotY: 0.4 },
      { pos: [-3.95, 0.0, 8.45], rotY: -0.3 },
      { pos: [-2.9, 0.0, 10.2], rotY: 0.12 },
    ],
  },
]

function normalizeMaxExtent(
  src: THREE.Object3D,
  maxExtentMeters: number,
  rotX = 0,
  keepSinglePadOnly = false,
): THREE.Group {
  const wrapper = new THREE.Group()
  const model = src.clone(true)

  if (keepSinglePadOnly) {
    model.traverse((child) => {
      if (child instanceof THREE.Mesh && /sticky|note_sheet|a4_a|a4_b|a4_c/.test(child.name)) {
        child.visible = false
      }
    })
    model.traverse((child) => {
      if (child.name.includes('yellow_pad') || child.name.includes('yellow_sheet')) {
        child.position.set(0, 0, 0)
      }
    })
  }

  if (rotX !== 0) model.rotation.x = rotX
  model.updateMatrixWorld(true)

  const box = new THREE.Box3().setFromObject(model)
  const size = new THREE.Vector3()
  const center = new THREE.Vector3()
  box.getSize(size)
  box.getCenter(center)

  const currentMax = Math.max(size.x, size.y, size.z)
  const scale = currentMax > 0.0001 ? maxExtentMeters / currentMax : 1

  const inner = new THREE.Group()
  inner.add(model)
  inner.scale.setScalar(scale)
  inner.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale)
  wrapper.add(inner)
  return wrapper
}

export function loadStudioPropsAndMarkII(options: {
  isMobile: boolean
  benchSuitSlot?: THREE.Group
  sharedMetalNormal?: THREE.Texture
  sharedMetalRoughness?: THREE.Texture
  onMarkIILoaded?: () => void
  onInteractablesAdded?: (objects: THREE.Object3D[]) => void
}): PropLoadResult {
  const propsGroup = new THREE.Group()
  const markIiSlot = new THREE.Group()
  // Suspended 1.42x pure brushed-silver Mark-II above turntable (waist cut cleanly at world y=1.835m, pauldrons meet chains dead-on)
  markIiSlot.position.set(2.9, 0.5, 0.0)
  markIiSlot.scale.setScalar(1.42)
  markIiSlot.rotation.y = Math.PI / 2
  propsGroup.add(markIiSlot)

  const interactiveMeshes: THREE.Object3D[] = []
  let cancelled = false

  let reactorLightRef: THREE.PointLight | null = null
  let chestCoreMatRef: THREE.MeshBasicMaterial | null = null
  let chestRingMatRef: THREE.MeshStandardMaterial | null = null

  const dracoLoader = new DRACOLoader()
  dracoLoader.setDecoderPath('/draco/')
  const gltfLoader = new GLTFLoader()
  gltfLoader.setDRACOLoader(dracoLoader)
  const ownsMetalMaps = !options.sharedMetalNormal || !options.sharedMetalRoughness
  const ownTextures: THREE.Texture[] = []
  let dracoDisposed = false
  let markIiPending = true
  let pendingProps = POLYHAVEN_PROPS.length
  const releaseDracoIfIdle = () => {
    if (!dracoDisposed && !markIiPending && pendingProps <= 0) {
      dracoDisposed = true
      dracoLoader.dispose()
    }
  }

  // 1. Load & Slice Hero Chrome Mark-II/III Armor (/models/mark_ii.glb from mark-ii.stl)
  gltfLoader.load(
    '/models/mark_ii.glb',
    (gltf) => {
      if (cancelled) return
      const upperArmor = gltf.scene
      // Build lightweight bench lower clone sharing the exact same BufferGeometries (zero duplicate vertex RAM!)
      const lowerArmor = new THREE.Group()
      upperArmor.updateMatrixWorld(true)
      upperArmor.traverse((src) => {
        if (src instanceof THREE.Mesh && src.geometry) {
          const shareMesh = new THREE.Mesh(src.geometry)
          shareMesh.matrixAutoUpdate = false
          shareMesh.matrix.copy(src.matrixWorld)
          lowerArmor.add(shareMesh)
        }
      })

      let titaniumRough: THREE.Texture
      let titaniumNorm: THREE.Texture
      if (!ownsMetalMaps && options.sharedMetalRoughness && options.sharedMetalNormal) {
        // Reuse StudioTextures Metal009 maps directly — zero duplicate VRAM allocation!
        titaniumRough = options.sharedMetalRoughness
        titaniumNorm = options.sharedMetalNormal
      } else {
        const texLoader = new THREE.TextureLoader()
        titaniumRough = texLoader.load('/textures/steel/Metal009_1K-JPG_Roughness.jpg')
        titaniumRough.wrapS = THREE.RepeatWrapping
        titaniumRough.wrapT = THREE.RepeatWrapping
        titaniumNorm = texLoader.load('/textures/steel/Metal009_1K-JPG_NormalGL.jpg')
        titaniumNorm.wrapS = THREE.RepeatWrapping
        titaniumNorm.wrapT = THREE.RepeatWrapping
        ownTextures.push(titaniumRough, titaniumNorm)
      }

      // 100% Pure Brushed Silver Titanium Alloy Mark-II Finish with Subtle Seam Contrast (Zero Crimson/Gold Paint)
      const upperClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(0.5 + 0.94 * 1.42))
      const upperChromeMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0xdbe3ec),
        normalMap: titaniumNorm,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: titaniumRough,
        metalness: 0.88,
        roughness: 0.24,
        clearcoat: 0.36,
        clearcoatRoughness: 0.22,
        envMapIntensity: 0.72,
        clippingPlanes: [upperClipPlane],
        clipShadows: true,
        side: THREE.DoubleSide,
      })
      upperChromeMat.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec3 vLocalSuitPos;',
          )
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvLocalSuitPos = position;',
          )
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vLocalSuitPos;`,
          )
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
            float ax = abs(vLocalSuitPos.x);
            float ay = vLocalSuitPos.y;
            float az = vLocalSuitPos.z;
            // Keep 100% brushed silver chrome across armor plates; deepen recessed neck/underarm/rib slats to gunmetal silver
            if ((ay > 1.54 && ay < 1.66 && ax < 0.085) || (ay < 1.12 && ax < 0.135 && abs(az) < 0.135)) {
              diffuseColor.rgb *= vec3(0.58, 0.62, 0.68);
            } else if (ax > 0.18 && ax < 0.23 && ay > 1.18 && ay < 1.52 && az < 0.01) {
              diffuseColor.rgb *= vec3(0.66, 0.7, 0.75);
            }
            // Subtle zero-VRAM brushed titanium micro-scuff & bevel variation
            float micro = sin(vLocalSuitPos.y * 92.0 + vLocalSuitPos.x * 28.0) * 0.025;
            diffuseColor.rgb *= (1.0 + micro);`,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
            float rScuff = sin(vLocalSuitPos.x * 64.0) * cos(vLocalSuitPos.y * 48.0) * 0.035;
            roughnessFactor = clamp(roughnessFactor + rScuff, 0.14, 0.44);`,
          )
      }

      upperArmor.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.material = upperChromeMat
          obj.castShadow = !options.isMobile
          obj.receiveShadow = true
          obj.userData.interactiveId = 'exo-gantry'
        }
      })

      // Glowing Mark-II Chest Arc Reactor & Twin Eye Slits (exact ASCII depth-map verified mark_ii.glb sockets!)
      const chestCoreMat = new THREE.MeshBasicMaterial({ color: 0xdff6ff })
      chestCoreMatRef = chestCoreMat
      // Chest socket verified from ASCII Z-depth map: top (1.490, z=0.113), bot (1.405, z=0.132) -> center (0, 1.448, 0.118), tilt -0.22 rad
      const chestCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0365, 0.0365, 0.011, 28),
        chestCoreMat,
      )
      chestCore.rotation.x = Math.PI / 2 - 0.22
      chestCore.position.set(0, 1.448, 0.118)
      const chestRingMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.9,
        metalness: 0.6,
        roughness: 0.25,
      })
      chestRingMatRef = chestRingMat
      const chestRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.0425, 0.0045, 10, 32),
        chestRingMat,
      )
      chestRing.rotation.x = -0.22
      chestRing.position.set(0, 1.448, 0.121)

      // Eye slit gap verified from vertex sweep: hollow aperture strictly at y=1.765..1.770 between cheek (1.755) and brow (1.780), x=+-0.016..0.054
      const eyeGeo = new THREE.BoxGeometry(0.028, 0.0082, 0.008)
      const eyeL = new THREE.Mesh(eyeGeo, chestCoreMat)
      eyeL.position.set(-0.034, 1.7675, 0.083)
      eyeL.rotation.set(0.04, -0.26, -0.06)
      const eyeR = new THREE.Mesh(eyeGeo, chestCoreMat)
      eyeR.position.set(0.034, 1.7675, 0.083)
      eyeR.rotation.set(0.04, 0.26, 0.06)

      const reactorLight = new THREE.PointLight(0xbae6fd, 0.42, 1.8, 1.9)
      reactorLight.position.set(0, 1.448, 0.28)
      reactorLightRef = reactorLight

      // Machined Silver Shoulder Shackle D-Rings & Seamless Tapered Abdomen Spine Shroud (Zero Spheres, Zero Discontinuity!)
      const darkRubberMat = new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.78 })
      const steelCableMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.28 })
      const darkCableMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.55 })
      const silverBulkheadMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.28 })

      // 4 Sleek Machined Cylindrical Clevis Collars + Interlocking D-Rings seated right on top clavicle plates
      const lugGeo = new THREE.CylinderGeometry(0.011, 0.013, 0.026, 12)
      const shackleGeo = new THREE.TorusGeometry(0.015, 0.0044, 8, 14)
      for (const sx of [-0.162, 0.162]) {
        for (const sz of [-0.034, 0.034]) {
          const lug = new THREE.Mesh(lugGeo, steelCableMat)
          lug.position.set(sx, 1.602, sz)
          const shackle = new THREE.Mesh(shackleGeo, steelCableMat)
          shackle.position.set(sx, 1.622, sz)
          shackle.rotation.y = Math.PI / 2
          markIiSlot.add(lug, shackle)
        }
      }

      // Recessed tapered brushed-silver abdominal bulkhead & central turbine housing flush INSIDE waist seam (ly = 0.94..1.00)
      const innerBulkhead = new THREE.Mesh(
        new THREE.CylinderGeometry(0.112, 0.086, 0.075, 24),
        silverBulkheadMat,
      )
      innerBulkhead.position.set(0, 0.96, 0.005)
      const spineMachinedCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.044, 0.13, 18),
        steelCableMat,
      )
      spineMachinedCore.position.set(0, 0.905, -0.01)
      const spineFlange = new THREE.Mesh(
        new THREE.CylinderGeometry(0.074, 0.074, 0.016, 20),
        steelCableMat,
      )
      spineFlange.position.set(0, 0.935, 0.0)
      markIiSlot.add(innerBulkhead, spineMachinedCore, spineFlange)

      // 26 fine steel-braided & matte-black hydraulic conduit strands fanning cleanly out of the narrow inner core down to turntable bore (ly = -0.275)
      for (let i = 0; i < 26; i++) {
        const ringA = (i / 26) * Math.PI * 2
        const rTop = 0.015 + (i % 4) * 0.018
        const sx = Math.cos(ringA) * rTop
        const sz = Math.sin(ringA) * rTop
        const spread = 0.095 + (i % 5) * 0.044
        const ex = Math.cos(ringA + 0.12) * spread + Math.sin(i * 1.7) * 0.025
        const ez = Math.sin(ringA + 0.12) * spread + Math.cos(i * 1.3) * 0.025
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx, 0.97, sz),
          new THREE.Vector3(sx * 1.05, 0.56, sz * 1.05 + 0.01),
          new THREE.Vector3(ex * 0.72, 0.12, ez * 0.72),
          new THREE.Vector3(ex, -0.28, ez),
        ])
        const mat =
          i % 4 === 0
            ? steelCableMat
            : i % 3 === 0
              ? darkCableMat
              : darkRubberMat
        const rad = i % 4 === 0 ? 0.0085 : 0.0068
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, rad, 7, false), mat)
        tube.castShadow = !options.isMobile
        markIiSlot.add(tube)
      }

      markIiSlot.add(upperArmor, chestCore, chestRing, eyeL, eyeR, reactorLight)

      // 2. Mount Clipped Silver Mark-II Shin/Boot Test Limb onto Machinist Bench under Dum-E
      if (options.benchSuitSlot) {
        options.benchSuitSlot.clear()
        const lowerClipTop = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.92 + 0.56)
        const lowerClipBottom = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(0.92 - 0.02))
        const benchBootMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(0xcbd5e1),
          normalMap: titaniumNorm,
          normalScale: new THREE.Vector2(0.45, 0.45),
          roughnessMap: titaniumRough,
          metalness: 0.78,
          roughness: 0.34,
          clearcoat: 0.24,
          envMapIntensity: 0.85,
          clippingPlanes: [lowerClipTop, lowerClipBottom],
          clipShadows: true,
          side: THREE.DoubleSide,
        })
        lowerArmor.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.material = benchBootMat
            obj.castShadow = !options.isMobile
            obj.receiveShadow = true
          }
        })
        options.benchSuitSlot.add(lowerArmor)
      }

      markIiPending = false
      releaseDracoIfIdle()
      options.onMarkIILoaded?.()
    },
    undefined,
    (err) => {
      markIiPending = false
      releaseDracoIfIdle()
      console.warn('Mark-II GLB load warning:', err)
    },
  )

  // 2. Async Load Real PBR PolyHaven Workshop Props (with lightweight 12-tri proxy colliders — zero high-poly raycasts!)
  const newInteractables: THREE.Object3D[] = []
  const proxyGeo = new THREE.BoxGeometry(1, 1, 1)
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false })
  const tmpBox = new THREE.Box3()
  const tmpSize = new THREE.Vector3()
  const tmpCenter = new THREE.Vector3()

  POLYHAVEN_PROPS.forEach((spec) => {
    gltfLoader.load(
      spec.path,
      (gltf) => {
        if (cancelled) return
        spec.instances.forEach((inst) => {
          const item = normalizeMaxExtent(
            gltf.scene,
            spec.maxExtent,
            inst.rotX ?? 0,
            Boolean(spec.keepSinglePadOnly),
          )
          item.position.set(...inst.pos)
          item.rotation.y = inst.rotY
          item.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.castShadow = true
              child.receiveShadow = true
            }
          })
          propsGroup.add(item)
          if (inst.interactiveId) {
            item.updateMatrixWorld(true)
            tmpBox.setFromObject(item)
            tmpBox.getSize(tmpSize)
            tmpBox.getCenter(tmpCenter)
            const proxy = new THREE.Mesh(proxyGeo, proxyMat)
            proxy.position.copy(tmpCenter)
            proxy.scale.set(
              Math.max(tmpSize.x, 0.14),
              Math.max(tmpSize.y, 0.14),
              Math.max(tmpSize.z, 0.14),
            )
            proxy.userData.interactiveId = inst.interactiveId
            proxy.userData.animTarget = item
            propsGroup.add(proxy)
            newInteractables.push(proxy)
          }
        })

        pendingProps -= 1
        releaseDracoIfIdle()
        if (pendingProps === 0 && newInteractables.length > 0) {
          interactiveMeshes.push(...newInteractables)
          options.onInteractablesAdded?.(newInteractables)
        }
      },
      undefined,
      () => {
        pendingProps -= 1
        releaseDracoIfIdle()
      },
    )
  })

  return {
    propsGroup,
    interactiveMeshes,
    markIiSlot,
    pulseReactor: (boost: number) => {
      const b = Math.max(0, Math.min(1, boost))
      if (reactorLightRef) reactorLightRef.intensity = 0.42 + b * 2.2
      if (chestRingMatRef) chestRingMatRef.emissiveIntensity = 0.9 + b * 2.1
      if (chestCoreMatRef) chestCoreMatRef.color.setRGB(0.87 + b * 0.13, 0.96 + b * 0.04, 1.0)
    },
    dispose: () => {
      cancelled = true
      if (!dracoDisposed) {
        dracoDisposed = true
        dracoLoader.dispose()
      }
      const geos = new Set<THREE.BufferGeometry>()
      const mats = new Set<THREE.Material>()
      const ownTexSet = new Set<THREE.Texture>(ownTextures)
      propsGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry) geos.add(obj.geometry)
          const list = Array.isArray(obj.material) ? obj.material : [obj.material]
          list.forEach((m) => {
            if (!m) return
            mats.add(m)
            Object.values(m).forEach((val) => {
              if (
                val instanceof THREE.Texture &&
                val !== options.sharedMetalNormal &&
                val !== options.sharedMetalRoughness
              ) {
                ownTexSet.add(val)
              }
            })
          })
        }
      })
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      ownTexSet.forEach((t) => t.dispose())
    },
  }
}
