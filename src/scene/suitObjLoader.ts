import * as THREE from 'three'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export interface SuitPbrMaps {
  baseColor: THREE.Texture
  roughness: THREE.Texture
  normal: THREE.Texture
  metallic: THREE.Texture
  emissive: THREE.Texture
}

export interface LoadedSuitPair {
  upperGantrySuit: THREE.Group
  benchLowerSuit: THREE.Group
  sourceLabel: string
  dispose: () => void
}

async function loadSuitTextures(): Promise<SuitPbrMaps> {
  const loader = new THREE.TextureLoader()
  const [baseColor, roughness, normal, metallic, emissive] = await Promise.all([
    loader.loadAsync('/models/textures/Octane_default_BaseColor.1001.png'),
    loader.loadAsync('/models/textures/Octane_default_Roughness.1001.png'),
    loader.loadAsync('/models/textures/Octane_default_Normal.1001.png'),
    loader.loadAsync('/models/textures/Octane_default_Metallic.1001.png'),
    loader.loadAsync('/models/textures/Octane_default_Emissive.1001.png'),
  ])
  baseColor.colorSpace = THREE.SRGBColorSpace
  emissive.colorSpace = THREE.SRGBColorSpace

  return { baseColor, roughness, normal, metallic, emissive }
}

/**
 * Normalizes any loaded .obj suit group to 2.0m height with feet grounded at y = 0,
 * preserves embedded smooth vertex normals (never flattening non-indexed OBJ triangles),
 * and assigns cinema-grade clearcoat automotive crimson/gold PBR materials.
 */
function normalizeAndMaterializeSuit(
  rawGroup: THREE.Group,
  maps: SuitPbrMaps | null,
  clippingPlanes: THREE.Plane[],
): THREE.Group {
  const box = new THREE.Box3().setFromObject(rawGroup)
  const size = new THREE.Vector3()
  const center = new THREE.Vector3()
  box.getSize(size)
  box.getCenter(center)

  const targetHeight = 2.0
  const scale = size.y > 0.0001 ? targetHeight / size.y : 1.0

  rawGroup.scale.setScalar(scale)
  rawGroup.position.set(
    -center.x * scale,
    -box.min.y * scale,
    -center.z * scale,
  )

  const mat = maps
    ? new THREE.MeshPhysicalMaterial({
        map: maps.baseColor,
        roughnessMap: maps.roughness,
        normalMap: maps.normal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        metalnessMap: maps.metallic,
        emissiveMap: maps.emissive,
        emissive: new THREE.Color(0xcffafe),
        emissiveIntensity: 1.75,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        metalness: 0.88,
        roughness: 0.22,
        envMapIntensity: 1.45,
        clippingPlanes,
        clipShadows: true,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0x8b1118),
        clearcoat: 1.0,
        clearcoatRoughness: 0.12,
        metalness: 0.88,
        roughness: 0.18,
        envMapIntensity: 1.35,
        clippingPlanes,
        clipShadows: true,
        side: THREE.DoubleSide,
      })

  rawGroup.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (child.geometry) {
        // Never overwrite smooth embedded OBJ `vn` vertex normals with flat face normals!
        if (!child.geometry.attributes.normal) {
          child.geometry = mergeVertices(child.geometry, 1e-4)
          child.geometry.computeVertexNormals()
        }
      }
      child.material = mat
      child.castShadow = true
      child.receiveShadow = true
    }
  })

  const wrapper = new THREE.Group()
  wrapper.add(rawGroup)
  return wrapper
}

/**
 * High-poly sculptural fallback armor chassis rendered before suit.obj finishes streaming
 * (or if a user resets / fails network). Uses LatheGeometry + ExtrudeGeometry + Arc-Reactor.
 */
