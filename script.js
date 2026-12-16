(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const g = window.gsap;

  // Spider web as SVG paths: 16 spokes and sagging rings
  function web(radius, rings) {
    const n = 16, pt = (r, i) => `${(r * Math.cos(i * 2 * Math.PI / n)).toFixed(1)} ${(r * Math.sin(i * 2 * Math.PI / n)).toFixed(1)}`;
    let out = '';
    for (let i = 0; i < n; i++) out += `<path stroke="#fff" d="M0 0L${pt(radius, i)}"/>`;
    for (let k = 1; k <= rings; k++) {
      const r = radius * k / rings;
      let d = `M${pt(r, 0)}`;
      for (let i = 0; i < n; i++) d += `Q${pt(r * .84, i + .5)} ${pt(r, i + 1)}`;
      out += `<path stroke="${k % 2 ? '#fff' : '#e50914'}" d="${d}"/>`;
    }
    return out;
  }

  const button = document.querySelector('.web-btn .web');
  const spider = '<g class="spider"><path d="M0 -95V-14"/><ellipse cy="9" rx="9" ry="13"/><circle cy="-9" r="6"/>' + [-1, 1].map(s => `<g transform="scale(${s} 1)"><path d="M5 -10L19 -23L22 -40M6 -5L27 -12L40 -25M7 1L28 7L40 25M5 8L20 22L23 42"/></g>`).join('') + '</g>';

  // Entrance animations
  if (g && !still) {
    g.from('.rise', { y: 50, opacity: 0, duration: 1, stagger: .12, ease: 'power3.out' });
    g.from('.hero-art img', { opacity: 0, scale: 1.5, duration: 1.1, ease: 'expo.out' });
    g.from('.card', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, stagger: .2, delay: .4, ease: 'power3.inOut', clearProps: 'clipPath' });
  }

  // Web-spreading transition between pages
  const wipe = document.getElementById('wipe');
  let leaving = false;
  document.querySelectorAll('[data-go]').forEach(link => link.addEventListener('click', e => {
    if (!g || still || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (leaving) return;
    leaving = true;
    const box = link.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const size = Math.hypot(innerWidth, innerHeight) * 1.3;
    wipe.innerHTML = `<g transform="translate(${x} ${y})"><g class="grow">${web(100, 9)}</g></g>`;
    wipe.style.visibility = 'visible';
    g.fromTo(wipe.querySelector('.grow'), { scale: 0, svgOrigin: '0 0' }, { scale: size / 100, svgOrigin: '0 0', duration: .9, ease: 'power2.in' });
    wipe.querySelectorAll('path').forEach(p => p.setAttribute('vector-effect', 'non-scaling-stroke'));
    g.to(wipe, { backgroundColor: '#050505', duration: .35, delay: .7, onComplete: () => location.href = link.href });
  }));
  // Reset if the browser restores this page with the Back button
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

  // Three.js particles, webs and mouse parallax
  if (!window.THREE) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('bg'), alpha: true, antialias: true }); }
  catch (err) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, .1, 100);
  camera.position.z = 12;

  function dots(count, color, size) {
    const pos = new Float32Array(count * 3).map(() => (Math.random() - .5) * 30);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const cloud = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(cloud);
    return cloud;
  }
  const red = dots(innerWidth < 700 ? 250 : 600, 0x5c080e, .09);
  const neon = dots(40, 0x2457ff, .07);

  function web3d(x, y, z, r) {
    const pts = [], at = (rad, i) => new THREE.Vector3(Math.cos(i * Math.PI / 6) * rad, Math.sin(i * Math.PI / 6) * rad, 0);
    for (let i = 0; i < 12; i++) {
      pts.push(at(0, i), at(r, i));
      for (let k = 1; k <= 6; k++) pts.push(at(r * k / 6, i), at(r * k / 6, i + 1));
    }
    const mesh = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .09 }));
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  }
  const webs = [web3d(-9, 5, -4, 7), web3d(10, -6, -7, 9)];

  // Fast coloured 3D speed lines and waving ribbons (first page only)
  const hues = [0x4a070c, 0x2a47b8, 0x5b2a9e, 0x8c8c9e, 0x1596b0].map(h => new THREE.Color(h));
  const glow = { vertexColors: true, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false };
  const COUNT = innerWidth < 700 ? 110 : 240;
  const pos = new Float32Array(COUNT * 6), col = new Float32Array(COUNT * 6);
  const place = (i, z) => {
    const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 12;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    pos.set([x, y, z, x, y, z + 2], i * 6);
  };
  for (let i = 0; i < COUNT; i++) {
    place(i, -55 * Math.random());
    const c = hues[i % hues.length];
    col.set([0, 0, 0, c.r, c.g, c.b], i * 6);
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  lineGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const speedLines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial(glow));
  scene.add(speedLines);
  const ribbons = Array.from({ length: 15 }, (_, i) => {
    const geo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 90 }, () => new THREE.Vector3()));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: hues[i % 5], transparent: true, opacity: .55, blending: THREE.AdditiveBlending }));
    scene.add(line);
    return line;
  });
  let speed = 1.8;
  function animateHome(t, show) {
    speedLines.visible = show;
    ribbons.forEach(r => r.visible = show);
    if (!show) { speed = 1.8; return; }
    speed += (.3 - speed) * .012;
    for (let i = 0; i < COUNT; i++) {
      pos[i * 6 + 2] += speed;
      pos[i * 6 + 5] = pos[i * 6 + 2] + 1 + speed * 4;
      if (pos[i * 6 + 2] > 12) place(i, -55);
    }
    lineGeo.attributes.position.needsUpdate = true;
    ribbons.forEach((line, i) => {
      const p = line.geometry.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const x = (k / (p.count - 1) - .5) * 34;
        p.setXYZ(k, x, -5 + Math.sin(x * .35 + t * .003 + i * .25) * 1.6 + i * .12, Math.cos(x * .25 + t * .002 + i * .4) * 3);
      }
      p.needsUpdate = true;
    });
  }

  let mx = 0, my = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  const art = document.querySelector('.hero-art');
  function frame(t) {
    camera.position.x += (mx * 2.5 - camera.position.x) * .04;
    camera.position.y += (-my * 2 - camera.position.y) * .04;
    camera.lookAt(0, 0, 0);
    red.rotation.y = t * .00003;
    red.position.y = Math.sin(t * .0003) * .6;
    neon.rotation.y = -t * .00005;
    webs.forEach((w, i) => w.rotation.z = t * (i ? -.00004 : .00005));
    if (art) art.style.transform = `perspective(900px) rotateY(${camera.position.x * 4}deg) rotateX(${-camera.position.y * 3}deg) scale(1.06)`;
    const home = !!art && !art.closest('[hidden]');
    webs.forEach(w => w.visible = !home);
    animateHome(t, home);
    renderer.render(scene, camera);
    if (!still) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
addEventListener('pointermove', e => {
  const s = document.documentElement.style;
  s.setProperty('--x', `${e.clientX / innerWidth * 100}%`);
  s.setProperty('--y', `${e.clientY / innerHeight * 100}%`);
});
