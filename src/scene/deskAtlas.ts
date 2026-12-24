import * as THREE from 'three'
import type { WorkstationData } from '../data/workstations'

export interface DeskScreenTextures {
  textures: THREE.CanvasTexture[]
  dispose: () => void
}

const W = 512
const H = 320

function drawSchematic(ctx: CanvasRenderingContext2D, id: WorkstationData['id']) {
  const cx = 256
  const cy = 166
  ctx.save()
  ctx.strokeStyle = '#38bdf8'
  ctx.fillStyle = '#031520'
  ctx.lineWidth = 1.5

  if (id === 'maker') {
    ctx.strokeStyle = 'rgba(34,211,238,0.35)'
    ctx.beginPath()
    ctx.arc(cx, cy, 48, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#67e8f9'
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const px = cx + Math.cos(a) * 42
      const py = cy + Math.sin(a) * 34
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.stroke()
    ctx.strokeStyle = '#f87171'
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3
      const px = cx + Math.cos(a) * 24
      const py = cy + Math.sin(a) * 20
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.stroke()
  } else if (id === 'reactorgrid') {
    for (let i = 0; i < 5; i++) {
      const y = 112 + i * 24
      const hi = i === 2
      ctx.fillStyle = hi ? 'rgba(220,38,38,0.48)' : 'rgba(6,36,52,0.75)'
      ctx.strokeStyle = hi ? '#f87171' : '#0ea5e9'
      ctx.fillRect(160, y, 192, 16)
      ctx.strokeRect(160, y, 192, 16)
      ctx.fillStyle = hi ? '#fef2f2' : '#cffafe'
      ctx.font = 'bold 9px monospace'
      ctx.fillText(hi ? 'SECCOMP-BPF ACTIVE' : `NS_0${i + 1} // ISOLATED`, 170, y + 11)
    }
  } else if (id === 'jarvis') {
    ctx.strokeStyle = 'rgba(34,211,238,0.42)'
    ctx.strokeRect(204, 114, 104, 98)
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(cx, cy, 34, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(cx, cy, 24, 0.3, Math.PI * 1.4)
    ctx.stroke()
    ctx.fillStyle = 'rgba(165,243,252,0.85)'
    ctx.beginPath()
    ctx.arc(cx, cy, 10, 0, Math.PI * 2)
    ctx.fill()
  } else if (id === 'mark8') {
    ctx.strokeStyle = '#67e8f9'
    ctx.fillStyle = 'rgba(14,74,94,0.42)'
    ctx.fillRect(210, 128, 92, 54)
    ctx.strokeRect(210, 128, 92, 54)
    ctx.fillStyle = '#ecfeff'
    ctx.font = 'bold 12px monospace'
    ctx.textAlign = 'center'
    ctx.fillText('ALU-8B', cx, 154)
    ctx.font = '9px monospace'
    ctx.fillStyle = '#fbbf24'
    ctx.fillText('ACC 0x0C · ZCN', cx, 170)
    ctx.textAlign = 'left'
    ctx.beginPath()
    for (let x = 164; x <= 348; x += 20) {
      const y = ((x / 20) | 0) % 2 === 0 ? 204 : 218
      if (x === 164) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  } else {
    const pts: [number, number, string][] = [
      [cx, cy, '#ef4444'],
      [194, 140, '#67e8f9'],
      [318, 138, '#67e8f9'],
      [204, 196, '#fbbf24'],
      [312, 194, '#67e8f9'],
    ]
    ctx.strokeStyle = 'rgba(56,189,248,0.65)'
    for (let i = 1; i < pts.length; i++) {
      ctx.beginPath()
      ctx.moveTo(pts[0][0], pts[0][1])
      ctx.lineTo(pts[i][0], pts[i][1])
      ctx.stroke()
    }
    for (const [px, py, col] of pts) {
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(px, py, px === cx ? 7 : 5, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

/**
 * Minimalist futuristic Stark-OS glass CanvasTextures (5x 512x320 WebGL, ~3.28 MB total VRAM, zero DOM overhead).
 */
export function createDeskScreenTextures(stations: WorkstationData[]): DeskScreenTextures {
  const textures = stations.map((st, idx) => {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')!

    // Ultra-clean obsidian translucent glass surface
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, 'rgba(6, 22, 34, 0.34)')
    bg.addColorStop(1, 'rgba(2, 10, 18, 0.56)')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // Hairline perimeter frame + crisp corner ticks only (zero heavy grid/box clutter)
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.28)'
    ctx.lineWidth = 1
    ctx.strokeRect(10, 10, W - 20, H - 20)
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.85)'
    ctx.lineWidth = 2
    for (const [cx, cy, dx, dy] of [
      [10, 10, 18, 18],
      [W - 10, 10, -18, 18],
      [10, H - 10, 18, -18],
      [W - 10, H - 10, -18, -18],
    ]) {
      ctx.beginPath()
      ctx.moveTo(cx + dx, cy)
      ctx.lineTo(cx, cy)
      ctx.lineTo(cx, cy + dy)
      ctx.stroke()
    }

    // Minimal top metadata line (no chunky colored bar or red badges)
    ctx.fillStyle = 'rgba(103, 232, 249, 0.72)'
    ctx.font = '500 10px monospace'
    ctx.fillText(`0${idx + 1}  ·  ${st.code}`, 28, 38)
    ctx.textAlign = 'right'
    ctx.fillStyle = 'rgba(110, 231, 183, 0.85)'
    ctx.fillText(`● ${st.badge}`, W - 28, 38)
    ctx.textAlign = 'left'

    // Clean large title + objective line
    ctx.fillStyle = '#f8fafc'
    ctx.font = '600 22px system-ui, -apple-system, sans-serif'
    ctx.fillText(st.shortName, 28, 66)
    ctx.fillStyle = 'rgba(186, 230, 253, 0.78)'
    ctx.font = '400 10.5px system-ui, -apple-system, sans-serif'
    ctx.fillText(st.objective.slice(0, 62), 28, 86)

    ctx.strokeStyle = 'rgba(103, 232, 249, 0.16)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(28, 102)
    ctx.lineTo(W - 28, 102)
    ctx.stroke()

    // Centered clean blueprint schematic with breathing room
    ctx.save()
    ctx.translate(-92, 10)
    drawSchematic(ctx, st.id)
    ctx.restore()

    // Right-side 3 razor-minimal single-line specs (zero box soup)
    st.specs.slice(0, 3).forEach((sp, i) => {
      const sy = 138 + i * 44
      ctx.fillStyle = 'rgba(125, 211, 252, 0.58)'
      ctx.font = '500 9px monospace'
      ctx.fillText(sp.label.toUpperCase().slice(0, 20), 296, sy)
      ctx.fillStyle = 'rgba(248, 250, 252, 0.94)'
      ctx.font = '600 13px monospace'
      ctx.fillText(sp.value.slice(0, 18), 296, sy + 18)
      if (i < 2) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
        ctx.beginPath()
        ctx.moveTo(296, sy + 28)
        ctx.lineTo(W - 28, sy + 28)
        ctx.stroke()
      }
    })

    // Subtle hairline footer accent
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.22)'
    ctx.beginPath()
    ctx.moveTo(28, H - 36)
    ctx.lineTo(W - 28, H - 36)
    ctx.stroke()
    ctx.fillStyle = 'rgba(203, 213, 225, 0.65)'
    ctx.font = '500 9.5px monospace'
    ctx.fillText(st.overviewMetric.slice(0, 36), 28, H - 20)
    ctx.textAlign = 'right'
    ctx.fillStyle = 'rgba(103, 232, 249, 0.85)'
    ctx.fillText(st.id === 'jarvis' ? 'CONSOLE + RESUME PDF →' : 'OPEN CONSOLE →', W - 28, H - 20)
    ctx.textAlign = 'left'

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.generateMipmaps = false
    tex.minFilter = THREE.LinearFilter
    return tex
  })

  return {
    textures,
    dispose: () => {
      textures.forEach((t) => t.dispose())
    },
  }
}
