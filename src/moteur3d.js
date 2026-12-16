/* Moteur 3D du Studio Jeemko Lab (three.js) : modèles paramétriques, texte en relief,
   logo SVG en relief, import STL, rotation, zoom et sélection d'une partie au clic.
   Repris et adapté du prototype PERSONNALIZE fourni par l'équipe. */
import * as THREE from 'three'
import GLYPHES from './glyphes.json'

export const MODELES_3D = {
  'support-tel': 'stand', 'porte-cles': 'key', 'etiquette-bagage': 'plate', aimant: 'aimant',
  'marque-page': 'marque', arche: 'arche', chiffre: 'chiffre', topper: 'topper', pot: 'pot', 'porte-cles-coeur': 'key',
  // Objets des packs (V1 améliorée)
  'pot-ondule': 'pot', 'pot-stylos-fleuri': 'pot', 'boule-noel': 'boule', 'etoile-cime': 'etoile', flocon: 'flocon', 'couronne-noel': 'couronne',
  'etiquette-cadeau': 'key', 'marque-place': 'plate', 'plaque-porte': 'plate', 'centre-table-noel': 'plate', 'carte-message': 'plate', 'numero-table': 'chiffre',
}
export const caracteresOk = (c) => c === ' ' || !!GLYPHES.bric.g[c]
const CFG = { plateau: [220, 220, 250], pla: 1.24, remplissage: 0.28, grammesParHeure: 14 }

/* ---------- Géométries de base ---------- */
function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s
}
function archShape(w, h) { const R = w / 2, cy = h - R, s = new THREE.Shape(); s.moveTo(-R, 0); s.lineTo(-R, cy); s.absarc(0, cy, R, Math.PI, 0, true); s.lineTo(R, 0); s.lineTo(-R, 0); return s }
function archU(w, h, t) {
  const R = w / 2, cy = h - R, r = R - t, s = new THREE.Shape()
  s.moveTo(-R, 0); s.lineTo(-R, cy); s.absarc(0, cy, R, Math.PI, 0, true); s.lineTo(R, 0); s.lineTo(r, 0); s.lineTo(r, cy)
  s.absarc(0, cy, r, 0, Math.PI, false); s.lineTo(-r, 0); s.lineTo(-R, 0); return s
}
const extr = (shape, depth, bev) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: !!bev, bevelSize: bev || 0, bevelThickness: bev || 0, bevelSegments: 2, curveSegments: 20 })

/* ---------- Texte : contours de police -> relief ---------- */
function parsePath(d, sp, ox, k) {
  const t = d.match(/[MLHVQCZ]|-?\d+(?:\.\d+)?/g) || []; let i = 0, cx = 0, cy = 0
  const X = (v) => ox + v * k, Y = (v) => v * k
  let dernier = 'M'
  while (i < t.length) {
    let c = t[i]
    if (/[MLHVQCZ]/.test(c)) i++
    else c = dernier === 'M' ? 'L' : dernier === 'Z' ? 'L' : dernier // coordonnées implicites : on répète la commande
    dernier = c
    if (c === 'M') { cx = +t[i++]; cy = +t[i++]; sp.moveTo(X(cx), Y(cy)) }
    else if (c === 'L') { cx = +t[i++]; cy = +t[i++]; sp.lineTo(X(cx), Y(cy)) }
    else if (c === 'H') { cx = +t[i++]; sp.lineTo(X(cx), Y(cy)) }
    else if (c === 'V') { cy = +t[i++]; sp.lineTo(X(cx), Y(cy)) }
    else if (c === 'Q') { const a = +t[i++], b = +t[i++]; cx = +t[i++]; cy = +t[i++]; sp.quadraticCurveTo(X(a), Y(b), X(cx), Y(cy)) }
    else if (c === 'C') { const a = +t[i++], b = +t[i++], e = +t[i++], f = +t[i++]; cx = +t[i++]; cy = +t[i++]; sp.bezierCurveTo(X(a), Y(b), X(e), Y(f), X(cx), Y(cy)) }
  }
}
function texteGeo(str, police, maxW, hauteur, profondeur) {
  const F = GLYPHES[police] || GLYPHES.bric
  const chars = [...str.toUpperCase()].filter((ch) => ch === ' ' || F.g[ch])
  if (!chars.some((c) => c !== ' ')) return null
  const track = F.upm * 0.03; let total = 0
  chars.forEach((ch) => { total += (ch === ' ' ? F.space : F.g[ch][0]) + track }); total -= track
  const k = Math.min(hauteur / F.cap, maxW / total)
  let ox = 0, shapes = []
  chars.forEach((ch) => {
    if (ch !== ' ') { const p = new THREE.ShapePath(); parsePath(F.g[ch][1], p, ox * k, k); shapes = shapes.concat(p.toShapes(false)) }
    ox += (ch === ' ' ? F.space : F.g[ch][0]) + track
  })
  const g = extr(shapes, profondeur, 0)
  g.translate(-total * k / 2, -F.cap * k / 2, 0)
  return g
}

