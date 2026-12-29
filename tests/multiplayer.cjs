'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const { createCityServer } = require('../server/city.cjs');

async function start(t, options) {
  const server = createCityServer(options).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.closeAllConnections();
    return new Promise(resolve => server.close(resolve));
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  async function post(route, body, player) {
    const response = await fetch(base + '/multiplayer/' + route, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(player && { Authorization: 'Bearer ' + player.ticket }) },
      body: JSON.stringify(body)
    });
    return { status: response.status, ...await response.json() };
  }
  return { base, post };
}

for (const capacity of [8, 32]) {
  test('city admits ' + capacity + ' players and rejects overflow', async t => {
    const { post } = await start(t, capacity === 8 ? undefined : { capacity });
    const host = await post('join', { map: 'manhattan' });
    assert.equal(host.capacity, capacity);
    const joins = await Promise.all(Array.from({ length: capacity }, () =>
      post('join', { map: 'manhattan', code: host.code })));
    assert.equal(joins.filter(player => player.status === 200).length, capacity - 1);
    assert.equal(joins.filter(player => player.status === 409).length, 1);
    await post('leave', {}, host);
    assert.equal((await post('join', { map: 'manhattan', code: host.code })).status, 200);
  });
}

test('snapshots isolate cities, distant players and interiors while tracking concurrent jobs', async t => {
  const { base, post } = await start(t);
  const host = await post('join', { map: 'manhattan' });
  const join = () => post('join', { map: 'manhattan', code: host.code });
  const [nearby, distant, inside, otherCity] = await Promise.all([
    join(), join(), join(), post('join', { map: 'manhattan' })
  ]);
  const pose = { x: 0, y: 0, z: 0, yaw: 0, mode: 0 };
  await Promise.all([
    post('pose', pose, host), post('pose', pose, nearby),
    post('pose', { ...pose, x: 950 }, distant),
    post('pose', { ...pose, indoors: true }, inside), post('pose', pose, otherCity)
  ]);

  const bank = { site: 'Bank@10,20', name: 'Bank' };
  const pawn = { site: 'Pawn@30,40', name: 'Pawn Shop' };
  const rival = await post('job/start', bank, host);
  assert.equal(rival.status, 200);
  assert.equal((await post('job/start', bank, nearby)).status, 409);
  assert.equal((await post('job/start', pawn, nearby)).status, 200);
  assert.equal((await post('job/start', bank, otherCity)).status, 200);
  assert.equal((await post('job/update', { id: rival.id, phase: 'end' }, nearby)).status, 409);
  assert.equal((await post('job/update', { id: rival.id, phase: 'collect' }, host)).status, 200);

  const events = await fetch(base + '/multiplayer/events?ticket=' + host.ticket, {
    signal: AbortSignal.timeout(3000)
  });
  const reader = events.body.getReader();
  const decoder = new TextDecoder();
  let data = '';
  try {
    while (!data.match(/data: .+\n\n/)) {
      const chunk = await reader.read();
      assert.equal(chunk.done, false);
      data += decoder.decode(chunk.value, { stream: true });
    }
    const snapshot = JSON.parse(data.match(/data: (.+)/)[1]);
    assert.equal(snapshot.count, 4);
    assert.deepEqual(snapshot.nearby.map(player => player.id), [nearby.id]);
    assert.deepEqual(snapshot.jobs.map(job => job.phase), ['collect', 'approach']);
  } finally {
    await reader.cancel();
  }
  assert.equal((await post('job/update', { id: rival.id, phase: 'escape' }, host)).status, 200);
  assert.equal((await post('job/update', { id: rival.id, phase: 'end' }, host)).status, 200);
  assert.equal((await post('job/start', bank, distant)).status, 200);
  await post('leave', {}, distant);
  assert.equal((await post('job/start', bank, inside)).status, 200);
});

