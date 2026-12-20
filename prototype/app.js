import { createModel, variants, views } from './model.js';
import { Remote, ids, outputs, displayDb, meterBar } from './volume.js';

const $ = id => document.getElementById(id);
let audio = new Remote();
let variant = new URLSearchParams(location.search).get('variant');
if (!Object.hasOwn(variants, variant)) variant = 'A';
const localRelay = location.hostname === '127.0.0.1' && location.protocol === 'http:';
document.querySelector('.modes').hidden = !localRelay;
$('range').closest('label').hidden = !localRelay;
const modeKey = 'motu828.mode';
const outputKey = 'motu828.output';
const viewKey = 'motu828.view';
const rangeKey = 'motu828.meterCeiling';
let meterCeiling = 0;
const retryDelay = attempt => [1000, 5000, 15_000][attempt] ?? 30_000;
let session;
let music;
const samples = new Float32Array(2048);

function stopMusic() {
  music?.context.close();
  music = null;
  $('music').textContent = '▶ Jazz house';
  $('music').setAttribute('aria-pressed', 'false');
}

function syncMusic() {
  const { context, gain } = music;
  gain.channelCount = audio.mode('mono') ? 1 : 2;
  gain.gain.setTargetAtTime(audio.musicGain, context.currentTime, .012);
}

$('music').onclick = async () => {
  if (music) {
    stopMusic();
    return update();
  }
  if (session) return;
  let context;
  try {
    context = new AudioContext();
    const gain = context.createGain();
    gain.channelCountMode = 'explicit';
    gain.gain.value = 0;
    const splitter = context.createChannelSplitter(2);
    gain.connect(splitter);
    gain.connect(context.destination);
    const meters = [0, 1].map(channel => {
      const meter = context.createAnalyser();
      splitter.connect(meter, channel);
      return meter;
    });
    music = { context, gain, meters };
    $('music').textContent = '■ Arrêter';
    $('music').setAttribute('aria-pressed', 'true');
    await context.resume();
    const response = await fetch('./after-hours.mp3');
    if (!response.ok) throw new Error('Musique indisponible');
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    if (music?.context !== context) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    update();
    source.start();
  } catch {
    if (music?.context !== context) return;
    stopMusic();
    $('music').textContent = 'Audio indisponible · Réessayer';
  }
};


function updateMeter() {
  const { output, db } = audio;
  if (session) {
    const pair = session.meters?.[output];
    const valid = Array.isArray(pair) && pair.length === 2 &&
      pair.every(n => Number.isInteger(n) && n >= 0 && n <= 100);
    const bars = !session.message && valid ? pair.map(n => meterBar(n, db, meterCeiling)) : [];
    return model.meter(bars.map(b => b.height), bars.map(b => b.color));
  }
  if (music) {
    if (!audio.musicGain) return model.meter(null);
    const levels = music.meters.map(meter => {
      meter.getFloatTimeDomainData(samples);
      let peak = 0;
      for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
      return Math.max(0, Math.min(100, 100 + 20 * Math.log10(peak) * 100 / 60));
    });
    if (audio.mode('mono')) levels[1] = levels[0];
    return model.meter(levels);
  }
  if (!audio.musicGain) {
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
  $('music').hidden = !!session;
  if (music) syncMusic();
  model.update({ output, db, mute, mono });
  updateMeter();
  $('level').textContent = `${outputs[output]} : ${displayDb(db)} dB`;
  const detail = db == null ? 'Volume inconnu · Vérifiez CueMix'
    : session?.noModes ? 'Volume estimé · MUTE et MONO indisponibles' : 'Volume et modes estimés';
  const simulation = music && !audio.musicGain ? 'Simulation · Sortie silencieuse' : 'Simulation interactive';
  $('status').textContent = session ? session.message || `Connecté · ${detail}` : simulation;
  $('demo').setAttribute('aria-pressed', !session);
  $('live').setAttribute('aria-pressed', !!session);
  $('live').disabled = !!session?.sockets;
}

function remember(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Controls still work when the browser blocks storage.
  }
}

