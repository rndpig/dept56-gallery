import { SparkRenderer, SplatFileType, SplatMesh } from '@sparkjsdev/spark'
import { CatmullRomCurve3, Color, type Curve, LineCurve3, PerspectiveCamera, Scene as World, Vector3, WebGLRenderer } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import stops from './flight.json'
import data from './village.json'
import type { VillagePiece } from './Village'

/** Where to look and where to stand, in metres. +x is north (the window wall), +y is up, +z is east. */
export type View = { pos: number[]; from: number[]; wide?: boolean; tall?: number[] }
export type Scene = { fly: (v: View) => void; tour: (done: () => void) => void; stop: () => void; mark: (p: VillagePiece | null) => void; close: () => void }

const vec = (a: number[]) => new Vector3(a[0], a[1], a[2])
const [low, high] = data.bounds.map(vec)

async function download(url: string, progress: (f: number) => void) {
  const res = await fetch(url)
  if (!res.ok || !res.body) throw new Error(`model: ${res.status}`)
  const total = Number(res.headers.get('content-length')) || 1
  const parts: Uint8Array[] = []
  let got = 0
  for (const reader = res.body.getReader(); ; ) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    progress(Math.min(0.99, (got += value.length) / total))
  }
  return new Uint8Array(await new Blob(parts as BlobPart[]).arrayBuffer())
}

