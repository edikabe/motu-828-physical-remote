import * as T from 'three';
import { RoundedBoxGeometry } from '/three/RoundedBoxGeometry.js';
import { ids, outputs, displayDb } from './volume.js';

// Quelle disposition permet de changer de sortie puis de régler le niveau d’une main ?
export const variants = { A: 'Studio', B: 'Accès direct', C: 'Compacte' };
const cyan = '#52f5df';
const orange = '#ff912e';
const tau = Math.PI * 2;

function paint(w, h, draw, density = 144) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * density);
  canvas.height = Math.ceil(h * density);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / w, canvas.height / h);
  draw(ctx, w, h);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function rect(c, x, y, w, h, r, color) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}

function text(c, value, x, y, size, color = '#eff3f6', align = 'center', weight = 600) {
  c.fillStyle = color;
  c.font = `${weight} ${size * 100}px Arial, sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.save();
  c.scale(.01, .01);
  c.fillText(value, x * 100, y * 100);
  c.restore();
}

function gradient(g, colors) {
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}

function metal(c, w, h) {
  const g = gradient(c.createLinearGradient(0, 0, w * .68, h), ['#555b62', '#40454c', '#34393e', '#272b30']);
  rect(c, 0, 0, w, h, .55, g);
  const image = c.getImageData(0, 0, c.canvas.width, c.canvas.height);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = Math.random() * 15 - 7;
    for (let j = 0; j < 3; j++) image.data[i + j] += n;
  }
  c.putImageData(image, 0, 0);
}

function dial(c, w) {
  const r = w / 2;
  c.translate(r, r);
  const shine = gradient(c.createConicGradient(-.86, 0, 0), [
    '#e9e9e7', '#b3b6ba', '#84888f', '#c4c6c6', '#f4f4f3', '#aeafb1', '#80838a', '#b3b6b9', '#e9e9e7',
  ]);
  rect(c, -r, -r, w, w, r, shine);
  for (let i = 1; i < 228; i++) {
    c.beginPath();
    c.arc(0, 0, r * i / 228, 0, tau);
    c.lineWidth = .005;
    c.strokeStyle = `rgba(20,25,30,${Math.random() * .24})`;
    c.stroke();
  }
  c.lineWidth = .017;
  c.strokeStyle = '#ffffffab';
  c.stroke();
}

const meterOffsets = [.39, .27];
const meterWidth = .055, meterHeight = 1.06;

function display(c, w, h, state) {
  const { output, db } = state;
  const compact = w < 8;
  rect(c, 0, 0, w, h, .16, gradient(c.createLinearGradient(0, 0, 0, h), ['#181e24', '#080d12', '#091014']));
  c.save();
  if (compact) c.scale(.82, 1);
  c.transform(1, 0, -.19, 1, .14, 0);
  text(c, 'MOTU', 1.03, h * .41, .42, '#f4f5f6', 'center', 1000);
  text(c, '8 2 8', 1.04, h * .66, .235, '#bdc4ca');
  c.restore();
  const divider = compact ? 1.67 : 2.04;
  rect(c, divider, .36, .013, h - .72, 0, '#394147');
  const active = [state.mute && 'MUTE', state.mono && 'MONO'].filter(Boolean).join('  ·  ');
  text(c, active || `OUTPUT  0${ids.indexOf(output) + 1}`, divider + .33, h * .34, .18, active ? orange : cyan, 'left');
  text(c, outputs[output], divider + .31, h * .64, w < 7 ? .264 : compact ? .32 : .36, '#f3f8fa', 'left');
  c.shadowBlur = 16;
  c.shadowColor = '#2cffe53b';
  text(c, displayDb(db), w - 1.04, h * .53, w < 7 ? .69 : .92, cyan, 'right', 500);
  text(c, 'dB', w - .96, h * .63, .26, cyan, 'left', 500);
  c.shadowBlur = 0;
  for (const offset of meterOffsets) {
    rect(c, w - offset - meterWidth / 2, (h - meterHeight) / 2, meterWidth, meterHeight, .02, '#243738');
  }
  const reflection = gradient(c.createLinearGradient(0, 0, w, h), ['#ffffff0d', '#ffffff00', '#ffffff08']);
  rect(c, 0, 0, w, h, .16, reflection);
}

function arc(c, w, h, { db }) {
  c.translate(w / 2, h / 2);
  const angle = Math.PI * 1.5 / 48;
  for (let i = 0; i <= 48; i++) {
    c.save();
    c.rotate((i - 24) * angle);
    const lit = db != null && i < Math.round((100 + db) * .49);
    if (lit) {
      c.shadowColor = '#00ffe5';
      c.shadowBlur = 15;
    }
    rect(c, -.052, -2.35, .104, .235, .04, lit ? cyan : '#171d21');
    c.shadowBlur = 0;
    if (i % 4 === 0) rect(c, -.012, -2.53, .024, .085, .01, '#a8afb4');
    c.restore();
  }
  text(c, '−', -1.53, 1.93, .35);
  text(c, '+', 1.53, 1.93, .32);
  text(c, 'V O L U M E', 0, 2.38, .186, '#d7dbde');
}

export function createModel(stage, onSelect, onTurn, onToggle) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.append(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1, .1, 500);
  camera.up.set(0, 0, 1);
  const body = new T.Group();
  scene.add(body, new T.HemisphereLight(0xffffff, 0xa2acbe, 1.4));
  for (const [x, y, z, intensity] of [[-5, 3, 6, 2.25], [5, -2, 3, .9]]) {
    const light = new T.DirectionalLight(0xffffff, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const targets = [];
  const dynamic = [];
  const bars = [];
  let width, height, knob, state, pitch = .45, yaw = -.12;

  function mesh(geometry, material, x, y, z, parent = body) {
    const item = new T.Mesh(geometry, material);
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }

  function finish(color, gloss = 25) {
    return new T.MeshPhongMaterial({ color, shininess: gloss, specular: 0x292929 });
  }

  function slab(w, h, depth, radius, x, y, z, color, bevel = .04) {
    const shape = new T.Shape();
    const a = w / 2, b = h / 2, r = radius;
    shape.absarc(a - r, b - r, r, 0, Math.PI / 2);
    shape.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI);
    shape.absarc(-a + r, -b + r, r, Math.PI, 1.5 * Math.PI);
    shape.absarc(a - r, -b + r, r, 1.5 * Math.PI, tau);
    shape.closePath();
    const geometry = new T.ExtrudeGeometry(shape, { depth, bevelSegments: 4, bevelSize: bevel, bevelThickness: bevel });
    return mesh(geometry, finish(color), x, y, z - depth - bevel);
  }

  function plane(w, h, x, y, z, draw, parent = body, density) {
    const map = paint(w, h, draw, density);
    const item = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), x, y, z, parent);
    // Draw decals after their surfaces even when tilted away from the camera.
    item.renderOrder = parent === body ? z : 2;
    return item;
  }

  function panel(w, h, x, y, z, draw) {
    const item = plane(w, h, x, y, z, () => {});
    dynamic.push(() => {
      const map = item.material.map;
      const c = map.image.getContext('2d');
      c.clearRect(0, 0, w, h);
      c.save();
      draw(c, w, h, state);
      c.restore();
      map.needsUpdate = true;
    });
  }

  function shadow(w, h, r, x, y, z, blur, opacity) {
    const pad = blur * 3;
    plane(w + pad * 2, h + pad * 2, x, y, z, c => {
      c.filter = `blur(${blur * 48}px)`;
      rect(c, pad, pad, w, h, r, `rgba(11,15,21,${opacity})`);
    }, body, 48);
  }

  function hit(label, x, y, z, w, h, action) {
    const el = document.createElement('button');
    el.className = 'hit';
    el.setAttribute('aria-label', label);
    el.disabled = !action;
    el.onclick = action;
    stage.append(el);
    targets.push({ el, x, y, z, w, h });
    return el;
  }

  function key(x, y, label, action, w = 1.52, h = 1.04, id) {
    const mode = label === 'MUTE' || label === 'MONO' ? label.toLowerCase() : null;
    if (mode) action = () => onToggle(mode);
    shadow(w, h, .17, x + .03, y - .1, .022, .09, .85);
    slab(w, h, .036, .17, x, y, .06, 0x090b0d);
    const cap = mesh(new RoundedBoxGeometry(w - .08, h - .08, .22, 4, .103), finish(0x383d43), x, y, .158);
    panel(w, h, x, y, .275, (c, w, h, s) => {
      const active = id && id === s.output;
      if (label === '‹' || label === '›') {
        c.translate(w / 2, h / 2);
        c.scale(label === '‹' ? -1 : 1, 1);
        c.beginPath();
        c.moveTo(-.07, -.15);
        c.lineTo(.1, 0);
        c.lineTo(-.07, .15);
        c.lineWidth = .052;
        c.strokeStyle = '#eef1f3';
        c.stroke();
      } else {
        let led = active ? cyan : '#191d21';
        if (mode) {
          const enabled = s[mode];
          el.disabled = enabled == null;
          if (el.disabled) {
            el.removeAttribute('aria-pressed');
            el.title = `${label} indisponible`;
            cap.material.color.setHex(0x383d43);
          } else {
            el.setAttribute('aria-pressed', enabled);
            el.title = `${label} ${enabled ? 'actif' : 'inactif'}`;
            led = enabled ? orange : '#58ff88';
            c.shadowColor = led;
            c.shadowBlur = 17;
          }
        }
        rect(c, w / 2 - .215, h * .245, .43, .087, .04, led);
        c.shadowBlur = 0;
        text(c, label, w / 2, h * .615, .205, active ? cyan : el.disabled ? '#acb1b8' : '#fff');
      }
    });
    const name = id ? outputs[id] : label === '‹' ? 'Sortie précédente' : label === '›' ? 'Sortie suivante' : label;
    const el = hit(name, x, y, .27, w, h, action);
    el.onpointerenter = () => { if (!el.disabled) { cap.material.color.setHex(0x545b62); render(); } };
    el.onpointerleave = () => { cap.material.color.setHex(0x383d43); render(); };
  }

  function screen(x, y, w) {
    slab(w, 1.74, .065, .18, x, y, .096, 0x090c0f, .033);
    const glass = w - .06;
    panel(glass, 1.68, x, y, .102, display);
    for (const offset of meterOffsets) {
      // Scale only the two strips, not the screen texture or the illuminated dial.
      const bar = plane(meterWidth, meterHeight, x + glass / 2 - offset, y - meterHeight / 2, .106,
        (c, w, h) => rect(c, 0, 0, w, h, .02, '#ffffff'));
      bar.material.color.set(cyan);
      bar.geometry.translate(0, meterHeight / 2, 0);
      bar.scale.y = 0;
      bars.push(bar);
    }
  }

  function encoder(x, y) {
    panel(5.18, 5.18, x, y, .045, arc);
    shadow(3.88, 3.88, 1.94, x + .1, y - .21, .033, .16, .95);
    const cylinder = (r, h, z, color) => {
      const item = mesh(new T.CylinderGeometry(r, r, h, 128), finish(color, 55), x, y, z);
      item.rotation.x = Math.PI / 2;
      return item;
    };
    cylinder(2.02, .08, .078, 0x101316);
    cylinder(1.913, .075, .15, 0x08090c);
    cylinder(1.823, .41, .385, 0x85878a);
    const grooves = new T.InstancedMesh(new T.CylinderGeometry(.019, .019, .37, 6), finish(0x46484c), 186);
    for (let i = 0; i < grooves.count; i++) {
      const angle = tau * i / grooves.count;
      grooves.setMatrixAt(i, new T.Matrix4().makeRotationX(Math.PI / 2).setPosition(1.82 * Math.sin(angle), 1.82 * Math.cos(angle), .38));
    }
    grooves.position.set(x, y, 0);
    body.add(grooves);
    cylinder(1.83, .062, .59, 0xd5d6d8);
    cylinder(1.775, .026, .633, 0xaaaaaa);
    plane(3.55, 3.55, x, y, .65, dial, body, 220);
    knob = new T.Group();
    body.add(knob);
    knob.position.set(x, y, .661);
    plane(.11, .38, 0, 1.45, 0, (c, w, h) => rect(c, 0, 0, w, h, .04, '#25292c'), knob);
    const el = hit('Volume', x, y, .62, 3.86, 3.86, () => {});
    el.classList.add('dial');
    el.setAttribute('role', 'slider');
    el.setAttribute('aria-valuemin', '-100');
    el.setAttribute('aria-valuemax', '0');
    let last, dragOutput, wheelTime = -Infinity;
    el.onwheel = e => {
      e.preventDefault();
      if (!e.deltaY || e.ctrlKey || e.timeStamp - wheelTime < 95) return;
      wheelTime = e.timeStamp;
      onTurn(-Math.sign(e.deltaY));
    };
    el.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      dragOutput = state.output;
      last = e.clientX - e.clientY;
    };
    el.onpointermove = e => {
      if (!el.hasPointerCapture(e.pointerId)) return;
      if (dragOutput !== state.output || state.db == null) return el.releasePointerCapture(e.pointerId);
      const pos = e.clientX - e.clientY;
      if (Math.abs(pos - last) < 9) return;
      onTurn(Math.sign(pos - last));
      last = pos;
    };
  }

  function layout(variant) {
    for (const { el } of targets) el.remove();
    state = null;
    targets.length = dynamic.length = bars.length = 0;
    body.traverse(item => {
      item.geometry?.dispose();
      item.material?.map?.dispose();
      item.material?.dispose();
      if (item.isInstancedMesh) item.dispose();
    });
    body.clear();
    [width, height] = { A: [10, 8.38], B: [14.9, 6.4], C: [7.4, 10.1] }[variant];
    shadow(width, height, .65, .22, -.46, -1.44, .54, .31);
    shadow(width - .13, height - .1, .58, .04, -.11, -1.42, .16, .54);
    slab(width - .22, height - .22, .2, .54, 0, 0, -1.1, 0x17181a, .06);
    slab(width, height, .9, .55, 0, 0, -.105, 0x31343a, .083);
    slab(width, height, .045, .55, 0, 0, 0, 0x62676c, .046);
    plane(width, height, 0, 0, .011, metal);
    const prev = () => onSelect(-1), next = () => onSelect(1);
    if (variant === 'A') {
      screen(0, 2.76, 8.93);
      encoder(0, -.95);
      for (const side of [-1, 1]) {
        plane(2, .4, side * 3.68, .68, .025, c => text(c, side < 0 ? 'O U T P U T' : 'M O D E', 1, .2, .171, '#d3d8de'));
      }
      key(-3.68, -.42, '‹', prev); key(-3.68, -1.92, '›', next);
      key(3.68, -.42, 'MUTE'); key(3.68, -1.92, 'MONO');
    } else if (variant === 'B') {
      screen(-3.1, 1.73, 7.55);
      encoder(4.21, 0);
      key(.03, -1.95, 'MONO', null, 1.26); key(-1.51, -1.95, 'MUTE', null, 1.26);
      const names = ['MON', 'HP 1', 'HP 2', '1–2', '3–4', '5–6', '7–8', '9–10'];
      ids.forEach((id, i) => key(-6.19 + i % 5 * 1.55, -.44 - Math.floor(i / 5) * 1.51, names[i], () => onSelect(id), 1.26, 1.04, id));
    } else {
      screen(0, 3.66, 6.6);
      encoder(0, -.16);
      key(-2.51, -3.72, '‹', prev, 1.39); key(-.84, -3.72, '›', next, 1.39);
      key(.84, -3.72, 'MUTE', null, 1.39); key(2.51, -3.72, 'MONO', null, 1.39);
    }
    resize();
  }

  function render() {
    renderer.render(scene, camera);
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    const distance = Math.max((height + 1.55) * 2.38, (width + 1.5) * 2.45 / camera.aspect);
    const center = -1.35 * Math.sin(pitch);
    camera.position.set(0, center - Math.sin(pitch) * distance, Math.cos(pitch) * distance);
    camera.lookAt(0, center, -.33);
    camera.updateProjectionMatrix();
    body.rotation.z = yaw;
    render();
    for (const t of targets) {
      const p = new T.Vector3(t.x, t.y, t.z).applyMatrix4(body.matrixWorld).project(camera);
      const depth = -new T.Vector3(t.x, t.y, t.z).applyMatrix4(body.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
      const scale = h / (2 * Math.tan(camera.fov * Math.PI / 360) * depth);
      Object.assign(t.el.style, {
        left: `${(p.x + 1) * w / 2}px`, top: `${(1 - p.y) * h / 2}px`,
        width: `${t.w * scale}px`, height: `${t.h * scale * Math.cos(pitch)}px`,
        transform: `translate(-50%, -50%) rotate(${-yaw}rad)`,
      });
    }
  }

  new ResizeObserver(resize).observe(stage);
  return {
    layout,
    meter(levels, colors) {
      let changed = false;
      bars.forEach((bar, i) => {
        const color = colors?.[i] ?? cyan;
        if (!bar.material.color.equals(new T.Color(color))) {
          bar.material.color.set(color);
          changed = true;
        }
        const height = (levels?.[i] ?? 0) / 100;
        if (height === bar.scale.y) return;
        bar.scale.y = height;
        changed = true;
      });
      if (changed) render();
    },
    view(top) {
      pitch = top ? .001 : .45;
      yaw = top ? 0 : -.12;
      resize();
    },
    update(next) {
      if (state?.output === next.output && state.db === next.db && state.mute === next.mute && state.mono === next.mono) return;
      state = next;
      knob.rotation.z = state.db == null ? 0 : -(state.db + 50) * Math.PI * 1.5 / 100;
      knob.visible = state.db != null;
      const dial = stage.querySelector('.dial');
      dial.disabled = state.db == null;
      dial.setAttribute('aria-valuetext', `${outputs[state.output]} : ${displayDb(state.db)} dB`);
      if (dial.disabled) dial.removeAttribute('aria-valuenow');
      else dial.setAttribute('aria-valuenow', state.db);
      for (const draw of dynamic) draw();
      render();
    },
  };
}