export function buildSculpturalSuitFallback(
  clippingPlanes: THREE.Plane[],
): THREE.Group {
  const group = new THREE.Group()

  const crimsonMat = new THREE.MeshPhysicalMaterial({
    color: 0x8b1118,
    clearcoat: 1.0,
    clearcoatRoughness: 0.14,
    metalness: 0.88,
    roughness: 0.18,
    clippingPlanes,
    side: THREE.DoubleSide,
  })
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4af37,
    clearcoat: 0.8,
    metalness: 0.92,
    roughness: 0.2,
    clippingPlanes,
    side: THREE.DoubleSide,
  })
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    metalness: 0.85,
    roughness: 0.32,
    clippingPlanes,
  })

  // Torso (waist ~ y = 0.98, shoulders ~ y = 1.62)
  const chestShape = new THREE.Shape()
  chestShape.moveTo(-0.24, 0.98)
  chestShape.quadraticCurveTo(-0.32, 1.38, -0.22, 1.6)
  chestShape.lineTo(0.22, 1.6)
  chestShape.quadraticCurveTo(0.32, 1.38, 0.24, 0.98)
  chestShape.closePath()
  const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 4,
  })
  chestGeo.translate(0, 0, -0.13)
  group.add(new THREE.Mesh(chestGeo, crimsonMat))

  // Helmet & Gold Faceplate
  const helm = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.05, 1.64),
        new THREE.Vector2(0.115, 1.72),
        new THREE.Vector2(0.125, 1.85),
        new THREE.Vector2(0.08, 1.96),
        new THREE.Vector2(0.0, 1.99),
      ],
      20,
    ),
    crimsonMat,
  )
  group.add(helm)

  // Glowing Cyan Arc-Reactor Core
  const arcCore = new THREE.Mesh(
    new THREE.CircleGeometry(0.068, 24),
    new THREE.MeshStandardMaterial({
      color: 0x88eeff,
      emissive: 0x22d3ee,
      emissiveIntensity: 3.2,
      clippingPlanes,
    }),
  )
  arcCore.position.set(0, 1.42, 0.185)
  group.add(arcCore)

  // Arms & Legs (Lathe/Cylinder contoured segments)
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 14), crimsonMat)
    shoulder.position.set(side * 0.32, 1.54, 0)
    const bicep = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.062, 0.34, 16),
      goldMat,
    )
    bicep.position.set(side * 0.36, 1.3, 0)
    bicep.rotation.z = side * 0.12
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.066, 0.052, 0.36, 16),
      crimsonMat,
    )
    forearm.position.set(side * 0.41, 0.98, 0.05)
    forearm.rotation.set(-0.2, 0, side * 0.08)

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.078, 0.46, 16),
      crimsonMat,
    )
    thigh.position.set(side * 0.14, 0.72, 0)
    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.065, 0.48, 16),
      crimsonMat,
    )
    shin.position.set(side * 0.15, 0.28, 0)
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), goldMat)
    knee.position.set(side * 0.145, 0.5, 0.02)
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.24), gunmetalMat)
    boot.position.set(side * 0.15, 0.05, 0.04)

    group.add(shoulder, bicep, forearm, thigh, shin, knee, boot)
  }

  return group
}

/**
 * Loads an .obj suit (from /models/suit.obj or user-uploaded File) and slices it into:
 * 1) Suspended Upper Torso/Arms for ExoskeletonGantry (clipped below waist)
 * 2) Workbench Lower Limb / Boot assembly for MachinistBench
 */
export async function loadAndSliceSuitObj(options: {
  url?: string
  fileText?: string
  gantryBaseWorldY: number
  benchLimbWorldY: number
  useDefaultTextures: boolean
}): Promise<LoadedSuitPair> {
  const loader = new OBJLoader()
  let parsed: THREE.Group

  if (options.fileText) {
    parsed = loader.parse(options.fileText)
  } else if (options.url && options.url.endsWith('.obj')) {
    parsed = await loader.loadAsync(options.url)
  } else {
    const draco = new DRACOLoader()
    draco.setDecoderPath('/draco/')
    const gltfLoader = new GLTFLoader()
    gltfLoader.setDRACOLoader(draco)
    try {
      const gltf = await gltfLoader.loadAsync(options.url ?? '/models/suit.glb')
      parsed = gltf.scene
    } finally {
      draco.dispose()
    }
  }

  const maps = options.useDefaultTextures ? await loadSuitTextures() : null

  // Station 1: Upper Torso & Arms clipped horizontally at waist (y = gantryBaseWorldY + 0.96)
  const upperClipPlane = new THREE.Plane(
    new THREE.Vector3(0, 1, 0),
    -(options.gantryBaseWorldY + 0.96),
  )
  const upperGantrySuit = normalizeAndMaterializeSuit(
    parsed.clone(true),
    maps,
    [upperClipPlane],
  )

  // Station 2: Lower Boot/Shin Test Rig clipped above knee (y <= benchLimbWorldY + 0.52)
  const lowerClipTop = new THREE.Plane(
    new THREE.Vector3(0, -1, 0),
    options.benchLimbWorldY + 0.54,
  )
  const lowerClipBottom = new THREE.Plane(
    new THREE.Vector3(0, 1, 0),
    -(options.benchLimbWorldY - 0.04),
  )
  const benchLowerSuit = normalizeAndMaterializeSuit(
    parsed.clone(true),
    maps,
    [lowerClipTop, lowerClipBottom],
  )

  return {
    upperGantrySuit,
    benchLowerSuit,
    sourceLabel: options.fileText ? 'CUSTOM .OBJ LOADED' : 'MARK-VII .OBJ ACTIVE',
    dispose: () => {
      if (maps) {
        Object.values(maps).forEach((t) => t.dispose())
      }
      ;[upperGantrySuit, benchLowerSuit].forEach((root) => {
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose()
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose())
            } else {
              obj.material?.dispose()
            }
          }
        })
      })
    },
  }
}