test('two-person crew shares one getaway and receives one split payout', async t => {
  const { base, post } = await start(t);
  const leader = await post('join', { map: 'manhattan' });
  const partner = await post('join', { map: 'manhattan', code: leader.code });
  const intruder = await post('join', { map: 'manhattan', code: leader.code });
  const events = await fetch(base + '/multiplayer/events?ticket=' + leader.ticket, { signal: AbortSignal.timeout(6000) });
  const reader = events.body.pipeThrough(new TextDecoderStream()).getReader();
  const partnerEvents = await fetch(base + '/multiplayer/events?ticket=' + partner.ticket, { signal: AbortSignal.timeout(6000) });
  const partnerReader = partnerEvents.body.pipeThrough(new TextDecoderStream()).getReader();
  const buffers = new Map();
  async function snapshot(predicate, source = reader) {
    let buffer = buffers.get(source) || '';
    while (true) {
      const end = buffer.indexOf('\n\n');
      if (end < 0) {
        const chunk = await source.read();
        assert.equal(chunk.done, false);
        buffer += chunk.value;
        continue;
      }
      const record = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      if (!record.startsWith('data: ')) continue;
      const value = JSON.parse(record.slice(6));
      if (predicate(value)) {
        buffers.set(source, buffer);
        return value;
      }
    }
  }
  try {
    assert.equal((await post('crew/join', {}, leader)).status, 200);
    const { crew } = await snapshot(state => state.crew);
    assert.equal((await post('crew/join', { code: crew.code }, partner)).status, 200);
    assert.equal((await post('crew/join', { code: crew.code }, intruder)).status, 409);
    const bank = { site: 'Bank@10,20', name: 'Bank' };
    assert.equal((await post('job/start', bank, partner)).status, 409);
    const job = await post('job/start', bank, leader);
    assert.equal(job.coop, true);
    const update = (phase, data={}) => post('job/update', { id: job.id, phase, ...data }, leader);
    assert.equal((await update('collect')).status, 200);
    assert.equal((await update('loot', { loot: 1001 })).status, 200);
    assert.equal((await update('loot', { loot: 1000 })).status, 409);
    assert.equal((await update('escape', { car: { x: 10, z: 20 } })).status, 200);

    const pose = { x: 10, y: 0, z: 20, yaw: 0, mode: 1, speed: 0 };
    await post('pose', pose, leader);
    await post('pose', { ...pose, mode: 0 }, partner);
    assert.equal((await post('job/board', { id: job.id }, intruder)).status, 409);
    assert.equal((await update('complete')).status, 409);
    assert.equal((await post('job/board', { id: job.id }, partner)).status, 200);
    assert.equal((await update('complete')).status, 409);
    await post('pose', { ...pose, x: 90 }, leader);
    const passenger = await snapshot(state => state.ride?.x === 90, partnerReader);
    assert.equal(passenger.ride.id, leader.id);
    assert.equal((await update('complete')).status, 200);
    assert.equal((await update('complete')).status, 200);
    const paid = await snapshot(state => state.receipts.length);
    assert.deepEqual(paid.receipts, [{ id: job.id, amount: 501, name: 'Bank' }]);
    const partnerPaid = await snapshot(state => state.receipts.length, partnerReader);
    assert.deepEqual(partnerPaid.receipts, [{ id: job.id, amount: 500, name: 'Bank' }]);
    assert.equal(partnerPaid.ride, null);
    await post('job/ack', { id: job.id }, leader);
    assert.equal((await update('complete')).status, 409);
    const next = await post('job/start', bank, leader);
    assert.equal(next.status, 200);
    await post('leave', {}, partner);
    assert.equal((await post('job/start', bank, intruder)).status, 200);
  } finally {
    await Promise.all([reader.cancel(), partnerReader.cancel()]);
  }
});

test('PvP death transfers carried cash once and blocks further damage until respawn', async t => {
  const { base, post } = await start(t);
  const attacker = await post('join', { map: 'manhattan' });
  const victim = await post('join', { map: 'manhattan', code: attacker.code });
  const outsider = await post('join', { map: 'manhattan' });
  const pose = { x: 0, y: 0, z: 0, yaw: 0, mode: 0 };
  const target = { target: victim.id, x: 4, y: 1, z: 0 };
  await post('pose', pose, attacker);
  await post('pose', pose, outsider);
  await post('pose', { ...pose, x: 4, indoors: true, carriedCash: 2400 }, victim);
  assert.equal((await post('combat/hit', target, attacker)).status, 409);
  await post('pose', { ...pose, x: 4, carriedCash: 2400 }, victim);
  assert.equal((await post('combat/hit', target, outsider)).status, 409);
  assert.equal((await post('combat/hit', { ...target, x: 20 }, attacker)).status, 409);
  assert.equal((await post('combat/respawn', {}, victim)).status, 409);
  for (let shot = 0; shot < 4; shot++) {
    if (shot) await new Promise(resolve => setTimeout(resolve, 230));
    assert.deepEqual(await post('combat/hit', target, attacker), { status: 200, killed: shot === 3 });
  }
  assert.equal((await post('combat/hit', target, attacker)).status, 409);
  assert.equal((await post('combat/respawn', {}, victim)).status, 409);
  async function state(player) {
    const response = await fetch(base + '/multiplayer/events?ticket=' + player.ticket, {
      signal: AbortSignal.timeout(3000)
    });
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    try {
      let data = '';
      while (!data.match(/data: .+\n\n/)) {
        const chunk = await reader.read();
        assert.equal(chunk.done, false);
        data += chunk.value;
      }
      return JSON.parse(data.match(/data: (.+)/)[1]);
    } finally {
      await reader.cancel();
    }
  }
  const [winner, loser] = await Promise.all([state(attacker), state(victim)]);
  assert.equal(loser.combat.health, 0);
  assert.equal(winner.receipts.length, 1);
  assert.deepEqual(loser.receipts, [{ id: winner.receipts[0].id, kind: 'pvp', amount: -240 }]);
  assert.equal(winner.receipts[0].amount, 240);
  await post('job/ack', { id: winner.receipts[0].id }, attacker);
  assert.deepEqual((await state(attacker)).receipts, []);
  await new Promise(resolve => setTimeout(resolve, 2000));
  assert.equal((await post('combat/respawn', {}, victim)).status, 200);
  assert.equal((await post('combat/hit', target, attacker)).status, 409);
  assert.equal((await state(victim)).combat.health, 100);
});

