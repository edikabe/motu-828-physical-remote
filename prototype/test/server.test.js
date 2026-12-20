import assert from 'node:assert/strict';
import { once } from 'node:events';
import { get } from 'node:http';
import test from 'node:test';
import WebSocket, { WebSocketServer } from 'ws';
import { startServer } from '../server.js';

const host = '127.0.0.1';
const adjust = { id: 0, action: 'adjust', output: 'monitors12', db: -1 };

async function setup(t, options = {}) {
  const mock = new WebSocketServer({ host, port: 0, ...options });
  await once(mock, 'listening');
  const server = startServer(0, mock.address().port);
  await once(server, 'listening');
  const address = `${host}:${server.address().port}`;
  const origin = `http://${address}`;
  t.after(() => {
    for (const client of mock.clients) client.terminate();
    mock.close();
    server.close();
  });
  function connect(path, options = { origin }) {
    const browser = new WebSocket(`ws://${address}${path}`, options);
    t.after(() => browser.terminate());
    return browser;
  }
  return { mock, origin, connect };
}

test('redirige avec la requête intacte et limite les fichiers et le Host', async t => {
  const { origin } = await setup(t);
  const root = await fetch(`${origin}/?a=1?2&b=%20`, { redirect: 'manual' });
  assert.equal(root.status, 302);
  assert.equal(root.headers.get('location'), '/prototype/?a=1?2&b=%20');
  for (const file of ['theme.js', 'language.js']) {
    assert.equal((await fetch(`${origin}/${file}`)).status, 200, file);
  }
  for (const file of ['', 'index.html', 'app.js', 'i18n.js', 'model.js', 'volume.js', 'style.css']) {
    assert.equal((await fetch(`${origin}/prototype/${file}`)).status, 200, file);
  }
  const module = await fetch(`${origin}/three/RoundedBoxGeometry.js`);
  assert.equal(module.status, 200);
  assert.match(module.headers.get('content-type'), /javascript/);
  assert.equal(module.headers.get('x-frame-options'), 'DENY');
  assert.equal(module.headers.has('access-control-allow-origin'), false);
  await module.text();
  for (const path of ['/server.js', '/prototype/server.js', '/prototype/package.json', '/three/three.cjs']) {
    assert.equal((await fetch(origin + path)).status, 404);
  }
  const [response] = await once(get(origin, { headers: { Host: 'localhost' } }), 'response');
  response.resume();
  assert.equal(response.statusCode, 403);
});

test('refuse les origines absentes ou étrangères, un autre Host et les chemins inconnus', async t => {
  const { connect, origin } = await setup(t);
  for (const [path, options] of [
    ['/ws', {}], ['/ws/watch', { origin: 'https://example.org' }],
    ['/ws', { origin: 'http://localhost', headers: { Host: 'localhost' } }], ['/other', { origin }],
  ]) {
    await assert.rejects(once(connect(path, options), 'open'), /403/);
  }
});

test('conserve la première commande avant ouverture et relaie le texte sans Origin', { timeout: 5000 }, async t => {
  const handshake = Promise.withResolvers();
  const { mock, connect } = await setup(t, { verifyClient(info, done) { handshake.resolve(done); } });
  const connection = once(mock, 'connection');
  const browser = connect('/ws');
  await once(browser, 'open');
  const accept = await handshake.promise;
  await new Promise(resolve => browser.send(JSON.stringify(adjust), resolve));
  accept(true);
  const [remote, request] = await connection;
  assert.equal(request.url, '/ws');
  assert.equal(request.headers.origin, undefined);
  const [data, binary] = await once(remote, 'message');
  assert.equal(binary, false);
  assert.deepEqual(JSON.parse(data), adjust);
  const reply = '{ "id":0, "status":"sent" }';
  remote.send(Buffer.from('binary'));
  remote.send(reply);
  const [received, isBinary] = await once(browser, 'message');
  assert.equal(isBinary, false);
  assert.equal(received.toString(), reply);
  browser.send(JSON.stringify({ ...adjust, id: 1, output: 'line910', db: 1 }));
  assert.equal(JSON.parse((await once(remote, 'message'))[0]).db, 1);
  remote.terminate();
  await once(browser, 'close');
});