export async function openScene(
  canvas: HTMLCanvasElement,
  pin: HTMLElement,
  pieces: VillagePiece[],
  start: View,
  on: { progress: (f: number) => void; pick: (p: VillagePiece | null) => void; closeUp: () => void },
): Promise<Scene> {
  // Everyone starts with the light model. Computers then swap in the full one, which is too much for a phone.
  const phone = window.matchMedia('(pointer: coarse)').matches
  const model = async (url: string, lod: boolean, progress: (f: number) => void) => {
    const mesh = new SplatMesh({ fileBytes: await download(url, progress), fileType: SplatFileType.PCSOGSZIP, lod })
    await mesh.initialized
    return mesh
  }
  let splats = await model(data.phoneModel, false, on.progress)

  const renderer = new WebGLRenderer({ canvas, antialias: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone ? 1.5 : 2))
  const world = new World()
  world.background = new Color(0x0b1430)
  world.add(new SparkRenderer({ renderer }), splats)
  const camera = new PerspectiveCamera(55, 1, 0.02, 60)
  const controls = new OrbitControls(camera, canvas)
  Object.assign(controls, { enableDamping: true, minDistance: 0.25, maxDistance: 9, minPolarAngle: 0.15, maxPolarAngle: 1.62, zoomToCursor: true })

  type Flight = { path: Curve<Vector3>; look: Curve<Vector3>; pace: (t: number) => number; began: number; ms: number; done?: () => void }
  let flight: Flight | null = null
  const land = () => {
    const done = flight?.done
    flight = null
    done?.()
  }
  let marked: Vector3 | null = null
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const seen = new Vector3()

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = w < h ? 70 : 55
    camera.updateProjectionMatrix()
  }
  const watcher = new ResizeObserver(resize)
  watcher.observe(canvas)
  resize()

  /** Where to stand for a view. A tall screen is narrow, so whole areas need a step back to fit. */
  const standing = (v: View) => {
    const at = vec(v.pos)
    if (v.tall && camera.aspect < 1) return vec(v.tall)
    return at.clone().add(vec(v.from).sub(at).multiplyScalar(v.wide ? Math.min(1.9, Math.max(1, 1.2 / camera.aspect)) : 1))
  }
  camera.position.copy(standing(start))
  controls.target.copy(vec(start.pos))

  /** Screen position of a point, or null when it is behind the camera. */
  const toScreen = (p: Vector3) => {
    seen.copy(p).project(camera)
    return seen.z > 1 ? null : { x: ((seen.x + 1) / 2) * canvas.clientWidth, y: ((1 - seen.y) / 2) * canvas.clientHeight }
  }

  renderer.setAnimationLoop((now) => {
    if (flight) {
      const t = Math.min(1, (now - flight.began) / flight.ms)
      const along = flight.pace(t)
      flight.path.getPoint(along, camera.position)
      flight.look.getPoint(along, controls.target)
      if (t === 1) land()
    }
    controls.target.clamp(low, high)
    controls.update()
    renderer.render(world, camera)
    const at = marked && toScreen(marked)
    pin.style.display = at ? '' : 'none'
    if (at) pin.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`
  })

  // Zooming in on the marked piece asks for its details, once per piece. It waits until the fingers lift or the
  // wheel rests, because a popup in the middle of a pinch would leave the controls holding a lost finger.
  const reach = () => (marked ? camera.position.distanceTo(marked) : Infinity)
  let zoomFrom: number | null = null
  let shown = false
  let rest = 0
  const zoomEnds = () => {
    const began = zoomFrom
    zoomFrom = null
    if (began === null || shown || reach() > 0.45 || reach() > began - 0.02) return
    shown = true
    on.closeUp()
  }

  // A tap picks the closest piece under the finger. A drag or a pinch does not.
  let down = { x: 0, y: 0 }
  const fingers = new Set<number>()
  let pinched = false
  let flying = false
  const onDown = (e: PointerEvent) => {
    if (!fingers.size) pinched = false
    fingers.add(e.pointerId)
    if (fingers.size > 1) {
      pinched = true
      zoomFrom ??= reach()
    }
    down = { x: e.clientX, y: e.clientY }
    flying = !!flight?.done
    land()
  }
  const onUp = (e: PointerEvent) => {
    fingers.delete(e.pointerId)
    if (!fingers.size && zoomFrom !== null) window.setTimeout(zoomEnds, 100)
    if (flying || pinched || e.type === 'pointercancel') return
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return
    const box = canvas.getBoundingClientRect()
    const near = pieces
      .map((p) => {
        const spot = vec(p.pos)
        const at = toScreen(spot)
        const distance = spot.distanceTo(camera.position)
        const size = Math.max(22, (0.07 / distance) * (canvas.clientHeight / 2 / Math.tan((camera.fov * Math.PI) / 360)))
        return { p, distance, off: at ? Math.hypot(at.x - e.clientX + box.left, at.y - e.clientY + box.top) / size : 9 }
      })
      .filter((c) => c.off < 1)
      .sort((a, b) => a.off + a.distance - (b.off + b.distance))
    on.pick(near[0]?.p ?? null)
  }
  const onWheel = () => {
    land()
    zoomFrom ??= reach()
    window.clearTimeout(rest)
    rest = window.setTimeout(zoomEnds, 300)
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onUp)
  canvas.addEventListener('wheel', onWheel, { passive: true })

  let closed = false
  if (!phone) {
    model(data.fullModel, true, () => {})
      .then((full) => {
        if (closed) return full.dispose()
        world.add(full)
        world.remove(splats)
        splats.dispose()
        splats = full
      })
      .catch((e) => console.warn('Staying with the light model.', e))
  }

  return {
    fly(v) {
      land()
      const a = camera.position.clone()
      const b = standing(v)
      const far = a.distanceTo(b)
      // Rise over the rooftops on the way, so the camera never flies through a house.
      const middle = a.clone().lerp(b, 0.5).setY(Math.max(a.y, b.y) + far * 0.18)
      flight = { path: new CatmullRomCurve3([a, middle, b]), look: new LineCurve3(controls.target.clone(), vec(v.pos)), pace: (t) => t * t * (3 - 2 * t), began: performance.now(), ms: still ? 1 : 900 + far * 450 }
    },
    tour(done) {
      land()
      let route: { from: Vector3; pos: Vector3 }[] = stops.map((s) => ({ from: vec(s.from), pos: vec(s.pos) }))
      if (camera.aspect < 1) {
        // Held upright, the last climb ends where the whole village fits the screen.
        const end = { from: standing(data.areas[0]), pos: vec(data.areas[0].pos) }
        route = route.slice(0, -2)
        const { from, pos } = route[route.length - 1]
        route.push({ from: from.clone().lerp(end.from, 0.45), pos: pos.clone().lerp(end.pos, 0.6) }, end)
      }
      // Even pace, slowing down over the last eighth.
      const cruise = 0.875
      const speed = 2 / (1 + cruise)
      const pace = (t: number) => (t < cruise ? speed * t : 1 - (speed * (1 - t) ** 2) / (2 * (1 - cruise)))
      const curve = (key: 'from' | 'pos') => new CatmullRomCurve3(route.map((r) => r[key]), false, 'catmullrom')
      flight = { path: curve('from'), look: curve('pos'), pace, began: performance.now(), ms: (route.length - 1) * 2200, done }
    },
    stop: land,
    mark(p) {
      marked = p && vec(p.pos)
      shown = !p?.description
    },
    close() {
      closed = true
      renderer.setAnimationLoop(null)
      watcher.disconnect()
      controls.dispose()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      window.clearTimeout(rest)
      canvas.removeEventListener('wheel', onWheel)
      splats.dispose()
      renderer.dispose()
    },
  }
}