test('PvP drops the heist bag and one nearby player can cash it after a chase', async t => {
  const { base, post } = await start(t);
  const robber = await post('join', { map: 'manhattan' });
  const thief = await post('join', { map: 'manhattan', code: robber.code });
  const rival = await post('join', { map: 'manhattan', code: robber.code });
  const pose = { x: 10, y: 0, z: 20, yaw: 0, mode: 0, alive: true };
  await Promise.all([robber, thief, rival].map(member => post('pose', pose, member)));

  const job = await post('job/start', { site: 'Bank@10,20', name: 'Bank' }, robber);
  const update = (phase, details) => post('job/update', { id: job.id, phase, ...details }, robber);
  assert.equal((await update('collect')).status, 200);
  assert.equal((await update('escape', { loot: 1300 })).status, 200);
  for (let shot = 0; shot < 4; shot++) {
    if (shot) await new Promise(resolve => setTimeout(resolve, 230));
    assert.equal((await post('combat/hit', { target: robber.id, x: 10, y: 1, z: 20 }, thief)).status, 200);
  }
  assert.equal((await update('claim')).status, 409);
  const events = await fetch(base + '/multiplayer/events?ticket=' + thief.ticket, { signal: AbortSignal.timeout(5000) });
  const reader = events.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  async function snapshot(predicate) {
    for (;;) {
      const end = buffer.indexOf('\n\n');
      if (end < 0) {
        const chunk = await reader.read();
        assert.equal(chunk.done, false);
        buffer += chunk.value;
        continue;
      }
      const record = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      if (!record.startsWith('data: ')) continue;
      const value = JSON.parse(record.slice(6));
      if (predicate(value)) return value;
    }
  }
  try {
    const dropped = await snapshot(state => state.bags.length);
    const [bag] = dropped.bags;
    assert.equal(bag.amount, 1300);
    assert.equal(bag.carrier, null);
    assert.deepEqual(dropped.receipts, []);
    await post('pose', { ...pose, x: 40 }, rival);
    assert.equal((await post('bag/pickup', { id: bag.id }, rival)).status, 409);
    await post('pose', pose, rival);
    const pickups = await Promise.all([thief, rival].map(member => post('bag/pickup', { id: bag.id }, member)));
    assert.deepEqual(pickups.map(result => result.status).sort(), [200, 409]);
    const carrier = pickups[0].status === 200 ? thief : rival;
    await post('pose', { ...pose, x: 100, wanted: 0, dispatchPending: false }, carrier);
    const cash = () => post('bag/cash', { id: bag.id }, carrier);
    assert.equal((await cash()).status, 409);
    await post('pose', { ...pose, wanted: 3, dispatchPending: false }, carrier);
    assert.equal((await cash()).status, 409);
    await post('pose', { ...pose, x: 100, wanted: 0, dispatchPending: true }, carrier);
    assert.equal((await cash()).status, 409);
    await post('pose', { ...pose, wanted: 0, dispatchPending: false }, carrier);
    assert.equal((await cash()).status, 409);
    await post('pose', { ...pose, x: 100, wanted: 0, dispatchPending: false }, carrier);
    assert.equal((await cash()).status, 200);
    assert.equal((await cash()).status, 200);
    if (carrier === thief) {
      const paid = await snapshot(state => state.receipts.length);
      assert.deepEqual(paid.receipts, [{ id: bag.id, kind: 'stolen-bag', amount: 1300, name: 'Bank' }]);
      assert.equal(paid.carriedBag, undefined);
    }
    assert.equal((await post('bag/pickup', { id: bag.id }, rival)).status, 409);
  } finally {
    await reader.cancel();
  }
});

