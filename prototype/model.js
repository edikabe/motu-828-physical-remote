import { diagonal, levelText, t } from './i18n.js';
import * as T from 'three';
import { RoundedBoxGeometry } from '../three/RoundedBoxGeometry.js';
import { palettes } from './palettes.js';
import { ids, outputs, displayDb } from './volume.js';

// Quelle disposition permet de changer de sortie puis de régler le niveau d’une main ?
// Zone active en mm ; une unité du modèle représente 10 mm.
export const variants = {
  A: { name: t('studio'), screen: [88.7, 16.8] },
  B: { name: t('direct'), screen: [74.9, 16.8] },
  C: { name: t('compact'), screen: [65.4, 16.8] },
  D: { name: `${t('studio')} ${diagonal}`, screen: [44.22, 19.8] },
};
export const views = {
  '3d': [t('3d'), .45, -.12],
  top: [t('top'), .001, 0],
  left: [t('left'), .78, .58],
  right: [t('right'), .78, -.58],
  front: [t('front'), 1.02, 0],
  rear: [t('rear'), 1.34, Math.PI],
  bottom: [t('bottom'), 2.8, 0],
};
const pal = { ...palettes.mint };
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

// Polices système proches de la façade MOTU (logo à empattements gras, « 828 » large) : aucune police à embarquer.
const logoFont = "Bevan, Clarendon, Rockwell, 'Bookman Old Style', Georgia, serif";
const wideFont = "Michroma, Eurostile, 'Arial Black', 'Helvetica Neue', Arial, sans-serif";

function text(c, value, x, y, size, color = '#eff3f6', align = 'center', weight = 600, family = 'Arial, sans-serif') {
  c.fillStyle = color;
  c.font = `${weight} ${size * 100}px ${family}`;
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
  const g = gradient(c.createLinearGradient(0, 0, w * .68, h), pal.plate);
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
  const shine = gradient(c.createConicGradient(-.86, 0, 0), pal.knob);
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
  text(c, 'MOTU', 1.03, h * .41, .4, '#f4f5f6', 'center', 900, logoFont);
  text(c, '828', 1.03, h * .68, .27, '#bdc4ca', 'center', 900, wideFont);
  c.restore();
  const divider = compact ? 1.67 : 2.04;
  rect(c, divider, .36, .013, h - .72, 0, '#394147');
  const active = [state.mute && 'MUTE', state.mono && 'MONO'].filter(Boolean).join('  ·  ');
  text(c, active || `OUTPUT  0${ids.indexOf(output) + 1}`, divider + .33, h * .34, .18, active ? pal.warn : pal.accent, 'left');
  text(c, outputs[output], divider + .31, h * .64, w < 7 ? .264 : compact ? .32 : .36, '#f3f8fa', 'left');
  c.shadowBlur = 16;
  c.shadowColor = pal.accent + '3b';
  text(c, displayDb(db), w - 1.04, h * .53, w < 7 ? .58 : .76, pal.accent, 'right', 500);
  text(c, 'dB', w - .96, h * .63, .26, pal.accent, 'left', 500);
  c.shadowBlur = 0;
  for (const offset of meterOffsets) {
    rect(c, w - offset - meterWidth / 2, (h - meterHeight) / 2, meterWidth, meterHeight, .02, '#243738');
  }
  const reflection = gradient(c.createLinearGradient(0, 0, w, h), ['#ffffff0d', '#ffffff00', '#ffffff08']);
  rect(c, 0, 0, w, h, .16, reflection);
}

