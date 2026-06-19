// Oxford — Fluid Metallic 3D Sculpture (mouse-reactive morphing)

class OxfordScene {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;

    this.mouse    = { x: 0, y: 0 };
    this.target   = { x: 0, y: 0 };
    this.clock    = new THREE.Clock();
    this.meshes   = [];
    this.morphAmt = 0;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
    });

    this.scene  = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      48, window.innerWidth / window.innerHeight, 0.1, 200
    );
    this.camera.position.set(0, 0, 7);

    this.init();
  }

  init() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping        = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.4;
    this.renderer.setClearColor(0x000000, 0);

    this.createLights();
    this.createSculpture();
    this.createParticles();
    this.bindEvents();
    this.animate();
  }

  // ── Gold/copper metallic material ──
  goldMat(emissiveIntensity = 0.08) {
    return new THREE.MeshPhysicalMaterial({
      color:             0xc97b30,
      metalness:         1.0,
      roughness:         0.08,
      reflectivity:      1.0,
      clearcoat:         0.5,
      clearcoatRoughness:0.1,
      emissive:          new THREE.Color(0x7a3a00),
      emissiveIntensity,
    });
  }

  createLights() {
    this.scene.add(new THREE.AmbientLight(0x1a1025, 0.6));

    const positions = [
      { pos: [6, 6, 6],   color: 0xffd580, intensity: 60 },
      { pos: [-5, -4, 5], color: 0xff8844, intensity: 40 },
      { pos: [0, -6, -4], color: 0x6655cc, intensity: 30 },
      { pos: [-6, 5, -3], color: 0xffa050, intensity: 25 },
    ];

    this.movingLights = [];
    positions.forEach(({ pos, color, intensity }) => {
      const light = new THREE.PointLight(color, intensity, 30);
      light.position.set(...pos);
      this.scene.add(light);
      this.movingLights.push(light);
    });

    const hemi = new THREE.HemisphereLight(0x223355, 0x442200, 0.4);
    this.scene.add(hemi);
  }

  // ── Main sculpture ──
  createSculpture() {
    this.sculptureGroup = new THREE.Group();
    this.scene.add(this.sculptureGroup);

    // Central torus knot (the main swirling form)
    this.coreKnot = this.makeMorphingKnot(3.5, 2, 0.38, 256, 36, 2, 3);
    this.sculptureGroup.add(this.coreKnot.mesh);
    this.meshes.push(this.coreKnot);

    // Inner torus knot — different params, opposite spin
    this.innerKnot = this.makeMorphingKnot(2.2, 1.4, 0.22, 200, 28, 3, 2);
    this.innerKnot.mesh.rotation.z = Math.PI / 3;
    this.innerKnot.speed = -0.25;
    this.sculptureGroup.add(this.innerKnot.mesh);
    this.meshes.push(this.innerKnot);

    // Outer loose ring knot
    this.outerKnot = this.makeMorphingKnot(4.2, 1.1, 0.18, 220, 24, 2, 5);
    this.outerKnot.mesh.rotation.x = Math.PI / 4;
    this.outerKnot.speed = 0.15;
    this.sculptureGroup.add(this.outerKnot.mesh);
    this.meshes.push(this.outerKnot);

    // Accent torus (equatorial ring)
    const torusGeo = new THREE.TorusGeometry(3.0, 0.08, 16, 120);
    const torusMesh = new THREE.Mesh(torusGeo, this.goldMat(0.2));
    this.accentTorus = torusMesh;
    this.sculptureGroup.add(torusMesh);

    const torus2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.06, 12, 100),
      this.goldMat(0.15)
    );
    torus2.rotation.x = Math.PI / 2;
    this.accentTorus2 = torus2;
    this.sculptureGroup.add(torus2);

    // Small floating orbs
    this.orbs = [];
    const orbPositions = [
      [4, 2, 0], [-3.5, -2, 1], [2, -3.5, -1], [-2, 3, -0.5],
      [0, 4, 2], [3.5, 0, -2], [-4, 1, -1], [1.5, -4, 1.5],
    ];
    orbPositions.forEach(([x, y, z]) => {
      const size = 0.08 + Math.random() * 0.14;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(size, 12, 12),
        this.goldMat(0.4 + Math.random() * 0.4)
      );
      orb.position.set(x, y, z);
      orb.userData = { ox: x, oy: y, oz: z, phase: Math.random() * Math.PI * 2 };
      this.sculptureGroup.add(orb);
      this.orbs.push(orb);
    });

    // Morph targets — store original positions for vertex distortion
    this.meshes.forEach((item) => {
      const pos = item.mesh.geometry.attributes.position;
      item.basePositions = new Float32Array(pos.array);
    });
  }

  makeMorphingKnot(radius, tube, tubeSeg2scale, tubularSeg, radialSeg, p, q) {
    const geo  = new THREE.TorusKnotGeometry(radius, tube, tubularSeg, radialSeg, p, q);
    const mesh = new THREE.Mesh(geo, this.goldMat());
    mesh.castShadow = true;
    return { mesh, geo, speed: 0.2 };
  }

  // ── Vertex morphing based on mouse ──
  morphVertices(item, mouseInfluence, time) {
    const pos  = item.mesh.geometry.attributes.position;
    const base = item.basePositions;
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const ox = base[i3], oy = base[i3 + 1], oz = base[i3 + 2];

      const dist = Math.sqrt(ox * ox + oy * oy + oz * oz);
      const wave = Math.sin(time * 1.8 + dist * 0.5 + i * 0.003) * 0.04;

      const mx = mouseInfluence.x * 0.28;
      const my = mouseInfluence.y * 0.28;
      const mPush = (ox * mx + oy * my) / (dist + 0.001);

      pos.setXYZ(
        i,
        ox + wave * (ox / (dist + 0.001)) + mPush * (ox / (dist + 0.001)) * 0.35,
        oy + wave * (oy / (dist + 0.001)) + mPush * (oy / (dist + 0.001)) * 0.35,
        oz + wave * (oz / (dist + 0.001))
      );
    }
    pos.needsUpdate = true;
    item.mesh.geometry.computeVertexNormals();
  }

  // ── Floating particles ──
  createParticles() {
    const count = 1800;
    const geo   = new THREE.BufferGeometry();
    const pos   = new Float32Array(count * 3);
    const col   = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const r = 5 + Math.random() * 12;
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);
      pos[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);

      const bright = 0.6 + Math.random() * 0.4;
      col[i * 3]     = bright * (0.8 + Math.random() * 0.2);
      col[i * 3 + 1] = bright * (0.45 + Math.random() * 0.3);
      col[i * 3 + 2] = bright * 0.1;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color',    new THREE.BufferAttribute(col, 3));

    this.particles = new THREE.Points(geo, new THREE.PointsMaterial({
      size:          0.055,
      vertexColors:  true,
      transparent:   true,
      opacity:       0.75,
      blending:      THREE.AdditiveBlending,
      depthWrite:    false,
      sizeAttenuation: true,
    }));
    this.scene.add(this.particles);
  }

  bindEvents() {
    window.addEventListener('mousemove', (e) => {
      this.target.x = (e.clientX / window.innerWidth  - 0.5) * 2;
      this.target.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    });

    window.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      this.target.x = (t.clientX / window.innerWidth  - 0.5) * 2;
      this.target.y = -(t.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const t = this.clock.getElapsedTime();

    // Smooth mouse
    this.mouse.x += (this.target.x - this.mouse.x) * 0.05;
    this.mouse.y += (this.target.y - this.mouse.y) * 0.05;

    // Camera orbit based on mouse
    this.camera.position.x += (this.mouse.x * 2.5 - this.camera.position.x) * 0.04;
    this.camera.position.y += (this.mouse.y * 1.8 - this.camera.position.y) * 0.04;
    this.camera.lookAt(0, 0, 0);

    // Morph each knot
    this.meshes.forEach((item) => {
      this.morphVertices(item, this.mouse, t);
      item.mesh.rotation.x += item.speed * 0.005;
      item.mesh.rotation.y += item.speed * 0.008;
      item.mesh.rotation.z += item.speed * 0.003;
    });

    // Whole group slow rotation
    this.sculptureGroup.rotation.y += 0.003 + this.mouse.x * 0.002;
    this.sculptureGroup.rotation.x += 0.001 + this.mouse.y * 0.001;

    // Accent tori
    this.accentTorus.rotation.y  = t * 0.3;
    this.accentTorus.rotation.x  = t * 0.15 + this.mouse.y * 0.5;
    this.accentTorus2.rotation.z = t * 0.25;
    this.accentTorus2.rotation.x = t * 0.12 + this.mouse.x * 0.5;

    // Orbs float
    this.orbs.forEach((orb) => {
      const ph = orb.userData.phase;
      orb.position.x = orb.userData.ox + Math.sin(t * 0.7 + ph) * 0.4;
      orb.position.y = orb.userData.oy + Math.cos(t * 0.9 + ph) * 0.35;
      orb.position.z = orb.userData.oz + Math.sin(t * 0.5 + ph) * 0.3;
    });

    // Lights orbit
    const lR = 7;
    this.movingLights[0].position.set(
      Math.cos(t * 0.4)          * lR,
      Math.sin(t * 0.3 + 1)      * 5,
      Math.sin(t * 0.4)          * lR
    );
    this.movingLights[1].position.set(
      Math.cos(t * 0.35 + 2)     * 6,
      Math.cos(t * 0.55)         * -4,
      Math.sin(t * 0.35 + 2)     * 6
    );

    // Particles slow spin
    this.particles.rotation.y = t * 0.025;
    this.particles.rotation.x = t * 0.012;

    this.renderer.render(this.scene, this.camera);
  }
}

