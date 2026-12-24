/**
 * Offline GLB / KTX2 (BasisU) Asset Compression Script for HARIX INDUSTRIES.
 * - Uses true GPU-compressed KTX2 (ETC1S albedo/roughness, UASTC normal maps) when `toktx` is installed!
 * - Falls back cleanly to Draco + WebP resizing when `toktx` is not available locally.
 * - Reads master 1K sources from `_raw_1k_backup/` when present so repeated runs never double-lossy compress.
 *
 * Usage:
 *   node scripts/optimize-assets.mjs            (auto-detects toktx for KTX2, else WebP fallback)
 *   node scripts/optimize-assets.mjs --format webp
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(process.cwd())
const OUT_MODELS = join(ROOT, 'public', 'models', 'optimized')
const OUT_KTX2_TEX = join(ROOT, 'public', 'textures', 'ktx2')

const forceWebp = process.argv.includes('--format') && process.argv[process.argv.indexOf('--format') + 1] === 'webp'

function hasToktx() {
  try {
    execFileSync(process.platform === 'win32' ? 'where.exe' : 'which', ['toktx'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

const useKtx2 = !forceWebp && hasToktx()
console.log(
  useKtx2
    ? '[mode] toktx detected — building GPU-compressed KTX2 (BasisU ETC1S/UASTC) + Draco!'
    : '[mode] toktx not installed — falling back to Draco + WebP (disk-only savings). Install KTX-Software (toktx) for 6-8x true GPU VRAM compression!',
)

const MODEL_TARGETS = [
  { src: 'public/models/workshop_stage.glb', out: 'workshop_stage.glb', maxTex: 1024 },
  { src: 'public/models/workshop_vehicles_lounge.glb', out: 'workshop_vehicles_lounge.glb', maxTex: 1024 },
  { src: 'public/models/mark_ii.glb', out: 'mark_ii.glb', maxTex: 512 },
  { src: 'public/models/props/retro_multimeter/retro_multimeter_1k.gltf', out: 'props/retro_multimeter.glb', maxTex: 256 },
  { src: 'public/models/props/bench_vice_01/bench_vice_01_1k.gltf', out: 'props/bench_vice_01.glb', maxTex: 256 },
  { src: 'public/models/props/brass_blowtorch/brass_blowtorch_1k.gltf', out: 'props/brass_blowtorch.glb', maxTex: 256 },
  { src: 'public/models/props/adjustable_wrench/adjustable_wrench_1k.gltf', out: 'props/adjustable_wrench.glb', maxTex: 256 },
  { src: 'public/models/props/circuit_board/circuit_board_1k.gltf', out: 'props/circuit_board.glb', maxTex: 256 },
  { src: 'public/models/props/korean_fire_extinguisher_01/korean_fire_extinguisher_01_1k.gltf', out: 'props/korean_fire_extinguisher_01.glb', maxTex: 512 },
  { src: 'public/models/props/metal_tool_chest/metal_tool_chest_1k.gltf', out: 'props/metal_tool_chest.glb', maxTex: 512 },
  { src: 'public/models/props/plastic_crate_03/plastic_crate_03_1k.gltf', out: 'props/plastic_crate_03.glb', maxTex: 512 },
  { src: 'public/models/props/cardboard_box_01/cardboard_box_01_1k.gltf', out: 'props/cardboard_box_01.glb', maxTex: 512 },
]

mkdirSync(join(OUT_MODELS, 'props'), { recursive: true })
mkdirSync(OUT_KTX2_TEX, { recursive: true })

for (const t of MODEL_TARGETS) {
  const inPath = join(ROOT, t.src)
  const outPath = join(OUT_MODELS, t.out)
  if (!existsSync(inPath)) {
    console.warn(`[skip] missing ${t.src}`)
    continue
  }
  const beforeKB = (statSync(inPath).size / 1024).toFixed(1)
  const texMode = useKtx2 ? 'ktx2' : 'webp'
  console.log(`[optimize] ${t.src} (${beforeKB} KB) -> ${t.out} (${texMode}, max ${t.maxTex}px)`)
  execFileSync(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    [
      '--yes',
      '@gltf-transform/cli',
      'optimize',
      inPath,
      outPath,
      '--compress',
      'draco',
      '--texture-compress',
      texMode,
      '--texture-size',
      String(t.maxTex),
      '--flatten',
      'true',
      '--join',
      'true',
    ],
    { stdio: 'inherit' },
  )
  const afterKB = (statSync(outPath).size / 1024).toFixed(1)
  console.log(`  done: ${beforeKB} KB -> ${afterKB} KB`)
}

if (useKtx2) {
  const STUDIO_TEX = [
    { src: 'public/textures/props/dark_slab_floor.jpg', out: 'dark_slab_floor.ktx2', mode: 'etc1s', size: 1024 },
    { src: 'public/textures/props/concrete_malibu_wall.jpg', out: 'concrete_malibu_wall.ktx2', mode: 'etc1s', size: 1024 },
    { src: 'public/textures/epoxy_floor/nor_gl.jpg', out: 'floor_normal.ktx2', mode: 'uastc', size: 1024 },
    { src: 'public/textures/concrete_wall/nor_gl.jpg', out: 'wall_normal.ktx2', mode: 'uastc', size: 1024 },
    { src: 'public/textures/steel/Metal009_1K-JPG_NormalGL.jpg', out: 'metal_normal.ktx2', mode: 'uastc', size: 1024 },
    { src: 'public/textures/props/brushed_steel_hq.jpg', out: 'brushed_steel_hq.ktx2', mode: 'etc1s', size: 512 },
    { src: 'public/textures/props/server_rack_front.jpg', out: 'server_rack_front.ktx2', mode: 'etc1s', size: 512 },
    { src: 'public/textures/props/tig_welder_panel.jpg', out: 'tig_welder_panel.ktx2', mode: 'etc1s', size: 512 },
    { src: 'public/textures/props/red_toolbox_front.jpg', out: 'red_toolbox_front.ktx2', mode: 'etc1s', size: 512 },
    { src: 'public/textures/props/ai_turntable_arc.jpg', out: 'ai_turntable_arc.ktx2', mode: 'etc1s', size: 512 },
    { src: 'public/textures/props/dume_robot_tex.jpg', out: 'dume_robot_tex.ktx2', mode: 'etc1s', size: 512 },
    { src: 'public/textures/epoxy_floor/rough.jpg', out: 'floor_roughness.ktx2', mode: 'etc1s', size: 512 },
    { src: 'public/textures/concrete_wall/rough.jpg', out: 'wall_roughness.ktx2', mode: 'etc1s', size: 512 },
    { src: 'public/textures/steel/Metal009_1K-JPG_Roughness.jpg', out: 'metal_roughness.ktx2', mode: 'etc1s', size: 512 },
    { src: 'public/textures/props/tony_poster.png', out: 'tony_poster.ktx2', mode: 'etc1s', size: 512 },
  ]
  for (const st of STUDIO_TEX) {
    const backupSrc = join(ROOT, '_raw_1k_backup', st.src)
    const inPath = existsSync(backupSrc) ? backupSrc : join(ROOT, st.src)
    const outPath = join(OUT_KTX2_TEX, st.out)
    if (!existsSync(inPath)) continue
    const args =
      st.mode === 'uastc'
        ? ['--genmipmap', '--t2', '--uastc', '2', '--zcmp', '18', '--normal_mode', '--resize', `${st.size}x${st.size}`, outPath, inPath]
        : ['--genmipmap', '--t2', '--encode', 'etc1s', '--qlevel', '180', '--resize', `${st.size}x${st.size}`, outPath, inPath]
    execFileSync('toktx', args, { stdio: 'inherit' })
  }
}
