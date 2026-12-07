/* Imprimante 3D réaliste (three.js) pour la démo de l'accueil.
   Un vase spiralé se construit couche par couche : la tête suit le contour de la couche,
   le plateau avance et recule (cinématique d'une imprimante type i3), le fil descend de la bobine.
   Phases : découpage, chauffe, impression, contrôle, puis la boucle recommence. */
import * as THREE from 'three'

export const DUREES = { decoupage: 2.6, chauffe: 1.8, impression: 11, controle: 3.2 }
const TOTAL = DUREES.decoupage + DUREES.chauffe + DUREES.impression + DUREES.controle
export const COUCHES = 300 // couches de 0,2 mm pour un vase de 60 mm

const HV = 60 // hauteur du vase (mm)
const TOURS = COUCHES // une révolution par couche (mode vase)
// Rayon du vase à la hauteur y et à l'angle a : silhouette galbée, côtes en spirale, fines lignes de couche
const rayon = (y, a) => {
  const t = y / HV
  const galbe = 15 + 9 * Math.sin(Math.PI * Math.min(1, t * 1.15)) - 4 * t
  const cotes = 1.25 * Math.sin(10 * a + t * 5)
  const strie = 0.12 * Math.sin((y / 0.2) * Math.PI * 2)
  return galbe + cotes + strie
}