// ── Register page mini scene ──
class MiniScene {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas || typeof THREE === 'undefined') return;

    this.clock = new THREE.Clock();
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.scene  = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, this.canvas.offsetWidth / this.canvas.offsetHeight, 0.1, 100);

    this.renderer.setSize(this.canvas.offsetWidth, this.canvas.offsetHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping        = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.3;
    this.camera.position.z = 5;

    const a = new THREE.AmbientLight(0x111133, 0.5);
    const p1 = new THREE.PointLight(0xffd580, 30, 20);
    p1.position.set(4, 3, 5);
    const p2 = new THREE.PointLight(0x6644cc, 15, 15);
    p2.position.set(-4, -3, 3);
    this.scene.add(a, p1, p2);

    const geo  = new THREE.TorusKnotGeometry(1.4, 0.45, 180, 28, 2, 3);
    const mat  = new THREE.MeshPhysicalMaterial({
      color: 0xc97b30, metalness: 1, roughness: 0.08,
      clearcoat: 0.6, emissive: 0x5a2500, emissiveIntensity: 0.1,
    });
    this.knot = new THREE.Mesh(geo, mat);
    this.scene.add(this.knot);

    const count = 600;
    const pGeo  = new THREE.BufferGeometry();
    const pPos  = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pPos[i * 3]     = (Math.random() - 0.5) * 20;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 20;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    this.pts = new THREE.Points(pGeo, new THREE.PointsMaterial({
      size: 0.04, color: 0xf5c842, transparent: true, opacity: 0.5,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.scene.add(this.pts);

    this._animate();
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const t = this.clock.getElapsedTime();
    this.knot.rotation.x = t * 0.25;
    this.knot.rotation.y = t * 0.38;
    this.pts.rotation.y  = t * 0.05;
    this.renderer.render(this.scene, this.camera);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (typeof THREE === 'undefined') { console.warn('Three.js yuklanmadi'); return; }
  if (document.getElementById('bg-canvas'))  window._oxfordScene = new OxfordScene('bg-canvas');
  if (document.getElementById('mini-canvas')) window._miniScene  = new MiniScene('mini-canvas');
});
