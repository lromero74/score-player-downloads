/* The hall: 80 chairs where the 80 dots of the icon are, with the aisle that makes a note. Three.js draws it. It is drawn only while something changes, and not at all when it is out of sight. */
import * as T from './three.min.js';
const AISLE = [[546,250],[550,246],[586,246],[586,263],[592.7,265.2],[607.2,270.1],[621.5,275.4],[635.5,281.2],[649.2,287.5],[662.7,294.2],[675.9,301.3],[688.8,308.9],[701.4,316.8],[713.7,325.2],[725.6,333.9],[737.2,343.0],[748.5,352.5],[759.3,362.3],[769.8,372.5],[779.9,382.9],[789.6,393.7],[798.9,404.7],[807.8,416.1],[816.3,427.6],[824.3,439.4],[831.9,451.5],[839.1,463.7],[845.8,476.2],[852.0,488.8],[857.8,501.6],[863.2,514.5],[868.1,527.5],[872.5,540.7],[876.4,553.9],[874.6,554.7],[869.1,542.2],[863.3,529.8],[857.0,517.7],[850.3,505.9],[843.3,494.2],[835.8,482.8],[828.0,471.7],[819.8,460.8],[811.2,450.2],[802.3,440.0],[793.0,430.0],[783.4,420.4],[773.5,411.1],[763.3,402.1],[752.8,393.5],[742.1,385.2],[731.0,377.3],[719.7,369.8],[708.2,362.7],[696.4,356.0],[684.4,349.7],[672.2,343.8],[659.8,338.3],[647.3,333.2],[634.5,328.6],[621.7,324.4],[608.7,320.6],[595.6,317.3],[586,315.6],
  // Trace the exposed ellipse from its right tangent to the inside edge of the stem.
  ...Array.from({length: 161}, (_, i) => {
    const a = (2*Math.PI-Math.acos(44/84))*i/160;
    return [502+84*Math.cos(a), 694-13*Math.cos(a)+63.625*Math.sin(a)];
  })].map(([x,y]) => [(x-506)/52, (y-706)/52]);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a+(b-a)*t, soft = t => t*t*(3-2*t);

