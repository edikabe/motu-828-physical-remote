import test from 'node:test';
import assert from 'node:assert/strict';
import { Remote, ids, displayDb, meterBar } from '../volume.js';

test('la musique suit uniquement la sortie écoutée en simulation', () => {
  const remote = new Remote();
  for (const id of ids) {
    remote.select(id);
    remote.levels[id] = -20;
    assert.equal(remote.musicGain, ['monitors12', 'headphones1', 'headphones2'].includes(id) ? .1 : 0);
    remote.toggle('mute');
    assert.equal(remote.musicGain, 0);
  }
  remote.select('monitors12');
  remote.toggle('mute');
  remote.levels.monitors12 = -100;
  assert.equal(remote.musicGain, 0);
  const live = new Remote(() => {});
  live.snapshot({ monitors12: 0 });
  assert.equal(live.musicGain, 0);
});

test('la simulation garde un volume borné et indépendant par sortie', () => {
  const volume = new Remote();
  for (const id of ids) {
    volume.select(id);
    assert.ok(volume.db > -100 && volume.db < 0);
    for (let i = 0; i < 105; i++) volume.turn(1);
    assert.equal(volume.db, 0);
    for (let i = 0; i < 105; i++) volume.turn(-1);
    assert.equal(displayDb(volume.db), '−∞');
  }
});

test('MUTE est indépendant par sortie et MONO réservé à MONITORING', () => {
  const remote = new Remote();
  remote.toggle('mono');
  assert.equal(remote.mode('mono'), true);
  for (const id of ids) {
    remote.select(id);
    assert.equal(remote.mode('mute'), false);
    remote.toggle('mute');
    assert.equal(remote.mode('mute'), true);
    remote.toggle('mono');
    assert.equal(remote.mode('mono'), id === 'monitors12' ? false : null);
  }
  remote.select('monitors12');
  assert.equal(remote.mode('mute'), true);
  remote.toggle('mute');
  assert.equal(remote.mode('mute'), false);
});

test('deux clics successifs sans écho CueMix envoient les deux commandes opposées', () => {
  for (const key of ['mute', 'mono']) {
    const sent = [];
    const remote = new Remote(command => sent.push(command.enabled));
    remote.modes = { monitors12: { [key]: false } };
    remote.toggle(key);
    remote.reply({ id: 1, status: 'sent' });
    remote.toggle(key);
    assert.deepEqual(sent, [true, false]);
    remote.reply({ id: 2, status: 'sent' });
    assert.equal(remote.mode(key), false);
    remote.modes = { monitors12: { [key]: true } };
    assert.equal(remote.mode(key), true);
  }
});

test('un retour GUI reçu avant la réponse reste prioritaire sur la commande', () => {
  const remote = new Remote(() => {});
  remote.modes = { monitors12: { mute: false } };
  remote.toggle('mute');
  remote.modes = { monitors12: { mute: false } };
  remote.reply({ id: 1, status: 'sent' });
  assert.equal(remote.mode('mute'), false);
});

test('les modes inconnus ou non pris en charge restent indisponibles', () => {
  const sent = [];
  const remote = new Remote(command => sent.push(command));
  remote.toggle('mute');
  remote.modes = { monitors12: { mute: false, mono: true }, line12: { mute: true, mono: false } };
  remote.select('line12');
  remote.toggle('mono');
  assert.equal(remote.mode('mono'), null);
  remote.toggle('mute');
  assert.deepEqual(sent, [{ id: 1, action: 'setMute', output: 'line12', enabled: false }]);
  assert.equal(remote.mode('mute'), null);
  remote.reply({ id: 1, status: 'unknown_state' });
  assert.equal(remote.mode('mute'), null);
  remote.modes.line12.mute = false;
  assert.equal(remote.mode('mute'), false);
  remote.select('monitors12');
  remote.toggle('mono');
  assert.deepEqual(sent[1], { id: 2, action: 'setMono', output: 'monitors12', enabled: false });
  remote.modes.monitors12.mono = false;
  remote.reply({ id: 2, status: 'sent' });
  assert.equal(remote.mode('mono'), false);
});

test('une demande de mute en attente ne doit jamais devenir un démute', () => {
  const sent = [];
  const remote = new Remote(command => sent.push(command));
  remote.snapshot({ monitors12: -55 });
  remote.modes = { monitors12: { mute: false, mono: false } };
  remote.turn(-1);
  remote.toggle('mute');
  remote.modes.monitors12.mute = true;
  remote.reply({ id: 1, status: 'sent' });
  assert.equal(sent.length, 1);
  remote.turn(-1);
  remote.toggle('mono');
  remote.select('line12');
  remote.reply({ id: 2, status: 'sent' });
  assert.equal(sent.length, 2);
});

test('aucune écriture avant synchronisation, une commande en vol et aucun transfert entre sorties', () => {
  const sent = [];
  const volume = new Remote(command => sent.push(command));
  volume.turn(1);
  volume.snapshot({ monitors12: -55, headphones2: -61 });
  assert.deepEqual(sent, []);
  volume.turn(-1);
  volume.turn(-1);
  volume.turn(-1);
  assert.deepEqual(sent, [{ id: 1, action: 'adjust', output: 'monitors12', db: -1 }]);
  volume.reply({ id: 1, status: 'sent' });
  assert.equal(volume.db, -55);
  volume.select('headphones2');
  volume.reply({ id: 2, status: 'sent' });
  assert.equal(sent.length, 2);
  assert.equal(volume.db, -61);
  volume.snapshot({ headphones2: -66 });
  assert.equal(volume.db, -66);
});

test('un refus bloque les crans restants et un état périmé, invalide ou absent ne réarme pas la molette', () => {
  const sent = [];
  const volume = new Remote(command => sent.push(command));
  volume.snapshot({ monitors12: -45 });
  volume.turn(1);
  volume.turn(1);
  volume.reply({ id: 1, status: 'unknown_volume' });
  for (const monitors12 of [-45, null, 2, -101, '0', undefined]) {
    volume.snapshot({ monitors12 });
    volume.turn(1);
    assert.equal(volume.db, null);
  }
  assert.equal(sent.length, 1);
  volume.snapshot({ monitors12: -50 });
  assert.equal(volume.db, -50);
  assert.equal(sent.length, 1);
});

test('le vumètre estimé applique le volume de sortie à la mesure avant atténuation', () => {
  assert.deepEqual(meterBar(0, -20), { height: 0, color: '#52f5df' });
  assert.equal(meterBar(85, null).height, 0);
  const quiet = meterBar(85, -20).height;
  assert.equal(meterBar(85, -26).height, quiet - 10);
  assert.ok(meterBar(85, -20, -30).height > quiet);
});

test('la couleur suit le niveau estimé en dB', () => {
  const colors = [-40, -12, -3].map(db => meterBar(100, db).color);
  assert.deepEqual(colors, ['#52f5df', '#ffb02e', '#ff5148']);
});