/* ---------- Logo SVG -> contours -> relief ---------- */
function inPoly(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c } return c }
function aire(p) { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(a / 2) }
export function svgVersContours(texte) {
  const doc = new DOMParser().parseFromString(texte, 'image/svg+xml')
  const svg = doc.querySelector('svg'); if (!svg || doc.querySelector('parsererror')) throw new Error('Ce fichier n’est pas un SVG lisible.')
  const hote = document.createElement('div'); hote.style.cssText = 'position:absolute;left:-9999px;top:0;width:10px;height:10px;overflow:hidden'
  const vivant = document.importNode(svg, true); vivant.querySelectorAll('script,foreignObject,image').forEach((n) => n.remove()); hote.appendChild(vivant); document.body.appendChild(hote)
  const out = []
  try {
    vivant.querySelectorAll('path,rect,circle,ellipse,polygon').forEach((el) => {
      if (el.getAttribute('fill') === 'none' && el.getAttribute('stroke')) return
      let len = 0; try { len = el.getTotalLength() } catch { return }
      if (!len || !isFinite(len)) return
      const N = Math.min(900, Math.max(48, Math.round(len / 0.6))), pas = len / N
      let cur = [], prev = null
      for (let i = 0; i <= N; i++) {
        const p = el.getPointAtLength(Math.min(len, i * pas)), pt = [p.x, -p.y]
        if (prev && Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > pas * 1.6 + 0.01) { if (cur.length > 2) out.push(cur); cur = [] }
        cur.push(pt); prev = pt
      }
      if (cur.length > 2) out.push(cur)
    })
  } finally { hote.remove() }
  if (!out.length) throw new Error('Aucune forme pleine trouvée dans ce SVG.')
  if (out.length > 250) throw new Error('Logo trop détaillé : simplifiez-le ou envoyez-le en PNG.')
  return out
}
function contoursVersFormes(contours, boite) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  contours.forEach((c) => c.forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]) }))
  const k = boite / Math.max(x1 - x0, y1 - y0, 1e-6), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  const polys = contours.map((c) => c.map((p) => [(p[0] - cx) * k, (p[1] - cy) * k])).filter((p) => aire(p) > 0.05).sort((a, b) => aire(b) - aire(a))
  const prof = polys.map((p, i) => { let n = 0; for (let j = 0; j < i; j++) if (inPoly(p[0], polys[j])) n++; return n })
  const formes = [], proprio = []
  polys.forEach((p, i) => {
    if (prof[i] % 2 === 0) { const s = new THREE.Shape(p.map((q) => new THREE.Vector2(q[0], q[1]))); formes.push(s); proprio[i] = s }
    else { for (let j = i - 1; j >= 0; j--) if (prof[j] === prof[i] - 1 && inPoly(p[0], polys[j])) { proprio[j]?.holes.push(new THREE.Path(p.map((q) => new THREE.Vector2(q[0], q[1])))); break } }
  })
  return formes
}

