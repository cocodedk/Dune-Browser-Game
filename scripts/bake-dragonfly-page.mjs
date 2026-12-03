// scripts/bake-dragonfly-page.mjs
// The in-browser half of the Dragonfly bake (scripts/bake-dragonfly.mjs).
// Each function runs inside the ornithopter shop page through page.evaluate,
// so it must be self-contained: everything it needs comes in through `opts`.

/**
 * Render the shop's ornithopter at every heading and wing frame, shrink each
 * render to one sprite frame, snap its colours to the palette and pack the
 * frames into one sheet. Returns the sheet and a scaled-up contact sheet as
 * PNG data URLs, plus each frame's opaque-pixel count and pixels for checks.
 */
export async function bakeInPage(opts) {
  const { headings, wingFrames, frame, supersample, margin, elevationDeg, tokens, contact, coverage } = opts
  const deps = performance.getEntriesByType('resource').map(e => e.name)
  const threeUrl = deps.find(n => /\/deps\/three\.js/.test(n))
  if (!threeUrl) throw new Error('the shop page has not loaded three')
  const THREE = await import(threeUrl)
  const { createOrnithopter } = await import('/src/model/Ornithopter.ts')

  const big = frame * supersample
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(big, big, false)
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = opts.exposure

  const scene = new THREE.Scene()
  const sun = new THREE.DirectionalLight(opts.sunColor, opts.sunIntensity)
  sun.position.set(...opts.sunDirection)
  scene.add(sun)
  scene.add(new THREE.HemisphereLight(opts.skyColor, opts.groundColor, opts.hemiIntensity))

  const craft = createOrnithopter()
  const root = craft.root
  scene.add(root)
  craft.update({ beatPhase: 0, beatAmplitude: 1, foldProgress: 0 })
  root.updateMatrixWorld(true)
  // Wide enough for the craft at any heading: the half-diagonal of its plan.
  const size = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3())
  const radius = Math.hypot(size.x, size.z) / 2
  const half = (radius * frame) / (frame - 2 * margin)
  const camera = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, radius * 8)
  const el = (elevationDeg * Math.PI) / 180
  // Camera to the south (+Z), so the top of the screen is north (-Z), where the nose points at heading 0.
  camera.position.set(0, Math.sin(el) * radius * 4, Math.cos(el) * radius * 4)
  camera.lookAt(0, 0, 0)

  const rgb = tokens.map(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)))
  const nearest = (r, g, b) => {
    let best = 0
    let bestD = Infinity
    rgb.forEach(([tr, tg, tb], i) => {
      const d = (r - tr) ** 2 + (g - tg) ** 2 + (b - tb) ** 2
      if (d < bestD) { bestD = d; best = i }
    })
    return rgb[best]
  }
  const outline = rgb[opts.outlineToken]
  const accent = [1, 3, 5].map(i => parseInt(opts.accent.slice(i, i + 2), 16))
  // The cabin glazing (canopy and flank panes, see the shop's main.ts) marks the nose, so a heading reads which way it flies.
  const glass = []
  root.traverse(o => {
    const mats = [o.material].flat().filter(Boolean)
    if (o.isMesh && mats.some(m => m.transparent && (m.opacity ?? 1) < opts.glassOpacity)) glass.push(o)
  })
  if (!glass.length) throw new Error('the craft has no canopy glazing to mark the nose')
  const glassMask = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  const hullMask = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide })
  const shoot = () => {
    renderer.render(scene, camera)
    grabCtx.clearRect(0, 0, big, big)
    grabCtx.drawImage(renderer.domElement, 0, 0)
    return grabCtx.getImageData(0, 0, big, big).data
  }
  // Glass white, everything else black, all opaque: the red channel is the glazing you can see.
  const glassOnly = () => {
    const saved = new Map()
    root.traverse(o => { if (o.isMesh) { saved.set(o, o.material); o.material = glass.includes(o) ? glassMask : hullMask } })
    const data = shoot()
    for (const [o, m] of saved) o.material = m
    return data
  }

  const grab = document.createElement('canvas')
  grab.width = grab.height = big
  const grabCtx = grab.getContext('2d', { willReadFrequently: true })
  const sheet = document.createElement('canvas')
  sheet.width = frame * wingFrames
  sheet.height = frame * headings.length
  const sheetCtx = sheet.getContext('2d')
  const frames = []

  headings.forEach((heading, row) => {
    root.rotation.set(0, (-heading.deg * Math.PI) / 180, 0)
    for (let col = 0; col < wingFrames; col++) {
      craft.update({ beatPhase: (col / wingFrames) * Math.PI * 2, beatAmplitude: 1, foldProgress: 0 })
      root.updateMatrixWorld(true)
      const src = shoot()
      const mask = glassOnly()
      const out = new ImageData(frame, frame)
      const solid = new Uint8Array(frame * frame)
      // Box-filter each supersample block; a pixel is solid when its mean alpha reaches `coverage`.
      for (let y = 0; y < frame; y++) for (let x = 0; x < frame; x++) {
        let a = 0, r = 0, g = 0, b = 0, m = 0
        for (let sy = 0; sy < supersample; sy++) for (let sx = 0; sx < supersample; sx++) {
          const i = ((y * supersample + sy) * big + x * supersample + sx) * 4
          const w = src[i + 3]
          a += w; r += src[i] * w; g += src[i + 1] * w; b += src[i + 2] * w; m += mask[i]
        }
        const samples = supersample * supersample
        if (a / samples < coverage) continue
        const [qr, qg, qb] = m / samples >= coverage ? accent : nearest(r / a, g / a, b / a)
        const o = (y * frame + x) * 4
        out.data.set([qr, qg, qb, 255], o)
        solid[y * frame + x] = 1
      }
      // A one-pixel outline round the silhouette, as the art spec asks.
      for (let y = 0; y < frame; y++) for (let x = 0; x < frame; x++) {
        if (solid[y * frame + x]) continue
        const touches = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const nx = x + dx, ny = y + dy
          return nx >= 0 && ny >= 0 && nx < frame && ny < frame && solid[ny * frame + nx] === 1
        })
        if (touches) out.data.set([...outline, 255], (y * frame + x) * 4)
      }
      sheetCtx.putImageData(out, col * frame, row * frame)
      frames.push({ heading: heading.id, wing: col, x: col * frame, y: row * frame, opaque: solid.reduce((s, v) => s + v, 0) })
    }
  })
  renderer.dispose()

  const contactSheet = document.createElement('canvas')
  const step = frame * contact.scale + contact.gap
  contactSheet.width = wingFrames * step + contact.gap
  contactSheet.height = headings.length * step + contact.gap
  const c = contactSheet.getContext('2d')
  c.imageSmoothingEnabled = false
  c.fillStyle = contact.backdrop
  c.fillRect(0, 0, contactSheet.width, contactSheet.height)
  for (const f of frames) {
    c.drawImage(sheet, f.x, f.y, frame, frame,
      contact.gap + (f.x / frame) * step, contact.gap + (f.y / frame) * step, frame * contact.scale, frame * contact.scale)
  }
  return { sheet: sheet.toDataURL('image/png'), contact: contactSheet.toDataURL('image/png'), frames }
}

/**
 * Decode the written sheet again and report what breaks the rules: pixels
 * that are neither fully clear nor fully opaque, opaque pixels off the
 * palette, and frames identical to another frame.
 */
export async function verifyInPage({ dataUrl, tokens, frame, wingFrames }) {
  const img = new Image()
  img.src = dataUrl
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, img.width, img.height).data
  const allowed = new Set(tokens.map(t => t.toLowerCase()))
  const hex = i => '#' + [0, 1, 2].map(k => data[i + k].toString(16).padStart(2, '0')).join('')
  let partial = 0, offPalette = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] !== 0 && data[i + 3] !== 255) partial++
    else if (data[i + 3] === 255 && !allowed.has(hex(i))) offPalette++
  }
  const cells = []
  for (let y = 0; y < img.height; y += frame) {
    for (let x = 0; x < img.width; x += frame) cells.push(ctx.getImageData(x, y, frame, frame).data.join(','))
  }
  const duplicates = cells.length - new Set(cells).size
  return { width: img.width, height: img.height, partial, offPalette, duplicates, columns: img.width / frame === wingFrames }
}
