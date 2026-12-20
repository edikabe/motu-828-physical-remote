import { createModel, variants } from './model.js';
import { Remote, ids, outputs, displayDb } from './volume.js';

const $ = id => document.getElementById(id);
let audio = new Remote();
let variant = new URLSearchParams(location.search).get('variant');
if (!Object.hasOwn(variants, variant)) variant = 'A';
let session;
let topView = false;

function updateMeter() {
  const { output, db } = audio;
  if (session) {
    const pair = session.meters?.[output];
    const valid = Array.isArray(pair) && pair.length === 2 &&
      pair.every(n => Number.isInteger(n) && n >= 0 && n <= 100);
    return model.meter(!session.message && valid ? pair : null);
  }
  if (!['monitors12', 'headphones1', 'headphones2'].includes(output) || audio.mode('mute')) {
    return model.meter(null);
  }
  const t = performance.now() / 1000;
  const pulse = (100 + db) * (.72 + .18 * Math.sin(t * 7) + .09 * Math.sin(t * 17));
  const left = Math.round(pulse);
  model.meter([left, audio.mode('mono') ? left : Math.round(pulse * (.87 + .13 * Math.sin(t * 11)))]);
}

function update() {
  const { output, db } = audio;
  const mute = session?.message ? null : audio.mode('mute');
  const mono = session?.message ? null : audio.mode('mono');
  model.update({ output, db, mute, mono });
  updateMeter();
  $('level').textContent = `${outputs[output]} : ${displayDb(db)} dB`;
  $('status').textContent = !session ? '' : session.message || (db == null
    ? 'Volume inconnu · Vérifiez les deux canaux dans CueMix'
    : session.noModes ? 'Volume estimé · MUTE et MONO indisponibles sur ce serveur' : 'Connecté · Volume et modes estimés');
  $('demo').setAttribute('aria-pressed', !session);
  $('live').setAttribute('aria-pressed', !!session);
  $('live').disabled = !!session?.sockets;
}

function select(value) {
  const relative = typeof value === 'number';
  audio.select(relative ? ids[(ids.indexOf(audio.output) + value + ids.length) % ids.length] : value);
  update();
}

function turn(step) {
  if (session?.message || audio.db == null) return;
  audio.turn(step);
  if (!session) update();
}

function toggle(key) {
  if (session?.message) return;
  audio.toggle(key);
  update();
}

function disconnect(message) {
  if (!session) return;
  clearTimeout(session.timer);
  clearTimeout(session.meterTimer);
  for (const socket of session.sockets ?? []) socket.close();
  session = message ? { message } : null;
  audio = new Remote(message ? () => {} : undefined);
  update();
}

function connect() {
  const commands = new WebSocket(`ws://${location.host}/ws`);
  const watch = new WebSocket(`ws://${location.host}/ws/watch`);
  const modes = new WebSocket(`ws://${location.host}/ws/modes`);
  const meters = new WebSocket(`ws://${location.host}/ws/meters`);
  const current = session = { sockets: [commands, watch, modes, meters], message: 'Connexion…' };
  const fail = () => {
    if (session === current) disconnect('Déconnecté · Vérifiez le serveur puis cliquez sur « MOTU réelle »');
  };
  current.timer = setTimeout(fail, 6000);
  audio = new Remote(command => {
    if (commands.readyState !== WebSocket.OPEN || watch.readyState !== WebSocket.OPEN) return fail();
    current.timer = setTimeout(fail, 5000);
    commands.send(JSON.stringify(command));
  });
  update();
  // Optional telemetry must never interrupt a command or keep stale bars lit.
  const clearMeters = () => {
    if (session !== current) return;
    current.meters = null;
    updateMeter();
  };
  meters.onclose = clearMeters;
  meters.onmessage = event => {
    if (session !== current) return;
    try {
      current.meters = JSON.parse(event.data);
    } catch {
      return clearMeters();
    }
    clearTimeout(current.meterTimer);
    current.meterTimer = setTimeout(clearMeters, 750);
    updateMeter();
  };
  for (const socket of [commands, watch, modes]) {
    socket.onclose = () => {
      if (session !== current) return;
      if (socket !== modes) return fail();
      // Older versions of remote-app can still control volume.
      audio.modes = {};
      current.noModes = true;
      update();
    };
    socket.onmessage = event => {
      if (session !== current) return;
      try {
        const data = JSON.parse(event.data);
        if (socket === modes) {
          if (!data || typeof data !== 'object' || Array.isArray(data)) return fail();
          audio.modes = data;
        } else if (socket === watch) {
          if (current.message) clearTimeout(current.timer);
          current.message = '';
          audio.snapshot(data);
        } else {
          clearTimeout(current.timer);
          audio.reply(data);
        }
      } catch {
        return fail();
      }
      update();
    };
  }
}

function changeVariant(step) {
  const keys = Object.keys(variants);
  variant = keys[(keys.indexOf(variant) + step + keys.length) % keys.length];
  if (step) history.replaceState(null, '', `?variant=${variant}`);
  $('letter').textContent = variant;
  $('variant').textContent = variants[variant];
  audio.select(audio.output);
  model.layout(variant);
  update();
}

$('help').onclick = () => $('guide').showModal();
$('demo').onclick = () => disconnect();
$('live').onclick = () => {
  $('confirm').returnValue = '';
  $('confirm').showModal();
};
$('confirm').onclose = () => {
  if ($('confirm').returnValue === 'connect') connect();
};
$('previous').onclick = () => changeVariant(-1);
$('next').onclick = () => changeVariant(1);
$('view').onclick = () => {
  topView = !topView;
  model.view(topView);
  $('view').querySelector('span').textContent = topView ? 'Vue 3D' : 'Vue de dessus';
};
window.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowLeft') changeVariant(-1);
  if (e.key === 'ArrowRight') changeVariant(1);
  if (e.key === 'ArrowUp') turn(1);
  if (e.key === 'ArrowDown') turn(-1);
});
window.addEventListener('pagehide', () => disconnect());

let model;
try {
  model = createModel($('stage'), select, turn, toggle);
  changeVariant(0);
  setInterval(() => {
    if (!session && !document.hidden) updateMeter();
  }, 50);
} catch (error) {
  $('status').textContent = 'Affichage 3D impossible. Vérifiez la prise en charge de WebGL 2.';
  $('live').disabled = true;
  throw error;
}