/* ---------- STL ---------- */
export function lireStl(buf) {
  const dv = new DataView(buf); let pos
  if (buf.byteLength >= 84) {
    const n = dv.getUint32(80, true)
    if (84 + n * 50 === buf.byteLength) {
      if (n > 1500000) throw new Error('Fichier trop détaillé (plus de 1,5 million de triangles).')
      pos = new Float32Array(n * 9); let o = 84
      for (let i = 0; i < n; i++) { o += 12; for (let k = 0; k < 9; k++) { pos[i * 9 + k] = dv.getFloat32(o, true); o += 4 } o += 2 }
    }
  }
  if (!pos) {
    const m = new TextDecoder().decode(buf).match(/vertex\s+[-+0-9.eE]+\s+[-+0-9.eE]+\s+[-+0-9.eE]+/g)
    if (!m || m.length % 3) throw new Error('Fichier STL illisible.')
    pos = new Float32Array(m.length * 3); m.forEach((l, i) => { const p = l.trim().split(/\s+/); pos[i * 3] = +p[1]; pos[i * 3 + 1] = +p[2]; pos[i * 3 + 2] = +p[3] })
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals()
  const problemes = []; const tri = pos.length / 9
  g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3())
  if (!tri) problemes.push('Fichier vide')
  if (s.x > CFG.plateau[0] || s.y > CFG.plateau[1] || s.z > CFG.plateau[2]) problemes.push(`Dépasse le plateau (${Math.round(s.x)} × ${Math.round(s.y)} × ${Math.round(s.z)} mm) : passez en sur mesure`)
  if (Math.max(s.x, s.y, s.z) < 5) problemes.push('Très petit : vérifiez l’unité (millimètres attendus)')
  let etanche = 'non vérifié'
  if (tri && tri <= 150000) {
    const q = (v) => Math.round(v * 1000), cle = (i) => `${q(pos[i * 3])},${q(pos[i * 3 + 1])},${q(pos[i * 3 + 2])}`
    const e = new Map(); let ouvertes = 0
    for (let t = 0; t < tri; t++) { const k = [cle(t * 3), cle(t * 3 + 1), cle(t * 3 + 2)]; for (let j = 0; j < 3; j++) { const a = k[j], b = k[(j + 1) % 3], id = a < b ? a + '|' + b : b + '|' + a; e.set(id, (e.get(id) || 0) + 1) } }
    e.forEach((c) => { if (c !== 2) ouvertes++ })
    etanche = ouvertes ? 'non' : 'oui'; if (ouvertes) problemes.push(`Fichier non étanche (${ouvertes} arêtes ouvertes) : l’atelier le répare avant impression`)
  }
  return { geo: g, tri, etanche, problemes }
}
function volume(geo) {
  const p = geo.attributes.position, idx = geo.index; let v = 0; const n = idx ? idx.count : p.count
  for (let i = 0; i < n; i += 3) {
    const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2
    const ax = p.getX(a), ay = p.getY(a), az = p.getZ(a), bx = p.getX(b), by = p.getY(b), bz = p.getZ(b), cx = p.getX(c), cy = p.getY(c), cz = p.getZ(c)
    v += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6
  }
  return Math.abs(v)
}