function select(value) {
  const relative = typeof value === 'number';
  audio.select(relative ? ids[(ids.indexOf(audio.output) + value + ids.length) % ids.length] : value);
  remember(outputKey, audio.output);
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

function disconnect(retry = false) {
  if (!session) return;
  clearTimeout(session.timer);
  clearTimeout(session.meterTimer);
  clearTimeout(session.modesRetry);
  clearTimeout(session.metersRetry);
  for (const socket of Object.values(session.sockets ?? {})) socket.close();
  const output = audio.output;
  audio = retry ? new Remote(() => {}) : new Remote();
  audio.select(output);
  if (!retry) {
    session = null;
    return update();
  }

  const deadline = Date.now() + retryDelay(session.attempt);
  session = { attempt: session.attempt + 1 };
  function countdown() {
    const remaining = deadline - Date.now();
    if (remaining <= 0) return connect();
    const seconds = Math.ceil(remaining / 1000);
    session.message = `Déconnecté · Reconnexion dans ${seconds} s`;
    session.timer = setTimeout(countdown, remaining - (seconds - 1) * 1000);
    update();
  }
  countdown();
}

function connect() {
  if (!localRelay || session?.sockets) return;
  stopMusic();
  clearTimeout(session?.timer);
  const commands = new WebSocket(`ws://${location.host}/ws`);
  const watch = new WebSocket(`ws://${location.host}/ws/watch`);
  const current = { sockets: { commands, watch }, message: 'Connexion…', attempt: session?.attempt ?? 0 };
  const output = audio.output;
  session = current;
  const fail = () => {
    if (session === current) disconnect(true);
  };
  current.timer = setTimeout(fail, 6000);
  audio = new Remote(command => {
    if (commands.readyState !== WebSocket.OPEN || watch.readyState !== WebSocket.OPEN) return fail();
    current.timer = setTimeout(fail, 5000);
    commands.send(JSON.stringify(command));
  });
  audio.select(output);
  update();

  function ready() {
    if (session !== current) return;
    if (current.message && current.synced && commands.readyState === WebSocket.OPEN) {
      clearTimeout(current.timer);
      current.message = '';
      current.attempt = 0;
    }
    update();
  }
  commands.onopen = ready;
  commands.onclose = watch.onclose = fail;
  watch.onmessage = event => {
    if (session !== current) return;
    try {
      audio.snapshot(JSON.parse(event.data));
    } catch {
      return fail();
    }
    current.synced = true;
    ready();
  };
  commands.onmessage = event => {
    if (session !== current) return;
    clearTimeout(current.timer);
    try {
      audio.reply(JSON.parse(event.data));
    } catch {
      return fail();
    }
    update();
  };

  // Optional feeds reconnect independently so a missing feed never interrupts volume.
  function observe(feed, attempt = 0) {
    if (session !== current) return;
    const socket = new WebSocket(`ws://${location.host}/ws/${feed}`);
    current.sockets[feed] = socket;
    socket.onclose = () => {
      if (session !== current) return;
      current[`${feed}Retry`] = setTimeout(() => observe(feed, attempt + 1), retryDelay(attempt));
      if (feed === 'meters') return clearMeters();
      audio.modes = {};
      current.noModes = true;
      update();
    };
    socket.onmessage = event => {
      if (session !== current) return;
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        if (feed === 'meters') return clearMeters();
        return socket.close();
      }
      if (feed === 'meters') {
        current.meters = data;
        clearTimeout(current.meterTimer);
        current.meterTimer = setTimeout(clearMeters, 750);
        updateMeter();
      } else {
        if (!data || typeof data !== 'object' || Array.isArray(data)) return socket.close();
        audio.modes = data;
        current.noModes = false;
        update();
      }
      attempt = 0;
    };
  }
  function clearMeters() {
    if (session !== current) return;
    current.meters = null;
    updateMeter();
  }
  observe('modes');
  observe('meters');
}

function changeVariant(step) {
  const keys = Object.keys(variants);
  variant = keys[(keys.indexOf(variant) + step + keys.length) % keys.length];
  if (step) history.replaceState(null, '', `?variant=${variant}`);
  $('letter').textContent = variant;
  const { name, screen } = variants[variant];
  $('variant').textContent = name;
  const size = screen.map(mm => mm.toLocaleString('fr-FR')).join(' × ');
  $('dimensions').textContent = variant === 'D'
    ? `Waveshare AMOLED 1,91″ · ${size} mm · 536 × 240 px`
    : `Écran cible · ${size} mm`;
  audio.select(audio.output);
  model.layout(variant);
  update();
}

$('help').onclick = () => $('guide').showModal();
function chooseMode(mode) {
  remember(modeKey, mode);
  if (mode === 'live') connect();
  else disconnect();
}
$('demo').onclick = () => chooseMode('demo');
$('live').onclick = () => chooseMode('live');
$('previous').onclick = () => changeVariant(-1);
$('next').onclick = () => changeVariant(1);
for (const [id, [label]] of Object.entries(views)) $('view').add(new Option(label, id));
$('view').onchange = () => {
  model.view($('view').value);
  remember(viewKey, $('view').value);
};
window.addEventListener('keydown', e => {
  if (e.target.matches('select, input')) return;
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowLeft') changeVariant(-1);
  if (e.key === 'ArrowRight') changeVariant(1);
  if (e.key === 'ArrowUp') turn(1);
  if (e.key === 'ArrowDown') turn(-1);
});
window.addEventListener('pagehide', () => {
  stopMusic();
  disconnect();
});
window.addEventListener('pageshow', () => {
  if (!model) return;
  let mode, output, view;
  try {
    mode = localStorage.getItem(modeKey);
    output = localStorage.getItem(outputKey);
    view = localStorage.getItem(viewKey);
  } catch {
    return;
  }
  if (ids.includes(output)) audio.select(output);
  $('view').value = Object.hasOwn(views, view) ? view : '3d';
  model.view($('view').value);
  if (localRelay && mode === 'live') connect();
  else update();
});

$('range').addEventListener('input', event => {
  meterCeiling = Number(event.target.value);
  $('range-value').textContent = `${meterCeiling} dB`.replace('-', '−');
  remember(rangeKey, meterCeiling);
  updateMeter();
});
try {
  const stored = Number(localStorage.getItem(rangeKey));
  if (Number.isInteger(stored) && stored >= -40 && stored <= 0) meterCeiling = stored;
} catch {}
$('range').value = meterCeiling;
$('range-value').textContent = `${meterCeiling} dB`.replace('-', '−');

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
