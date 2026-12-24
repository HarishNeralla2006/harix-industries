import Hls from 'hls.js'
import * as THREE from 'three'

export interface TvChannelMeta {
  index: number
  code: string
  channelId: string
  title: string
  category: string
  streamUrl: string
  isVideoStream: true
}

/**
 * 5 Live 24/7 CORS-Enabled Movies & Entertainment TV Broadcasts sourced from iptv-org Live API.
 */
export const TV_CHANNELS: TvChannelMeta[] = [
  {
    index: 0,
    code: 'CH 01',
    channelId: 'MadeInHollywood.nz',
    title: 'MADE IN HOLLYWOOD · LIVE MOVIES',
    category: 'HOLLYWOOD CINEMA',
    streamUrl: 'https://connection3-ent-nz.samsung.wurl.tv/playlist.m3u8',
    isVideoStream: true,
  },
  {
    index: 1,
    code: 'CH 02',
    channelId: 'MaverickBlackCinema.us',
    title: 'MAVERICK CINEMA · LIVE FILMS',
    category: 'DRAMA / THRILLER MOVIES',
    streamUrl: 'https://maverick-maverick-black-cinema-1-us.roku.wurl.tv/playlist.m3u8',
    isVideoStream: true,
  },
  {
    index: 2,
    code: 'CH 03',
    channelId: 'ARTFLIX.nl',
    title: 'ARTFLIX · CLASSIC MOVIES',
    category: 'MOVIE CLASSICS',
    streamUrl: 'https://amogonetworx-artflix-1-nl.samsung.wurl.tv/playlist.m3u8',
    isVideoStream: true,
  },
  {
    index: 3,
    code: 'CH 04',
    channelId: 'AniplusAsia.sg',
    title: 'ANIPLUS · LIVE ANIME TV',
    category: 'ANIME / ENTERTAINMENT',
    streamUrl: 'https://amg18481-amg18481c1-amgplt0352.playout.now3.amagi.tv/playlist/amg18481-amg18481c1-amgplt0352/playlist.m3u8',
    isVideoStream: true,
  },
  {
    index: 4,
    code: 'CH 05',
    channelId: 'PeopleAreAwesome.fi',
    title: 'PEOPLE ARE AWESOME · LIVE TV',
    category: 'STUNTS & ENTERTAINMENT',
    streamUrl: 'https://jukin-peopleareawesome-2-fi.samsung.wurl.tv/playlist.m3u8',
    isVideoStream: true,
  },
]

export interface InteractiveTvDisplay {
  material: THREE.MeshBasicMaterial
  drawFrame: (channelIdx: number, tSec: number, isVisible?: boolean, dt?: number) => void
  activateLive: (channelIdx?: number) => void
  forceStandby: () => void
  refreshLiveFeeds: () => void
  toggleVideoPlay: () => boolean
  toggleVideoMute: () => boolean
  isVideoMuted: () => boolean
  isVideoPlaying: () => boolean
  isHlsActive: () => boolean
  dispose: () => void
}