function waveshare(c, w, h, { output, db, mute, mono }) {
  rect(c, 0, 0, w, h, .16, '#020506');
  rect(c, .27, .31, .095, .095, .048, db == null ? '#788182' : pal.accent);
  text(c, outputs[output], .5, .37, .28, '#eef5f7', 'left', 700);
  if (mute) text(c, 'MUTE', 4.1, mono ? .24 : .37, .16, pal.warn, 'right', 500);
  if (mono) text(c, 'MONO', 4.1, mute ? .48 : .37, .16, pal.warn, 'right', 500);
  rect(c, .27, .655, 3.83, .012, 0, '#263538');
  text(c, displayDb(db), 2.4, 1.34, .88, pal.accent, 'right', 600);
  text(c, 'dB', 2.52, 1.53, .33, pal.accent, 'left', 500);
  // Plus marqué que sur A : un reflet à 5 % ne se voit pas sur le noir pur de l’AMOLED.
  rect(c, 0, 0, w, h, .16, gradient(c.createLinearGradient(0, 0, w, h), ['#ffffff26', '#ffffff00', '#ffffff12']));
}

function arc(c, w, h, { db }) {
  c.translate(w / 2, h / 2);
  const angle = Math.PI * 1.5 / 48;
  for (let i = 0; i <= 48; i++) {
    c.save();
    c.rotate((i - 24) * angle);
    const lit = db != null && i < Math.round((100 + db) * .49);
    if (lit) {
      c.shadowColor = pal.arc;
      c.shadowBlur = 15;
    }
    rect(c, -.052, -2.35, .104, .235, .04, lit ? pal.arc : pal.arcOff);
    c.shadowBlur = 0;
    if (i % 4 === 0) rect(c, -.012, -2.53, .024, .085, .01, pal.label);
    c.restore();
  }
  text(c, '−', -1.53, 1.93, .35, pal.label);
  text(c, '+', 1.53, 1.93, .32, pal.label);
  text(c, 'V O L U M E', 0, 2.38, .186, pal.label);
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
  for (const [x, y, z, intensity] of [[-5, 3, 6, 2.25], [5, -2, 3, .9], [-3, 4, -6, 2.2]]) {
    const light = new T.DirectionalLight(0xffffff, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const targets = [];
  const dynamic = [];
  const bars = [];
  const caps = [];
  let width, height, state, variantId;
  let [, pitch, yaw] = views['3d'];

  function mesh(geometry, material, x, y, z) {
    const item = new T.Mesh(geometry, material);
    item.position.set(x, y, z);
    body.add(item);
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

  function plane(w, h, x, y, z, draw, density) {
    const map = paint(w, h, draw, density);
    const item = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), x, y, z);
    // Draw decals after their surfaces even when tilted away from the camera.
    item.renderOrder = z;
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
    }, 48);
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

  let modeLabelSize;
  function key(x, y, label, action, w = 1.52, h = 1.04, id) {
    const mode = label === 'MUTE' || label === 'MONO' ? label.toLowerCase() : null;
    if (mode) action = () => onToggle(mode);
    shadow(w, h, .17, x + .03, y - .1, .022, .09, .85);
    slab(w, h, .036, .17, x, y, .06, 0x090b0d);
    const cap = mesh(new RoundedBoxGeometry(w - .08, h - .08, .22, 4, .103), finish(pal.cap), x, y, .158);
    caps.push(cap);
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
        let led = active ? pal.accent : '#191d21';
        if (mode) {
          const enabled = s[mode];
          el.disabled = enabled == null;
          if (el.disabled) {
            el.removeAttribute('aria-pressed');
            el.title = `${label} ${t('unavailable')}`;
            cap.material.color.setHex(pal.cap);
          } else {
            el.setAttribute('aria-pressed', enabled);
            el.title = `${label} ${t(enabled ? 'active' : 'inactive')}`;
            led = enabled ? pal.warn : '#58ff88';
            c.shadowColor = led;
            c.shadowBlur = 17;
          }
        }
        rect(c, w / 2 - .215, h * .245, .43, .087, .04, led);
        c.shadowBlur = 0;
        text(c, label, w / 2, h * .615, mode ? modeLabelSize : .205, active ? pal.accent : el.disabled ? '#acb1b8' : '#fff');
      }
    });
    const name = id ? `${t('output')} ${outputs[id]}`
      : label === '‹' ? t('previousOutput') : label === '›' ? t('nextOutput') : label;
    const el = hit(name, x, y, .27, w, h, action);
    el.onpointerenter = () => { if (!el.disabled) { cap.material.color.setHex(pal.hover); render(); } };
    el.onpointerleave = () => { cap.material.color.setHex(pal.cap); render(); };
  }

  function screen(x, y, variant) {
    const [w, h] = variants[variant].screen.map(mm => mm / 10);
    const oled = variant === 'D';
    const rim = oled ? .18 : .06;
    slab(w + rim, h + rim, .065, oled ? .21 : .18, x, y, .096, 0x090c0f, .033);
    panel(w, h, x, y, .102, oled ? waveshare : display);
    const xs = oled ? [3.725, 3.955] : meterOffsets.map(offset => w - offset);
    const barWidth = oled ? .15 : meterWidth, barHeight = oled ? .96 : meterHeight;
    const bottom = oled ? h / 2 - 1.75 : -barHeight / 2;
    for (const center of xs) {
      const barX = x - w / 2 + center;
      if (oled) {
        const barY = y + bottom + barHeight / 2;
        plane(barWidth, barHeight, barX, barY, .104, (c, w, h) => rect(c, 0, 0, w, h, .02, '#1a3030'));
        plane(barWidth, barHeight, barX, barY, .108, (c, w, h) => {
          for (let i = 1; i < 18; i++) rect(c, 0, i * h / 18, w, .01, 0, '#020506');
        });
      }
      // Scale only the two strips, not the screen texture or the illuminated dial.
      const bar = plane(barWidth, barHeight, barX, y + bottom, .106,
        (c, w, h) => rect(c, 0, 0, w, h, .02, '#ffffff'));
      bar.material.color.set(pal.accent);
      bar.geometry.translate(0, barHeight / 2, 0);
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
    body.userData.dial = plane(3.55, 3.55, x, y, .65, dial, 220);
    const el = hit(t('volume'), x, y, .62, 3.86, 3.86, () => {});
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
    variantId = variant;
    for (const { el } of targets) el.remove();
    state = null;
    targets.length = dynamic.length = bars.length = caps.length = 0;
    body.traverse(item => {
      item.geometry?.dispose();
      item.material?.map?.dispose();
      item.material?.dispose();
      if (item.isInstancedMesh) item.dispose();
    });
    body.clear();
    [width, height] = { B: [14.9, 6.4], C: [7.4, 10.1] }[variant] ?? [10, 8.38];
    shadow(width, height, .65, .22, -.46, -1.64, .54, .31);
    shadow(width - .13, height - .1, .58, .04, -.11, -1.62, .16, .54);
    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) {
        const foot = mesh(new T.CylinderGeometry(.5, .47, .22, 64), finish(0x101113, 5),
          x * (width / 2 - .95), y * (height / 2 - .95), -1.51);
        foot.rotation.x = Math.PI / 2;
      }
    }
    const usb = plane(1.2, .54, 0, height / 2 + .09, -.62, (c, w, h) => {
      rect(c, 0, 0, w, h, h / 2, '#1b1d21');
      rect(c, .08, .07, 1.04, .4, .2, '#adb2b8');
      rect(c, .13, .11, .94, .32, .16, '#050608');
      rect(c, .28, .23, .64, .08, .04, '#71767d');
    });
    usb.rotation.x = -Math.PI / 2;
    body.userData.shell = [
      slab(width - .22, height - .22, .2, .54, 0, 0, -1.1, pal.body[0], .06),
      slab(width, height, .9, .55, 0, 0, -.105, pal.body[1], .083),
      slab(width, height, .045, .55, 0, 0, 0, pal.body[2], .046),
    ];
    body.userData.plate = plane(width, height, 0, 0, .011, metal);
    modeLabelSize = variant === 'D' ? .17 : .205;
    const prev = () => onSelect(-1), next = () => onSelect(1);
    if (variant === 'A' || variant === 'D') {
      screen(0, variant === 'D' ? 2.82 : 2.76, variant);
      if (variant === 'D') {
        plane(1.8, .65, -3.65, 2.82, .025, c => {
          text(c, 'MOTU', .9, .215, .4, pal.label, 'center', 900, logoFont);
          text(c, '828', .9, .55, .27, pal.sub, 'center', 900, wideFont);
        });
      }
      encoder(0, variant === 'D' ? -1.25 : -.95);
      for (const side of [-1, 1]) {
        plane(2, .4, side * 3.68, .68, .025, c => text(c, side < 0 ? 'O U T P U T' : 'M O D E', 1, .2, .171, pal.label));
      }
      key(-3.68, -.42, '‹', prev); key(-3.68, -1.92, '›', next);
      key(3.68, -.42, 'MUTE'); key(3.68, -1.92, 'MONO');
    } else if (variant === 'B') {
      screen(-3.1, 1.73, variant);
      encoder(4.21, 0);
      key(.03, -1.95, 'MONO', null, 1.26); key(-1.51, -1.95, 'MUTE', null, 1.26);
      const names = ['MON', 'HP 1', 'HP 2', '1–2', '3–4', '5–6', '7–8', '9–10'];
      ids.forEach((id, i) => key(-6.19 + i % 5 * 1.55, -.44 - Math.floor(i / 5) * 1.51, names[i], () => onSelect(id), 1.26, 1.04, id));
    } else {
      screen(0, 3.66, variant);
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
    const cos = Math.cos(yaw), sin = Math.sin(yaw), tilt = Math.cos(pitch);
    const spanX = width * Math.abs(cos) + height * Math.abs(sin);
    const spanY = height * Math.abs(cos) + width * Math.abs(sin);
    const distance = Math.max((spanY * Math.abs(tilt) + 1.55 + 1.4 * Math.sin(pitch)) * 2.38,
      (spanX + 1.5) * 2.45 / camera.aspect,
      spanX * 2.25 / camera.aspect + spanY * Math.sin(pitch) / 2);
    const center = -1.35 * Math.sin(pitch);
    camera.position.set(0, center - Math.sin(pitch) * distance, Math.cos(pitch) * distance);
    camera.lookAt(0, center, -.33);
    camera.updateProjectionMatrix();
    body.rotation.z = yaw;
    render();
    for (const t of targets) {
      t.el.style.display = tilt < 0 ? 'none' : '';
      const p = new T.Vector3(t.x, t.y, t.z).applyMatrix4(body.matrixWorld).project(camera);
      const depth = -new T.Vector3(t.x, t.y, t.z).applyMatrix4(body.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
      const scale = h / (2 * Math.tan(camera.fov * Math.PI / 360) * depth);
      Object.assign(t.el.style, {
        left: `${(p.x + 1) * w / 2}px`, top: `${(1 - p.y) * h / 2}px`,
        width: `${t.w * scale}px`, height: `${t.h * scale}px`,
        transform: `translate(-50%, -50%) matrix(${cos},${-sin * tilt},${sin},${cos * tilt},0,0)`,
      });
    }
  }

  new ResizeObserver(resize).observe(stage);
  const api = {
    layout,
    meter(levels, colors) {
      let changed = false;
      bars.forEach((bar, i) => {
        const color = colors?.[i] ?? pal.accent;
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
    palette(id) {
      Object.assign(pal, palettes[id]);
      if (!variantId) return;
      const saved = state;
      layout(variantId);
      if (saved) api.update(saved);
    },
    view(id) {
      [, pitch, yaw] = views[id];
      resize();
    },
    update(next) {
      if (state?.output === next.output && state.db === next.db && state.mute === next.mute && state.mono === next.mono) return;
      state = next;
      const dial = stage.querySelector('.dial');
      dial.disabled = state.db == null;
      dial.setAttribute('aria-valuetext', levelText(state.output, state.db));
      if (dial.disabled) dial.removeAttribute('aria-valuenow');
      else dial.setAttribute('aria-valuenow', state.db);
      for (const draw of dynamic) draw();
      render();
    },
  };
  return api;
}