test('player sounds use proximity and interior boundaries', async t => {
  const { base, post } = await start(t);
  const speaker = await post('join', { map: 'manhattan' });
  const join = () => post('join', { map: 'manhattan', code: speaker.code });
  const [near, far, inside, elsewhere] = await Promise.all([
    join(), join(), join(), post('join', { map: 'manhattan' })
  ]);
  const readers = await Promise.all([speaker, near, far, inside, elsewhere].map(async player => {
    const events = await fetch(base + '/multiplayer/events?ticket=' + player.ticket, {
      signal: AbortSignal.timeout(5000)
    });
    return { reader: events.body.pipeThrough(new TextDecoderStream()).getReader(), buffer: '' };
  }));
  t.after(() => Promise.allSettled(readers.map(({ reader }) => reader.cancel())));
  async function audioBeforeSnapshot(stream) {
    const sounds = [];
    for (;;) {
      const end = stream.buffer.indexOf('\n\n');
      if (end < 0) {
        const { value, done } = await stream.reader.read();
        assert(!done);
        stream.buffer += value;
        continue;
      }
      const frame = stream.buffer.slice(0, end);
      stream.buffer = stream.buffer.slice(end + 2);
      if (frame.startsWith('event: ')) {
        const [event, payload] = frame.slice(7).split('\ndata: ');
        sounds.push({ event, ...JSON.parse(payload) });
      }
      if (frame.startsWith('data: ')) return { sounds, snapshot: JSON.parse(frame.slice(6)) };
    }
  }
  const outdoor = { x: 0, y: 0, z: 0, yaw: 0, mode: 0 };
  const indoor = { ...outdoor, indoors: true, voiceRoom: { room: '10,20,0', x: 2, z: 3 } };
  await Promise.all([
    post('pose', outdoor, speaker), post('pose', { ...outdoor, x: 12 }, near),
    post('pose', { ...outdoor, y: 90 }, far), post('pose', indoor, inside), post('pose', outdoor, elsewhere)
  ]);
  const published = await post('pose', { ...outdoor, voice: 9, shots: 2, shotWeapons: [6, 4] }, speaker);
  assert.equal(published.status, 200);
  await post('pose', { ...outdoor, voice: 10 }, speaker);
  await post('pose', { ...outdoor, voice: 32 }, near);
  await post('pose', { ...outdoor, mode: 1, horn: true, audioSpeed: 19, vx: -19, engineRunning: true, surface: 'puddle' }, speaker);
  const { snapshot } = await audioBeforeSnapshot(readers[3]);
  assert(!snapshot.audioPeers.some(peer=>peer.id===speaker.id));
  const outdoorSounds = [];
  for (;;) {
    const motion = await audioBeforeSnapshot(readers[1]);
    outdoorSounds.push(...motion.sounds);
    const engine=motion.snapshot.audioPeers.find(peer=>peer.id===speaker.id&&peer.running&&peer.speed===19);
    if(engine){assert.equal(engine.vx,-19);assert.equal(engine.surface,'puddle');break}
  }
  await post('pose', indoor, near);
  await post('pose', { ...indoor, voice: 1, shots: 1, shotWeapons: [8], audioSpeed: 2, grounded: true }, inside);

  const heard = await Promise.all(readers.map(async (stream,index) => {
    const sounds = index===1?[...outdoorSounds]:[];
    for (let i = 0; i < 4; i++) {
      const frame = await audioBeforeSnapshot(stream);
      sounds.push(...frame.sounds);
      if(index===1&&i===3)assert(frame.snapshot.audioPeers.some(peer=>peer.id===inside.id&&peer.grounded&&peer.speed===2));
    }
    return sounds;
  }));
  assert.deepEqual(heard, [
    [], [
      { event: 'voice', speaker: speaker.id, take: 9, x: 0, y: 0, z: 0, room: null },
      { event: 'shot', speaker: speaker.id, count: 2, weapons: [6, 4], x: 0, y: 0, z: 0, room: null },
      { event: 'horn', speaker: speaker.id, x: 0, y: 0, z: 0, room: null },
      { event: 'voice', speaker: inside.id, take: 1, x: 2, y: 0, z: 3, room: '10,20,0' },
      { event: 'shot', speaker: inside.id, count: 1, x: 2, y: 0, z: 3, room: '10,20,0' }
    ], [{ event: 'shot', speaker: speaker.id, count: 2, weapons: [6, 4], x: 0, y: 0, z: 0, room: null }], [], []
  ]);
});