export function createInteractiveTvDisplay(isMobile = false): InteractiveTvDisplay {
  const canvas = document.createElement('canvas')
  canvas.width = isMobile ? 640 : 1024
  canvas.height = isMobile ? 360 : 576
  const ctx = canvas.getContext('2d')!
  const w = canvas.width
  const h = canvas.height

  const canvasTex = new THREE.CanvasTexture(canvas)
  canvasTex.colorSpace = THREE.SRGBColorSpace
  canvasTex.minFilter = THREE.LinearFilter

  // Pre-allocated offscreen CRT static noise buffer (Zero per-frame allocation!)
  const staticCanvas = document.createElement('canvas')
  staticCanvas.width = 160
  staticCanvas.height = 90
  const staticCtx = staticCanvas.getContext('2d')!
  const staticImg = staticCtx.createImageData(160, 90)
  const staticPixels = new Uint32Array(staticImg.data.buffer)

  const video = document.createElement('video')
  video.crossOrigin = 'anonymous'
  video.muted = true
  video.playsInline = true
  video.autoplay = true

  let hls: Hls | null = null
  let activeChannelIdx = -1
  let hlsActivated = false
  let visibleAccumSec = 0
  let hiddenAccumSec = 0
  let streamReady = false
  let liveDirectoryCount = 0
  let directoryFetched = false
  let streamStatus = 'STANDBY · Approach Lounge or Click TV'

  video.addEventListener('canplay', () => {
    streamReady = true
    streamStatus = 'ON AIR · LIVE BROADCAST'
  })
  video.addEventListener('playing', () => {
    streamReady = true
    streamStatus = 'ON AIR · LIVE BROADCAST'
  })
  video.addEventListener('waiting', () => {
    streamStatus = 'Buffering Live Feed...'
  })

  const teardownHls = () => {
    if (hls) {
      hls.destroy()
      hls = null
    }
    video.pause()
    video.removeAttribute('src')
    video.load()
    streamReady = false
    hlsActivated = false
    activeChannelIdx = -1
    streamStatus = 'STANDBY · Approach Lounge or Click TV'
  }

  const material = new THREE.MeshBasicMaterial({ map: canvasTex })

  const loadLiveChannel = (channelIdx: number, forceReload = false) => {
    const ch = TV_CHANNELS[channelIdx]
    if (!ch) return
    if (activeChannelIdx === channelIdx && hlsActivated && !forceReload) return

    hlsActivated = true
    activeChannelIdx = channelIdx
    streamReady = false
    streamStatus = `Connecting Live Feed · ${ch.title}...`

    if (!directoryFetched) {
      directoryFetched = true
      void fetch('https://iptv-org.github.io/api/streams.json')
        .then((r) => r.json())
        .then((arr: unknown) => {
          if (Array.isArray(arr)) liveDirectoryCount = arr.length
        })
        .catch(() => {})
    }

    if (hls) {
      hls.destroy()
      hls = null
    }

    if (Hls.isSupported()) {
      // Strictly bounded low-memory HLS settings (~8 MB buffer, no dedicated worker thread!)
      const instance = new Hls({
        enableWorker: false,
        lowLatencyMode: true,
        maxBufferLength: 6,
        maxMaxBufferLength: 10,
        backBufferLength: 0,
        maxBufferSize: 8 * 1000 * 1000,
        xhrSetup: (xhr) => {
          xhr.withCredentials = false
        },
      })
      instance.loadSource(ch.streamUrl)
      instance.attachMedia(video)
      instance.on(Hls.Events.MANIFEST_PARSED, () => {
        streamStatus = 'ON AIR · LIVE STREAM'
        void video.play().catch(() => {
          streamStatus = 'Press Play / SYNC on Remote to Start Broadcast'
        })
      })
      instance.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          streamStatus = 'Signal Interruption — Press Reload on Remote'
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            instance.startLoad()
          }
        }
      })
      hls = instance
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = ch.streamUrl
      void video.play().catch(() => {
        streamStatus = 'Press Play on Remote to Tune Broadcast'
      })
    } else {
      streamStatus = 'HLS Broadcast Requires Modern MSE Browser'
    }
  }

  const bottomGrad = ctx.createLinearGradient(0, h * 0.78, 0, h)
  bottomGrad.addColorStop(0, 'rgba(6, 10, 14, 0)')
  bottomGrad.addColorStop(1, 'rgba(6, 10, 14, 0.85)')

  let lastDraw = 0
  let lastDrawnChannel = -1
  let lastDrawnPaused = false

  const drawFrame = (channelIdx: number, tSec: number, isVisible = true, dt = 0.016) => {
    const idx = ((channelIdx % TV_CHANNELS.length) + TV_CHANNELS.length) % TV_CHANNELS.length
    const ch = TV_CHANNELS[idx]

    // Strict TV-only HLS lifecycle: 0 network / 0 MSE / 0 RAM whenever not looking at or sitting at TV!
    if (isVisible) {
      hiddenAccumSec = 0
      visibleAccumSec += dt
      if (!hlsActivated && visibleAccumSec > 0.4) {
        loadLiveChannel(idx)
      } else if (hlsActivated && activeChannelIdx !== idx) {
        loadLiveChannel(idx)
      }
    } else {
      visibleAccumSec = 0
      if (hlsActivated) {
        hiddenAccumSec += dt
        if (hiddenAccumSec > 1.2) {
          teardownHls()
        }
      }
      if (lastDrawnChannel === idx && !hlsActivated) return
    }

    // In Standby (before first Lounge visit), paint static crisp screen ONCE (0 per-frame churn!)
    if (!hlsActivated && lastDrawnChannel === idx) return

    const pausedState = streamReady && video.paused
    if (pausedState && lastDrawnChannel === idx && lastDrawnPaused) return

    // Throttle CRT snow static to ~14 FPS while buffering, live video at ~25 FPS
    const minInterval = streamReady && video.readyState >= 2 ? 0.04 : 0.072
    if (lastDrawnChannel === idx && tSec - lastDraw < minInterval) return
    lastDraw = tSec
    lastDrawnChannel = idx
    lastDrawnPaused = pausedState

    if (hlsActivated && streamReady && video.readyState >= 2) {
      try {
        ctx.drawImage(video, 0, 0, w, h)
      } catch {
        ctx.fillStyle = '#070a0f'
        ctx.fillRect(0, 0, w, h)
      }
      ctx.fillStyle = bottomGrad
      ctx.fillRect(0, h * 0.78, w, h * 0.22)
    } else if (!hlsActivated) {
      // Sleek zero-memory standby card before user visits Lounge TV
      ctx.fillStyle = '#071018'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)'
      ctx.lineWidth = 3
      ctx.strokeRect(18, 18, w - 36, h - 36)
      ctx.fillStyle = '#e0f2fe'
      ctx.textAlign = 'center'
      ctx.font = `700 ${Math.round(w * 0.04)}px system-ui, sans-serif`
      ctx.fillText('LOUNGE SMART TV · STANDBY', w * 0.5, h * 0.44)
      ctx.fillStyle = '#38bdf8'
      ctx.font = `600 ${Math.round(w * 0.02)}px monospace`
      ctx.fillText('CLICK TV OR SIT ON SOFA TO STREAM LIVE HLS', w * 0.5, h * 0.54)
      ctx.fillStyle = '#94a3b8'
      ctx.font = `500 ${Math.round(w * 0.016)}px monospace`
      ctx.fillText(`READY: ${ch.code} · ${ch.title}`, w * 0.5, h * 0.62)
      ctx.textAlign = 'left'
    } else {
      // Realistic Broadcast TV Static / CRT Snow Noise while buffering live stream
      const len = staticPixels.length
      const tearBandY = ((tSec * 28) | 0) % 90
      for (let p = 0; p < len; p++) {
        const y = (p / 160) | 0
        const inBand = Math.abs(y - tearBandY) < 4
        const luma = inBand
          ? (115 + Math.random() * 140) | 0
          : (18 + Math.random() * 125) | 0
        staticPixels[p] = (255 << 24) | (luma << 16) | (luma << 8) | luma
      }
      staticCtx.putImageData(staticImg, 0, 0)
      ctx.save()
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(staticCanvas, 0, 0, w, h)
      ctx.restore()

      // Subtle CRT scanlines over noise
      ctx.fillStyle = 'rgba(0, 8, 14, 0.34)'
      for (let sy = 0; sy < h; sy += 4) {
        ctx.fillRect(0, sy, w, 1.5)
      }

      // Frosted Tuning OSD Box over Live Snow
      ctx.fillStyle = 'rgba(6, 12, 20, 0.78)'
      ctx.fillRect(w * 0.22, h * 0.38, w * 0.56, h * 0.22)
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)'
      ctx.lineWidth = 2
      ctx.strokeRect(w * 0.22, h * 0.38, w * 0.56, h * 0.22)

      ctx.fillStyle = '#f8fafc'
      ctx.textAlign = 'center'
      ctx.font = `700 ${Math.round(w * 0.028)}px system-ui, sans-serif`
      ctx.fillText(ch.title, w * 0.5, h * 0.475)
      ctx.fillStyle = '#38bdf8'
      ctx.font = `600 ${Math.round(w * 0.017)}px monospace`
      ctx.fillText(streamStatus, w * 0.5, h * 0.545)
      ctx.textAlign = 'left'
    }

    // Live Channel Bug Overlay (Top Left + Red ON AIR dot)
    ctx.fillStyle = 'rgba(9, 13, 20, 0.82)'
    ctx.fillRect(w * 0.03, h * 0.04, w * 0.54, h * 0.082)
    ctx.fillStyle = '#ef4444'
    ctx.beginPath()
    ctx.arc(w * 0.05, h * 0.081, Math.max(5, w * 0.0065), 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f8fafc'
    ctx.font = `700 ${Math.round(w * 0.019)}px monospace`
    ctx.fillText(`LIVE · ${ch.code} · ${ch.title}`, w * 0.068, h * 0.092)

    ctx.fillStyle = '#cbd5e1'
    ctx.font = `500 ${Math.round(w * 0.016)}px monospace`
    const dirLabel =
      liveDirectoryCount > 0
        ? `IPTV-ORG LIVE API (${liveDirectoryCount.toLocaleString()} STREAMS) · ${ch.category}`
        : `LIVE HLS ENTERTAINMENT · ${ch.category}`
    ctx.fillText(
      video.paused ? 'PAUSED · Press Play on Remote' : dirLabel,
      w * 0.035,
      h * 0.945,
    )

    canvasTex.needsUpdate = true
  }

  // Draw crisp zero-RAM standby screen immediately without launching HLS/network
  drawFrame(0, 0, false, 0)

  return {
    material,
    drawFrame,
    activateLive: (channelIdx?: number) => {
      loadLiveChannel(channelIdx ?? Math.max(0, activeChannelIdx), false)
    },
    forceStandby: () => {
      visibleAccumSec = 0
      hiddenAccumSec = 0
      if (hlsActivated) {
        teardownHls()
        lastDrawnChannel = -1
        drawFrame(Math.max(0, activeChannelIdx), 0, false, 0)
      }
    },
    refreshLiveFeeds: () => {
      loadLiveChannel(Math.max(0, activeChannelIdx), true)
    },
    toggleVideoPlay: () => {
      if (!hlsActivated) {
        loadLiveChannel(Math.max(0, activeChannelIdx), false)
        return true
      }
      if (video.paused) {
        void video.play().catch(() => {})
        return true
      }
      video.pause()
      return false
    },
    toggleVideoMute: () => {
      video.muted = !video.muted
      return video.muted
    },
    isVideoMuted: () => video.muted,
    isVideoPlaying: () => hlsActivated && !video.paused,
    isHlsActive: () => hlsActivated,
    dispose: () => {
      teardownHls()
      canvasTex.dispose()
      material.dispose()
    },
  }
}
