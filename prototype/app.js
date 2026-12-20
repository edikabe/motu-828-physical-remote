import { createModel, variants } from './model.js';
import { Remote, ids, outputs, displayDb } from './volume.js';

const $ = id => document.getElementById(id);
let audio = new Remote();
let variant = new URLSearchParams(location.search).get('variant');
if (!Object.hasOwn(variants, variant)) variant = 'A';
let session;
let topView = false;

function update() {
  const { output, db } = audio;
  const mute = session?.message ? null : audio.mode('mute');
  const mono = session?.message ? null : audio.mode('mono');
  model.update({ output, db, mute, mono });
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
  for (const socket of session.sockets ?? []) socket.close();
  session = message ? { message } : null;
  audio = new Remote(message ? () => {} : undefined);
  update();
}

function connect() {
  const commands = new WebSocket(`ws://${location.host}/ws`);
  const watch = new WebSocket(`ws://${location.host}/ws/watch`);
  const modes = new WebSocket(`ws://${location.host}/ws/modes`);
  const current = session = { sockets: [commands, watch, modes], message: 'Connexion…' };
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
  for (const socket of current.sockets) {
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
} catch (error) {
  $('status').textContent = 'Affichage 3D impossible. Vérifiez la prise en charge de WebGL 2.';
  $('live').disabled = true;
  throw error;
}
