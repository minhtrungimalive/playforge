/**
 * Puts a sculpted GLB (sculpt.py) on a character that is moved by plain THREE.Groups.
 * The groups act as bones, so hand-written run, idle and hit animations keep working.
 * If a file fails to load, the old body stays.
 *
 *   const sculpt = await loadSculpt('/characters/fox.glb')
 *   if (sculpt) wear(sculpt, { root, joints: { body, head, armL, foreL, ... }, faceMaterial, hide: [oldBody] })
 */
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

/** Arms are sculpted this far from the body (rad) so the armpit is open; must match sculpt.py. */
const BIND_ARM_Z = 0.6

export type JointName = 'body' | 'head' | 'armL' | 'foreL' | 'armR' | 'foreR' | 'legL' | 'shinL' | 'legR' | 'shinR' | 'prop'
export interface Sculpt { meshes: THREE.SkinnedMesh[]; bones: string[] }
export interface Wearer {
  root: THREE.Object3D
  /** Your rig's groups. A missing joint falls back to `body`. */
  joints: Partial<Record<JointName, THREE.Object3D>> & { body: THREE.Object3D }
  /** Your own material for the face, with a canvas texture (flipY as usual). */
  faceMaterial: THREE.Material
  /** Colours for white parts whose field used tint = 'main' or 'sub'. */
  tint?: { main: number; sub: number }
  /** Old parts to hide. */
  hide?: THREE.Object3D[]
}

export async function loadSculpt(url: string): Promise<Sculpt | undefined> {
  try {
    const gltf = await new GLTFLoader().loadAsync(url)
    const meshes: THREE.SkinnedMesh[] = []
    gltf.scene.traverse(o => { if (o instanceof THREE.SkinnedMesh) meshes.push(o) })
    return meshes.length ? { meshes, bones: meshes[0].skeleton.bones.map(b => b.name) } : undefined
  } catch {
    return undefined
  }
}

/**
 * Inverse of each joint's matrix in the sculpting pose, relative to the root.
 * These numbers are the joint positions used by sculpt.py. If your rig differs, change both.
 */
function bindInverses(): Map<string, THREE.Matrix4> {
  const t = (x: number, y: number, z = 0, rz = 0) => new THREE.Matrix4().makeRotationZ(rz).setPosition(x, y, z)
  const out = new Map<string, THREE.Matrix4>([['body', t(0, 0)], ['head', t(0, 0.55)], ['prop', t(0, 0)]])
  for (const [s, d] of [['L', -1], ['R', 1]] as const) {
    const arm = t(d * 0.268, 0.458, 0, d * BIND_ARM_Z)
    out.set(`arm${s}`, arm)
    out.set(`fore${s}`, arm.clone().multiply(t(0, -0.102)))
    const leg = t(d * 0.118, 0.21)
    out.set(`leg${s}`, leg)
    out.set(`shin${s}`, leg.clone().multiply(t(0, -0.088)))
  }
  for (const m of out.values()) m.invert()
  return out
}

export function wear(sculpt: Sculpt, w: Wearer): THREE.SkinnedMesh[] {
  for (const o of w.hide ?? []) o.visible = false
  const inv = bindInverses()
  // A skeleton only reads world matrices, so ordinary groups work as bones.
  const bones = sculpt.bones.map(n => (w.joints[n as JointName] ?? w.joints.body) as THREE.Bone)
  const skeleton = new THREE.Skeleton(bones, sculpt.bones.map(n => (inv.get(n) ?? new THREE.Matrix4()).clone()))
  return sculpt.meshes.map(src => {
    const from = src.material as THREE.MeshStandardMaterial
    let mat = w.faceMaterial
    if (from.name !== 'Face') {
      const own = from.clone()
      own.metalness = 0
      own.metalnessMap = null
      if (w.tint && from.name === 'TintMain') own.color.set(w.tint.main)
      if (w.tint && from.name === 'TintSub') own.color.set(w.tint.sub)
      mat = own
    }
    const m = new THREE.SkinnedMesh(src.geometry, mat)
    m.castShadow = true
    m.receiveShadow = mat !== w.faceMaterial
    m.frustumCulled = false
    m.bind(skeleton, new THREE.Matrix4())
    w.root.add(m)
    return m
  })
}

let ringTexture: THREE.CanvasTexture | undefined
/** Glow ring for the ground: strongest at `radius`, fading both ways, nothing in the middle. */
export function softRing(color: number, radius: number, opacity = 1) {
  if (!ringTexture) {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const ctx = c.getContext('2d')!
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    for (let i = 0; i <= 40; i++) {
      const r = i / 40
      const a = r >= 1 ? 0 : Math.exp(-(((r - 0.7) / 0.125) ** 2))
      g.addColorStop(r, `rgba(255,255,255,${a < 0.01 ? 0 : a.toFixed(3)})`)
    }
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
    ringTexture = new THREE.CanvasTexture(c)
  }
  const outer = radius / 0.7
  const geo = new THREE.RingGeometry(outer * 0.35, outer, 48)
  geo.rotateX(-Math.PI / 2)
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, map: ringTexture, transparent: true, opacity, depthWrite: false }))
}