export function hall(canvas, seats, {still, over, pick}) {
  const gl = new T.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'low-power'}); gl.toneMapping = T.NoToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 200), N = seats.length;
  scene.add(new T.HemisphereLight('#e6e8ff', '#5a5fb0', 2.1)); const lamp = new T.DirectionalLight('#fff4dc', 2.4); lamp.position.set(-7, 12, 9); scene.add(lamp);

  /* a chair: seat, back on two posts, four legs, in one shape */
  const box = (w, h, d, x, y, z, tilt = 0) => { const g = new T.BoxGeometry(w, h, d); g.rotateX(tilt); g.translate(x, y, z); return g };
  const parts = [box(.46,.07,.44,0,.42,0), box(.46,.3,.05,0,.86,-.25,-.12), box(.045,.4,.045,-.18,.6,-.215,-.08), box(.045,.4,.045,.18,.6,-.215,-.08), ...[[-.19,-.18],[.19,-.18],[-.19,.18],[.19,.18]].map(([x,z]) => box(.045,.42,.045,x,.2,z))];
  const chair = new T.BufferGeometry(), all = n => { const a = parts.map(g => g.attributes[n].array), out = new Float32Array(a.reduce((s, x) => s+x.length, 0)); let i = 0; for (const x of a) { out.set(x, i); i += x.length } return out };
  chair.setAttribute('position', new T.BufferAttribute(all('position'), 3)); chair.setAttribute('normal', new T.BufferAttribute(all('normal'), 3)); const idx = []; let base = 0; for (const g of parts) { idx.push(...[...g.index.array].map(i => i+base)); base += g.attributes.position.count } chair.setIndex(idx);
  const chairs = new T.InstancedMesh(chair, new T.MeshLambertMaterial(), N);

  /* light on the floor under each chair, and the one who sits there while the instrument sounds */
  // Evaluate light at the pixel so scaling never magnifies a gradient texture.
  const glow = o => {
    const material = new T.MeshBasicMaterial({transparent: true, blending: T.AdditiveBlending, depthWrite: false, ...o});
    material.defines = {USE_UV: ''};
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        vec2 offset = 2.0 * vUv - 1.0;
        float r2 = dot(offset, offset);
        float edge = max(0.0, 1.0 - r2);
        diffuseColor.a *= edge * edge / (1.0 + 6.8 * r2);
      `);
    };
    return material;
  };
  const flat = new T.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI/2), pools = new T.InstancedMesh(flat, glow(), N), orbs = new T.InstancedMesh(new T.SphereGeometry(.17, 20, 14), new T.MeshBasicMaterial(), N), halos = new T.InstancedMesh(new T.PlaneGeometry(1.5, 1.5).translate(0,0,.172), glow(), N);
  const lines = (pts, y) => { const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))), m = new T.Mesh(new T.ShapeGeometry(s, 40).rotateX(-Math.PI/2), new T.MeshBasicMaterial({color: '#ffd45f'})); m.position.y = y; return m };
  const spill = new T.Mesh(new T.PlaneGeometry(20, 14).rotateX(-Math.PI/2), glow({color: '#4a3f9a', opacity: .55})); spill.position.set(0, -.02, -3);
  const stage = new T.Mesh(new T.CircleGeometry(8.6, 80, 0, Math.PI).rotateX(-Math.PI/2), new T.MeshBasicMaterial({color: '#1c1f50'})); stage.position.set(0, -.03, .9);
  const lip = new T.Mesh(new T.PlaneGeometry(17.2, .55), new T.MeshBasicMaterial({color: '#0f1130'})); lip.position.set(0, -.305, .9);
  /* three lights above the stage, seen from the balcony */
  const cone = new T.ConeGeometry(3.4, 15, 48, 12, true), pos = cone.attributes.position; cone.setAttribute('color', new T.Float32BufferAttribute(Array.from({length: pos.count}, (_, i) => Array(3).fill(((pos.getY(i)+7.5)/15)**1.6)).flat(), 3));
  const beams = [[-4.6, -2.6, -.12, '#5cc5d6'], [.3, -3.2, 0, '#ffd45f'], [5.5, -2.6, .16, '#8f7bff']].map(([x, z, lean, color]) => { const b = new T.Mesh(cone, new T.MeshBasicMaterial({color, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide})); b.position.set(x*1.12, 7.4, z); b.rotation.z = lean; scene.add(b); return b });
  scene.add(spill, stage, lip, lines(AISLE, .01), pools, chairs, orbs, halos);
  const reach = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI/2), new T.MeshBasicMaterial()); reach.position.y = .4; reach.updateMatrixWorld();

  const col = seats.map(s => new T.Color(s[2])), face = seats.map(([x, z]) => Math.atan2(-x, 1.2-z)), lit = new Float32Array(N), want = new Float32Array(N), near = new Float32Array(N);
  let W = 0, H = 0, turn = 0, turnTo = 0, rise = 0, riseTo = 0, chosen = -1, asked = 0, seen = true, born = performance.now(), playing = null, hold = 0, was = 0;
  const m = new T.Object3D(), k = new T.Color(), ray = new T.Raycaster(), at = new T.Vector2(), white = new T.Color('#fff'), spot = new T.Vector3(1e3, 0, 0);

  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(W, H, false); cam.aspect = W/H; ask();
  }
  function place() {
    const t = soft(rise), wide = W > 820, tall = mix(.5, 1.52, t);                                                           // from a seat in the balcony to straight above
    const w = wide ? mix(.63, .58, t) : 1, half = Math.tan(cam.fov*Math.PI/360), far = 17.4/2/(half*cam.aspect*w), away = Math.max(far, wide ? 21 : 17/half*.27);
    cam.position.set(Math.sin(turn)*Math.cos(tall)*away, Math.sin(tall)*away, -3+Math.cos(turn)*Math.cos(tall)*away); cam.lookAt(0, 0, -3);
    cam.setViewOffset(W, H, wide ? -W*.215 : 0, wide ? mix(-H*.1, 0, t) : -H*mix(.27, .25, t), W, H); cam.updateMatrixWorld(); for (const b of beams) { b.material.opacity = .085*(1-t)**2; b.visible = wide && t < .98 }
  }
  function draw(now) {
    asked = 0; if (!seen || !W) return; const dt = Math.min(.05, (now-was)/1000 || .016); was = now; let busy = !!playing;
    const ease = 1-Math.exp(-dt*7), fall = 1-Math.exp(-dt*9); if (still) { turn = 0; rise = riseTo } else { turn += (turnTo-turn)*ease; rise += (riseTo-rise)*ease } busy ||= Math.abs(turnTo-turn) > .0005 || Math.abs(riseTo-rise) > .0005;
    place(); const age = (now-born)/1000, wake = !still && age < 4.2 && !playing; busy ||= wake; if (hold && now > hold) { hold = 0; chosen = -1 } busy ||= !!hold;
    for (let i = 0; i < N; i++) {
      const [x, z, , who] = seats[i], d = Math.hypot(x, z); let v = playing ? playing(who) : chosen === who ? .9 : 0;
      if (wake) v = Math.max(v, .8*Math.exp(-((d-age*3.1+1)**2)*1.4)); const by = still ? 0 : Math.exp(-((x-spot.x)**2+(z-spot.z)**2)*.55); near[i] += (by-near[i])*ease;
      want[i] = v; lit[i] += (v-lit[i])*(v > lit[i] ? .55 : fall); if (Math.abs(v-lit[i]) > .004 || Math.abs(by-near[i]) > .004) busy = true;
      const L = lit[i], G = Math.max(L, near[i]*.75); m.position.set(x, 0, z); m.rotation.set(0, face[i], 0); m.scale.setScalar(1); m.updateMatrix(); chairs.setMatrixAt(i, m.matrix); chairs.setColorAt(i, k.copy(col[i]).multiplyScalar(.8+G*.7));
      m.rotation.y = 0; m.position.y = .005; m.scale.setScalar(.75+G*.5); m.updateMatrix(); pools.setMatrixAt(i, m.matrix); pools.setColorAt(i, k.copy(col[i]).multiplyScalar(.16+G*.75));
      const up = .72+(still ? 0 : L*.32), s = L < .03 ? 0 : .45+L*.75; m.position.set(x, up, z); m.scale.setScalar(s); m.updateMatrix(); orbs.setMatrixAt(i, m.matrix); orbs.setColorAt(i, k.copy(col[i]).lerp(white, .35+L*.35)); m.quaternion.copy(cam.quaternion); m.updateMatrix(); halos.setMatrixAt(i, m.matrix); halos.setColorAt(i, k.copy(col[i]).multiplyScalar(L*.6));
    }
    for (const q of [chairs, pools, orbs, halos]) { q.instanceMatrix.needsUpdate = true; q.instanceColor.needsUpdate = true }
    gl.render(scene, cam); if (busy) ask();
  }
  const ask = () => { asked ||= requestAnimationFrame(draw) };
  const find = e => { const b = canvas.getBoundingClientRect(); at.set((e.clientX-b.left)/b.width*2-1, 1-(e.clientY-b.top)/b.height*2); ray.setFromCamera(at, cam); const p = ray.intersectObject(reach)[0]?.point; if (!p) return -1; spot.copy(p); let best = -1, d = .62; for (let i = 0; i < N; i++) { const q = Math.hypot(seats[i][0]-p.x, seats[i][1]-p.z); if (q < d) { d = q; best = i } } return best };
  const zone = canvas.parentElement; let down = null;
  zone.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { turnTo = still ? 0 : (e.clientX/innerWidth-.5)*-.34; const i = e.target === canvas ? find(e) : (spot.set(1e3, 0, 0), -1); canvas.style.cursor = i < 0 ? '' : 'pointer'; over(i < 0 ? null : seats[i][3], e.clientX, e.clientY); ask() } });
  zone.addEventListener('pointerleave', () => { spot.set(1e3, 0, 0); turnTo = 0; over(null); ask() });
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY] }); canvas.addEventListener('click', e => { if (down && Math.hypot(e.clientX-down[0], e.clientY-down[1]) > 12) return; const i = find(e); if (matchMedia('(hover: none)').matches) spot.set(1e3, 0, 0); if (i >= 0) pick(seats[i][3]); ask() });
  new ResizeObserver(size).observe(canvas); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) ask() }).observe(canvas); size(); place(); gl.render(scene, cam);
  return {
    scroll(p) { riseTo = clamp(p); ask() },
    light(who, seconds) { chosen = who; hold = performance.now()+seconds*1000; ask() },
    play(f) { playing = f; if (f) chosen = -1, hold = 0; ask() },
    settle() { born = -1e6; lit.fill(0); turn = turnTo = 0; rise = riseTo; ask() }
  };
}