/* ---------- La scène ---------- */
export class Scene3D {
  constructor(hote, { surClic } = {}) {
    this.hote = hote; this.surClic = surClic
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    hote.insertBefore(this.renderer.domElement, hote.firstChild)
    this.renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab'
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(32, 1, 1, 3000)
    this.orbite = { theta: 0.55, phi: 1.15, rayon: 330, cible: new THREE.Vector3(0, 45, 0), tour: 0 }
    this.scene.add(new THREE.HemisphereLight(0xf4f9ff, 0x8a96a3, 0.95))
    const d = new THREE.DirectionalLight(0xffffff, 0.85); d.position.set(140, 260, 200); d.castShadow = true
    d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, near: 10, far: 800 }); d.shadow.bias = -0.0006
    this.scene.add(d)
    const f = new THREE.DirectionalLight(0xdbe9ff, 0.35); f.position.set(-200, 80, -120); this.scene.add(f)
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ opacity: 0.18 })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; this.scene.add(sol)
    const grille = new THREE.GridHelper(CFG.plateau[0], 22, 0xc3cfda, 0xc3cfda); grille.material.transparent = true; grille.material.opacity = 0.9; this.scene.add(grille)
    this.groupe = new THREE.Group(); this.scene.add(this.groupe)
    this.mats = { corps: this.mat('#F8BE3D'), texte: this.mat('#1d1d1b') }
    this.aRendre = true; this.vivant = true
    this.ro = new ResizeObserver(() => this.redim()); this.ro.observe(hote); this.redim()
    this.pointeurs(); this.boucle()
  }
  mat(hex) { return new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.55, metalness: 0 }) }
  couleurs(corps, texte) { this.mats.corps.color.set(corps); this.mats.texte.color.set(texte); this.aRendre = true }
  redim() { const w = this.hote.clientWidth, h = this.hote.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.aRendre = true }
  boucle() {
    if (!this.vivant) return
    requestAnimationFrame(() => this.boucle())
    const o = this.orbite
    if (o.tour > 0) { const dt = 1 / 60; o.theta += dt * Math.PI * 2 / 2.2; o.tour = Math.max(0, o.tour - dt); this.aRendre = true }
    if (!this.aRendre) return; this.aRendre = false
    const sp = Math.sin(o.phi)
    this.camera.position.set(o.cible.x + o.rayon * sp * Math.sin(o.theta), o.cible.y + o.rayon * Math.cos(o.phi), o.cible.z + o.rayon * sp * Math.cos(o.theta))
    this.camera.lookAt(o.cible); this.renderer.render(this.scene, this.camera)
  }
  pointeurs() {
    const el = this.renderer.domElement, pts = new Map(); let pince = 0, depart = null
    const borne = (r) => Math.min(900, Math.max(80, r))
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); depart = [e.clientX, e.clientY]; el.style.cursor = 'grabbing'; this.orbite.tour = 0 })
    el.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId)
      if (pts.size === 1) { this.orbite.theta -= (e.clientX - p[0]) * 0.008; this.orbite.phi = Math.min(Math.PI * 0.49, Math.max(0.15, this.orbite.phi - (e.clientY - p[1]) * 0.006)) }
      pts.set(e.pointerId, [e.clientX, e.clientY])
      if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pince) this.orbite.rayon = borne(this.orbite.rayon * pince / d); pince = d }
      this.aRendre = true
    })
    const fin = (e) => {
      if (depart && pts.size === 1 && Math.hypot(e.clientX - depart[0], e.clientY - depart[1]) < 6) this.choisir(e)
      pts.delete(e.pointerId); pince = 0; depart = null; el.style.cursor = 'grab'
    }
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', (e) => { pts.delete(e.pointerId); depart = null })
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.orbite.rayon = borne(this.orbite.rayon * (1 + Math.sign(e.deltaY) * 0.08)); this.aRendre = true }, { passive: false })
  }
  choisir(e) {
    const r = this.renderer.domElement.getBoundingClientRect()
    const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    const ray = new THREE.Raycaster(); ray.setFromCamera(v, this.camera)
    const hit = ray.intersectObjects(this.groupe.children, true)[0]
    this.surClic?.(hit ? hit.object.userData.partie || 'corps' : null)
  }
  cadrer() {
    const b = new THREE.Box3().setFromObject(this.groupe); if (b.isEmpty()) return
    const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3())
    this.orbite.cible.set(0, Math.max(10, c.y), 0); this.orbite.rayon = Math.min(900, Math.max(80, Math.max(s.x, s.y, s.z) * 2.6 + 60)); this.aRendre = true
  }
  recentrer() { this.orbite.theta = 0.55; this.orbite.phi = 1.15; this.cadrer() }
  pivoter() { this.orbite.tour = 2.2 }
  dessus() { this.orbite.phi = 0.2; this.aRendre = true }
  vue(theta, phi = 1.42) { this.orbite.tour = 0; this.orbite.theta = theta; this.orbite.phi = phi; this.aRendre = true }
  face() { this.vue(0) }
  dos() { this.vue(Math.PI) }
  profil() { this.vue(Math.PI / 2) }
  vider() { while (this.groupe.children.length) { const c = this.groupe.children.pop(); c.traverse((o) => { o.geometry?.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose() } }) } this.groupe.rotation.set(0, 0, 0); this.groupe.position.set(0, 0, 0); this.groupe.scale.set(1, 1, 1) }
  mesh(g, partie) { const m = new THREE.Mesh(g, this.mats[partie === 'texte' || partie === 'logo' ? 'texte' : 'corps']); m.castShadow = true; m.receiveShadow = true; m.userData.partie = partie; return m }

  /* Construit le modèle. etat : { modele, texte, police, logo: {contours} | {image}, stl: geo, echelle } */
  construire(etat) {
    this.vider()
    const g = this.groupe
    const ajTexte = (parent, x, y, z, maxW, h, prof = 2) => {
      if (!etat.texte?.trim()) return false
      const t = texteGeo(etat.texte, etat.police, maxW, h, prof); if (!t) return false
      t.translate(x, y, z); parent.add(this.mesh(t, 'texte')); return true
    }
    const ajLogo = (parent, x, y, z, boite) => {
      if (!etat.logo) return false
      if (etat.logo.contours) {
        const f = contoursVersFormes(etat.logo.contours, boite); if (!f.length) return false
        const lg = extr(f, 1.8, 0); lg.translate(x, y, z); parent.add(this.mesh(lg, 'logo')); return true
      }
      if (etat.logo.image) {
        const tex = new THREE.TextureLoader().load(etat.logo.image, () => { this.aRendre = true }); tex.colorSpace = THREE.SRGBColorSpace
        const m = new THREE.Mesh(new THREE.PlaneGeometry(boite, boite), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
        m.position.set(x, y, z + 0.2); m.userData.partie = 'logo'; parent.add(m); return true
      }
      return false
    }
    const avecLogo = !!etat.logo
    const m = etat.modele
    if (m === 'stl' && etat.stl) {
      const tenant = new THREE.Group(); tenant.rotation.x = -Math.PI / 2; tenant.add(this.mesh(etat.stl.clone(), 'corps')); g.add(tenant)
      g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); const c = b.getCenter(new THREE.Vector3())
      g.position.set(-c.x, -b.min.y, -c.z)
    } else if (m === 'stand') {
      const base = extr(roundRect(100, 18, 6), 36, 1); base.translate(0, 9, -18); g.add(this.mesh(base, 'corps'))
      const arche = new THREE.Group(); arche.position.set(0, 16, -4); arche.rotation.x = -0.26
      const a = extr(archShape(70, 100), 12, 0.8); a.translate(0, 0, -6); arche.add(this.mesh(a, 'corps'))
      ;[[62, 31], [48, 24], [34, 17]].forEach(([w, R]) => { const u = extr(archU(w, 65 + R, 5), 2, 0); u.translate(0, 0, 6.3); arche.add(this.mesh(u, 'corps')) })
      ajLogo(arche, 0, 50, 6.4, 21); g.add(arche)
      ajTexte(g, 0, 9, 18.5, 90, 10)
    } else if (m === 'key' || m === 'plate' || m === 'aimant' || m === 'marque') {
      const dims = { key: [76, 40, 10, 4], plate: [120, 44, 8, 5], aimant: [64, 26, 7, 4], marque: [150, 38, 8, 2.2] }[m]
      const forme = roundRect(dims[0], dims[1], dims[2])
      if (m === 'key') { const t = new THREE.Path(); t.absarc(-30, 0, 4.5, 0, Math.PI * 2, true); forme.holes.push(t) }
      if (m === 'plate') [-52, 52].forEach((x) => { const t = new THREE.Path(); t.absarc(x, 0, 3, 0, Math.PI * 2, true); forme.holes.push(t) })
      if (m === 'marque') { const t = new THREE.Path(); t.absarc(-64, 0, 4, 0, Math.PI * 2, true); forme.holes.push(t) }
      const piece = new THREE.Group(); piece.add(this.mesh(extr(forme, dims[3], 0.6), 'corps'))
      const z = dims[3] + 0.6 - 0.1, decal = m === 'key' ? -30 + 9 : m === 'marque' ? -64 + 10 : 0
      const libre = dims[0] - (m === 'key' ? 24 : m === 'marque' ? 26 : 16)
      const cx = decal + (m === 'key' || m === 'marque' ? libre / 2 : 0)
      if (avecLogo) { ajLogo(piece, cx - libre / 2 + dims[1] * 0.35, 0, z, dims[1] * 0.6); ajTexte(piece, cx + dims[1] * 0.3, 0, z, libre - dims[1] * 0.75, dims[1] * 0.28) }
      else ajTexte(piece, cx, 0, z, libre, dims[1] * 0.34)
      piece.position.y = dims[1] / 2 + 8; piece.rotation.y = -0.3; g.add(piece)
    } else if (m === 'arche') {
      const a = extr(archU(110, 140, 14), 16, 1); a.translate(0, 14, -8); g.add(this.mesh(a, 'corps'))
      const base = extr(roundRect(140, 14, 4), 46, 1); base.translate(0, 7, -23); g.add(this.mesh(base, 'corps'))
      ajTexte(g, 0, 7, 24, 120, 8.5)
      ajLogo(g, 0, 80, 8.5, 34)
    } else if (m === 'chiffre') {
      const t = texteGeo((etat.texte || '7').trim() || '7', etat.police, 120, 100, 20)
      if (t) { t.translate(0, 62, -10); g.add(this.mesh(t, 'corps')) }
      const base = extr(roundRect(110, 10, 3), 40, 0.8); base.translate(0, 5, -20); g.add(this.mesh(base, 'corps'))
    } else if (m === 'topper') {
      const ok = ajTexte(g, 0, 98, -1.5, 120, 34, 3)
      if (!ok) { const coeur = texteGeo('BRAVO', etat.police, 120, 34, 3); coeur.translate(0, 98, -1.5); g.add(this.mesh(coeur, 'texte')) }
      const barre = extr(roundRect(110, 6, 2), 3, 0); barre.translate(0, 78, -1.5); g.add(this.mesh(barre, 'corps'))
      ;[-30, 30].forEach((x) => { const pic = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.2, 75, 16), this.mats.corps); pic.position.set(x, 40, 0); pic.castShadow = true; pic.userData.partie = 'corps'; g.add(pic) })
    } else if (m === 'pot') {
      const hex = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const p = [44 * Math.cos(a), 44 * Math.sin(a)]; i ? hex.lineTo(...p) : hex.moveTo(...p) } hex.closePath()
      const trou = new THREE.Path(); trou.absarc(0, 0, 36, 0, Math.PI * 2, true); hex.holes.push(trou)
      const paroi = extr(hex, 96, 0.8); paroi.rotateX(-Math.PI / 2); paroi.translate(0, 4, 0); g.add(this.mesh(paroi, 'corps'))
      const fond = new THREE.Mesh(new THREE.CylinderGeometry(38, 38, 4, 6), this.mats.corps); fond.rotation.y = Math.PI / 6; fond.position.y = 2; fond.userData.partie = 'corps'; g.add(fond)
      ajTexte(g, 0, 52, 39, 40, 9)
      ajLogo(g, 0, 30, 39, 26)
    } else if (m === 'boule') {
      // Boule de Noël plate : disque, liseré et attache dans la couleur du texte, prénom en relief
      const piece = new THREE.Group(), R = 40
      const disque = new THREE.Shape(); disque.absarc(0, 0, R, 0, Math.PI * 2, false)
      piece.add(this.mesh(extr(disque, 6, 0.6), 'corps'))
      const lisere = new THREE.Mesh(new THREE.TorusGeometry(R - 1.5, 2.4, 12, 64), this.mats.texte); lisere.position.z = 6.2; lisere.castShadow = true; lisere.userData.partie = 'texte'; piece.add(lisere)
      const attache = new THREE.Mesh(new THREE.TorusGeometry(5, 1.6, 10, 24), this.mats.texte); attache.position.set(0, R + 5, 3); attache.userData.partie = 'texte'; piece.add(attache)
      ajTexte(piece, 0, 0, 6.5, 2 * R - 16, 15, 2)
      piece.position.y = R + 6; piece.rotation.y = -0.25; g.add(piece)
    } else if (m === 'etoile') {
      const piece = new THREE.Group(), etoile = new THREE.Shape()
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 26 : 60, a = Math.PI / 2 + (i * Math.PI) / 5; const p = [r * Math.cos(a), r * Math.sin(a)]; i ? etoile.lineTo(...p) : etoile.moveTo(...p) }
      etoile.closePath(); piece.add(this.mesh(extr(etoile, 10, 1.2), 'corps'))
      ajTexte(piece, 0, -2, 11.5, 30, 26, 2)
      piece.position.y = 62; piece.rotation.y = -0.25; g.add(piece)
    } else if (m === 'flocon') {
      const piece = new THREE.Group()
      for (let i = 0; i < 6; i++) {
        const bras = new THREE.Group(); bras.rotation.z = (i * Math.PI) / 3
        const tige = extr(roundRect(6, 70, 3), 4, 0); tige.translate(0, 35, 0); bras.add(this.mesh(tige, 'corps'))
        ;[[22, 16], [40, 11]].forEach(([y, l]) => [-1, 1].forEach((sgn) => { const b = extr(roundRect(5, l, 2.5), 4, 0); b.rotateZ(sgn * 0.8); b.translate(sgn * l * 0.33, y + l * 0.25, 0); bras.add(this.mesh(b, 'corps')) }))
        piece.add(bras)
      }
      const coeur = new THREE.Shape(); coeur.absarc(0, 0, 9, 0, Math.PI * 2, false); piece.add(this.mesh(extr(coeur, 4.5, 0), 'texte'))
      piece.position.y = 78; piece.rotation.y = -0.25; g.add(piece)
    } else if (m === 'couronne') {
      const piece = new THREE.Group()
      const tore = new THREE.Mesh(new THREE.TorusGeometry(52, 13, 18, 72), this.mats.corps); tore.castShadow = true; tore.userData.partie = 'corps'; piece.add(tore)
      for (let i = 0; i < 14; i++) { const a = (i * Math.PI * 2) / 14, b = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 10), this.mats.texte); b.position.set(Math.cos(a) * 52, Math.sin(a) * 52, 11); b.userData.partie = 'texte'; piece.add(b) }
      const bandeau = extr(roundRect(86, 20, 4), 3, 0); bandeau.translate(0, 0, -1.5); piece.add(this.mesh(bandeau, 'corps'))
      ajTexte(piece, 0, 0, 2, 76, 11, 1.6)
      piece.position.y = 72; piece.rotation.y = -0.25; g.add(piece)
    }
    if (etat.echelle && etat.echelle !== 1) g.scale.setScalar(etat.echelle)
    this.aRendre = true
    return this.mesurer()
  }
  mesurer() {
    this.groupe.updateMatrixWorld(true); let v = 0
    this.groupe.traverse((o) => { if (o.isMesh && o.geometry.attributes.position && o.material !== undefined && !o.material.map) v += volume(o.geometry) * Math.pow(this.groupe.scale.x, 3) })
    const s = new THREE.Box3().setFromObject(this.groupe).getSize(new THREE.Vector3())
    const grammes = (v / 1000) * CFG.pla * CFG.remplissage
    return { dims: [s.x, s.y, s.z], grammes, heures: grammes / CFG.grammesParHeure }
  }
  detruire() { this.vivant = false; this.ro.disconnect(); this.vider(); this.renderer.dispose(); this.renderer.domElement.remove() }
}