for (const [path, data] of [['/ws/watch', '{"line12":null}'], ['/ws/meters', '{"monitors12":[31,82]}']]) {
  test(`transmet le premier état et interdit toute écriture sur ${path}`, { timeout: 5000 }, async t => {
    const { mock, connect } = await setup(t);
    const connection = once(mock, 'connection');
    const browser = connect(path);
    const snapshot = once(browser, 'message');
    const [remote, request] = await connection;
    assert.equal(request.url, path);
    remote.on('message', () => assert.fail(`écriture sur ${path}`));
    remote.send(data);
    assert.equal((await snapshot)[0].toString(), data);
    const closed = once(remote, 'close');
    browser.send(JSON.stringify(adjust));
    assert.equal((await once(browser, 'close'))[0], 1008);
    await closed;
  });
}

test('relaie les états de modes en lecture seule et les commandes explicites sur /ws', { timeout: 5000 }, async t => {
  const { mock, connect } = await setup(t);
  const connection = once(mock, 'connection');
  const modes = connect('/ws/modes');
  const snapshot = once(modes, 'message');
  const [observer, request] = await connection;
  assert.equal(request.url, '/ws/modes');
  const state = '{"monitors12":{"mute":false,"mono":true}}';
  observer.send(state);
  assert.equal((await snapshot)[0].toString(), state);
  const mute = { id: 1, action: 'setMute', output: 'line910', enabled: false };
  modes.send(JSON.stringify(mute));
  assert.equal((await once(modes, 'close'))[0], 1008);

  const writer = once(mock, 'connection');
  const commands = connect('/ws');
  await once(commands, 'open');
  const [remote] = await writer;
  for (const command of [mute, { id: 2, action: 'setMono', output: 'monitors12', enabled: true }]) {
    commands.send(JSON.stringify(command));
    assert.deepEqual(JSON.parse((await once(remote, 'message'))[0]), command);
  }
});

test('refuse les commandes hors contrat sans les transmettre', { timeout: 5000 }, async t => {
  const { mock, connect } = await setup(t);
  mock.on('connection', remote => remote.on('message', () => assert.fail('commande invalide')));
  const invalid = [{ id: -1 }, { id: 2 ** 53 }, { id: 0.1 }, { action: 'set' }, { output: 'main' },
    { db: 0 }, { db: 2 }, { db: '1' }, { extra: true }];
  const invalidModes = [
    { id: 1, action: 'setMono', output: 'line12', enabled: true },
    { id: 1, action: 'setMute', output: 'headphones1', enabled: 'false' },
    { id: 1, action: 'setMono', output: 'monitors12', enabled: 1 },
    { id: 1, action: 'setMute', output: 'monitors12', enabled: true, db: 1 },
  ];
  for (const data of ['{', 'null', '{}', Buffer.from(JSON.stringify(adjust)),
    ...invalidModes.map(command => JSON.stringify(command)),
    ...invalid.map(fields => JSON.stringify({ ...adjust, ...fields }))]) {
    const browser = connect('/ws');
    await once(browser, 'open');
    browser.send(data);
    assert.equal((await once(browser, 'close'))[0], 1008);
  }
});

test('déconnecte le serveur distant à la fermeture du navigateur', { timeout: 5000 }, async t => {
  const { mock, connect } = await setup(t);
  const connection = once(mock, 'connection');
  const browser = connect('/ws');
  await once(browser, 'open');
  const [remote] = await connection;
  browser.close();
  await once(remote, 'close');
});

test('ferme le navigateur si le serveur distant refuse la connexion', { timeout: 5000 }, async t => {
  const { connect } = await setup(t, { verifyClient: () => false });
  const browser = connect('/ws');
  assert.equal((await once(browser, 'close'))[0], 1011);
});