function geometrieVase() {
  const U = 160, V = 240
  const pos = [], idx = []
  for (let j = 0; j <= V; j++) {
    const y = (j / V) * HV
    for (let i = 0; i <= U; i++) {
      const a = (i / U) * Math.PI * 2, r = rayon(y, a)
      pos.push(r * Math.cos(a), y, r * Math.sin(a))
    }
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
    const a = j * (U + 1) + i, b = a + U + 1
    idx.push(a, b, a + 1, b, b + 1, a + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
  return g
}

const boite = (l, h, p, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m }

// Texture du plateau : PEI texturé avec quadrillage discret
function texturePlateau() {
  const c = document.createElement('canvas'); c.width = c.height = 512
  const x = c.getContext('2d')
  const g = x.createLinearGradient(0, 0, 512, 512); g.addColorStop(0, '#2b2f33'); g.addColorStop(1, '#1d2125')
  x.fillStyle = g; x.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; x.fillRect(Math.random() * 512, Math.random() * 512, 1.4, 1.4) }
  x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1
  for (let i = 32; i < 512; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke() }
  x.fillStyle = 'rgba(248,190,61,.9)'; x.font = 'bold 22px sans-serif'; x.fillText('JEEMKO LAB', 22, 492)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

export class ScenePrinter {
  constructor(hote, { surEtat } = {}) {
    this.hote = hote; this.surEtat = surEtat
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap
    r.localClippingEnabled = true
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05
    hote.appendChild(r.domElement)
    r.domElement.style.cssText = 'display:block;width:100%;height:100%'
    const s = this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(30, 1, 1, 2000)

    // Lumières : ciel doux, soleil chaud, contre-jour froid
    s.add(new THREE.HemisphereLight(0xf2f7ff, 0x6f7883, 0.9))
    const sol = new THREE.DirectionalLight(0xfff3dc, 1.5); sol.position.set(120, 260, 170); sol.castShadow = true
    sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -160, right: 160, top: 200, bottom: -80, near: 10, far: 700 }); sol.shadow.bias = -0.0005
    s.add(sol)
    const contre = new THREE.DirectionalLight(0xcfe2ff, 0.55); contre.position.set(-180, 120, -160); s.add(contre)

    const noir = new THREE.MeshStandardMaterial({ color: 0x1a2430, roughness: 0.55, metalness: 0.35 })
    const alu = new THREE.MeshStandardMaterial({ color: 0xb9c2cc, roughness: 0.3, metalness: 0.85 })
    const ambre = new THREE.MeshStandardMaterial({ color: 0xf8be3d, roughness: 0.45, metalness: 0.1 })

    // Ombre portée au sol
    const ombre = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.ShadowMaterial({ opacity: 0.16 })); ombre.rotation.x = -Math.PI / 2; ombre.receiveShadow = true; s.add(ombre)

    // Châssis : socle, montants en Z, traverse haute
    const chassis = new THREE.Group(); s.add(chassis)
    chassis.add(boite(210, 18, 150, noir, 0, 9, 0))
    chassis.add(boite(150, 4, 2, ambre, 0, 12, 76)) // liseré ambré en façade
    for (const x of [-92, 92]) { chassis.add(boite(14, 190, 22, noir, x, 113, -30)); chassis.add(boite(3, 180, 3, alu, x * 0.86, 110, -30)) }
    chassis.add(boite(198, 14, 22, noir, 0, 212, -30))
    // Écran et molette
    const ecran = boite(34, 16, 3, new THREE.MeshStandardMaterial({ color: 0x0f1720, emissive: 0x2a6aa8, emissiveIntensity: 0.35, roughness: 0.2 }), 62, 10, 76.5); chassis.add(ecran)

    // Plateau mobile (axe Y de l'imprimante = profondeur de la scène)
    this.plateau = new THREE.Group(); this.plateau.position.y = 26; s.add(this.plateau)
    this.plateau.add(boite(130, 3, 130, alu, 0, -2, 0))
    const pei = new THREE.Mesh(new THREE.BoxGeometry(124, 1.6, 124), new THREE.MeshStandardMaterial({ map: texturePlateau(), roughness: 0.75, metalness: 0.2 }))
    pei.position.y = 0.2; pei.receiveShadow = true; this.plateau.add(pei)
    for (const z of [-40, 40]) chassis.add(boite(170, 3, 3, alu, 0, 22, z)) // rails du plateau

    // Vase imprimé : découpé par un plan qui monte avec les couches
    this.coupe = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)
    this.pla = new THREE.MeshStandardMaterial({ color: 0xf4b02a, roughness: 0.42, metalness: 0.02, side: THREE.DoubleSide, clippingPlanes: [this.coupe] })
    const geo = geometrieVase()
    this.vase = new THREE.Mesh(geo, this.pla); this.vase.castShadow = true; this.vase.receiveShadow = true; this.vase.position.y = 1
    this.plateau.add(this.vase)
    const fond = new THREE.Mesh(new THREE.CircleGeometry(rayon(0, 0) - 1.2, 64), this.pla); fond.rotation.x = -Math.PI / 2; fond.position.y = 1.05; this.plateau.add(fond)
    // Fantôme du modèle découpé (étape « découpage ») et plans de tranches
    this.fantome = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x2a6aa8, wireframe: true, transparent: true, opacity: 0.18 }))
    this.fantome.position.y = 1; this.plateau.add(this.fantome)
    this.tranche = new THREE.Mesh(new THREE.PlaneGeometry(76, 76), new THREE.MeshBasicMaterial({ color: 0x4b9be0, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }))
    this.tranche.rotation.x = -Math.PI / 2; this.plateau.add(this.tranche)
    // Bourrelet de la couche fraîchement déposée (plus clair, légèrement brillant)
    this.anneau = new THREE.Mesh(new THREE.TorusGeometry(20, 0.5, 8, 140), new THREE.MeshStandardMaterial({ color: 0xffd36e, roughness: 0.25, emissive: 0xff8a1e, emissiveIntensity: 0.18 }))
    this.anneau.rotation.x = Math.PI / 2; this.plateau.add(this.anneau)

    // Portique X qui monte en Z, chariot et tête d'impression
    this.portique = new THREE.Group(); s.add(this.portique)
    this.portique.add(boite(184, 9, 9, alu, 0, 0, -30)); this.portique.add(boite(184, 9, 9, alu, 0, 14, -30))
    this.tete = new THREE.Group(); this.portique.add(this.tete)
    this.tete.add(boite(34, 40, 30, noir, 0, 8, -14))
    this.tete.add(boite(26, 5, 1, ambre, 0, 16, 1.2))
    const ventilo = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 2, 24), new THREE.MeshStandardMaterial({ color: 0x0c1118, roughness: 0.6 })); ventilo.rotation.x = Math.PI / 2; ventilo.position.set(0, 2, 1.2); this.tete.add(ventilo)
    this.pales = boite(16, 2, 0.6, alu, 0, 2, 2.4); this.tete.add(this.pales)
    this.tete.add(boite(16, 8, 16, alu, 0, -15, -6)) // bloc de chauffe
    const buse = new THREE.Mesh(new THREE.ConeGeometry(4, 8, 20), new THREE.MeshStandardMaterial({ color: 0xd8a64a, roughness: 0.25, metalness: 0.9 }))
    buse.rotation.x = Math.PI; buse.position.set(0, -23, -6); this.tete.add(buse)
    this.pointe = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 12), new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 0 }))
    this.pointe.position.set(0, -27.3, -6); this.tete.add(this.pointe)
    this.chaleur = new THREE.PointLight(0xff8a2a, 0, 60, 2); this.chaleur.position.set(0, -26, -6); this.tete.add(this.chaleur)

    // Bobine sur la traverse et fil vers la tête
    const bobine = new THREE.Group(); bobine.position.set(52, 232, -30); s.add(bobine)
    for (const z of [-11, 11]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 2, 48), noir); f.rotation.x = Math.PI / 2; f.position.z = z; bobine.add(f) }
    const fil = new THREE.Mesh(new THREE.CylinderGeometry(21, 21, 20, 48), new THREE.MeshStandardMaterial({ color: 0xf4b02a, roughness: 0.5 })); fil.rotation.x = Math.PI / 2; bobine.add(fil)
    this.bobine = bobine
    this.filMat = new THREE.MeshStandardMaterial({ color: 0xf4b02a, roughness: 0.4 })
    this.filament = new THREE.Mesh(new THREE.BufferGeometry(), this.filMat); s.add(this.filament)

    this.t0 = performance.now(); this.vivant = true; this.visible = true; this.etat = ''
    this.ro = new ResizeObserver(() => this.redim()); this.ro.observe(hote); this.redim()
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting }); this.io.observe(hote)
    this.boucle()
  }

  redim() {
    const w = this.hote.clientWidth, h = this.hote.clientHeight; if (!w || !h) return
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h
    // Recul de la caméra selon le format pour garder l'imprimante entière
    this.recul = w / h < 0.9 ? 1.25 : 1
    this.camera.updateProjectionMatrix()
  }

  // Point de la couche en cours, en coordonnées du plateau
  point(t) {
    const y = t * HV, a = (t * TOURS) % 1 * Math.PI * 2
    const r = rayon(y, a)
    return { x: r * Math.cos(a), y, z: r * Math.sin(a) }
  }

  maj(dt, s) {
    const D = DUREES
    let phase, k
    if (s < D.decoupage) { phase = 'decoupage'; k = s / D.decoupage }
    else if (s < D.decoupage + D.chauffe) { phase = 'chauffe'; k = (s - D.decoupage) / D.chauffe }
    else if (s < D.decoupage + D.chauffe + D.impression) { phase = 'impression'; k = (s - D.decoupage - D.chauffe) / D.impression }
    else { phase = 'controle'; k = (s - D.decoupage - D.chauffe - D.impression) / D.controle }
    const fait = phase === 'impression' ? k : phase === 'controle' ? 1 : 0
    const couche = Math.min(COUCHES, Math.floor(fait * COUCHES))
    const etat = `${phase}|${phase === 'impression' ? Math.floor(couche / 5) * 5 : 0}`
    if (etat !== this.etat) { this.etat = etat; this.surEtat?.({ phase, couche: phase === 'impression' ? Math.max(1, couche) : phase === 'controle' ? COUCHES : 0 }) }

    // Vase coupé à la hauteur imprimée
    const hImp = fait * HV
    this.coupe.constant = 27 + hImp + 0.001
    this.vase.visible = fait > 0
    this.fantome.visible = phase === 'decoupage' || phase === 'chauffe'
    this.fantome.material.opacity = phase === 'decoupage' ? 0.22 : 0.22 * (1 - k)
    this.tranche.visible = phase === 'decoupage'
    this.tranche.position.y = 1 + (1 - Math.abs(1 - 2 * k)) * HV

    // Chauffe : la pointe rougit, la lumière apparaît
    const chaud = phase === 'chauffe' ? k : phase === 'impression' ? 1 : phase === 'controle' ? Math.max(0, 1 - k * 2) : 0
    this.pointe.material.emissiveIntensity = 2.2 * chaud * (0.85 + 0.15 * Math.sin(s * 9))
    this.chaleur.intensity = 260 * chaud

    // Cinématique : la tête suit X, le plateau suit Z, le portique monte avec la couche
    let p = { x: 0, y: hImp, z: 0 }
    if (phase === 'impression') p = this.point(fait)
    const parc = phase === 'controle' ? Math.min(1, k * 2.5) : 0 // retour en position de repos
    const xTete = phase === 'impression' ? p.x : THREE.MathUtils.lerp(0, -60, parc)
    const zPlat = phase === 'impression' ? -p.z : THREE.MathUtils.lerp(0, 40, parc)
    const yBuse = 26 + 1 + (phase === 'impression' ? p.y + 0.4 : phase === 'controle' ? hImp + 8 + parc * 20 : 30)
    this.tete.position.x = xTete
    this.plateau.position.z = zPlat
    this.portique.position.y = yBuse + 27.3 // la pointe (−27,3) se pose sur la couche
    this.tete.position.z = 6 // la buse se trouve au-dessus du centre du plateau
    this.pointe.parent.updateMatrixWorld()
    this.pales.rotation.z += dt * (chaud > 0.2 ? 30 : 2)
    this.bobine.rotation.z -= dt * (phase === 'impression' ? 0.6 : 0)

    // Bourrelet de la dernière couche
    this.anneau.visible = phase === 'impression'
    if (phase === 'impression') { const rr = rayon(hImp, 0); this.anneau.scale.set(rr / 20, rr / 20, 1); this.anneau.position.y = hImp + 0.6 }

    // Fil : courbe de la bobine vers la tête
    const haut = new THREE.Vector3(36, 224, 0)
    const tete = new THREE.Vector3(); this.tete.localToWorld(tete.set(0, 28, -14))
    const courbe = new THREE.CatmullRomCurve3([new THREE.Vector3(52, 210, -10), haut, new THREE.Vector3((haut.x + tete.x) / 2, Math.max(tete.y + 30, 180), 10), tete])
    this.filament.geometry.dispose(); this.filament.geometry = new THREE.TubeGeometry(courbe, 40, 0.9, 6, false)

    // Caméra : trois-quarts, léger balancement ; en fin de cycle elle se rapproche du vase
    const zoom = phase === 'controle' ? Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) : 0
    const ang = 0.62 + 0.12 * Math.sin(s * 0.35)
    const dist = (650 - 290 * zoom) * (this.recul || 1)
    const cible = new THREE.Vector3(0, 128 - 78 * zoom, 0)
    this.camera.position.set(Math.sin(ang) * dist, cible.y + 80 - 30 * zoom, Math.cos(ang) * dist)
    this.camera.lookAt(cible)
    if (phase === 'controle') this.vase.rotation.y += dt * 0.8
    else this.vase.rotation.y = 0
  }

  boucle() {
    if (!this.vivant) return
    requestAnimationFrame(() => this.boucle())
    if (!this.visible) { this.dernier = null; return }
    const now = performance.now()
    const dt = this.dernier ? Math.min(0.05, (now - this.dernier) / 1000) : 0
    this.dernier = now
    this.temps = ((this.temps || 0) + dt) % TOTAL
    this.maj(dt, this.temps)
    this.renderer.render(this.scene, this.camera)
  }

  detruire() {
    this.vivant = false; this.ro.disconnect(); this.io.disconnect()
    this.scene.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose() } })
    this.renderer.dispose(); this.renderer.domElement.remove()
  }
}
