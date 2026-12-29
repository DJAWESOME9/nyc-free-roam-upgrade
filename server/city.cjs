'use strict';

const http = require('node:http');
const { randomUUID } = require('node:crypto');
const { createReadStream, statSync } = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../game');
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.wav': 'audio/wav', '.woff2': 'font/woff2', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg'
};

function createCityServer({ capacity = 8 } = {}) {
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 32) {
    throw new RangeError('Capacity must be an integer from 1 to 32');
  }

  const cities = new Map();
  const players = new Map();

  function closeJob(city, job) {
    city.jobs.delete(job.site);
    for (const id of job.members) {
      const member = city.players.get(id);
      if (member) member.job = null;
    }
  }

  function leaveCrew(player) {
    const crew = player.crew;
    if (!crew) return;
    const { city } = player;
    const job = city.jobs.get(player.job);
    if (job) closeJob(city, job);
    crew.members.delete(player.id);
    player.crew = null;
    if (crew.leader === player.id) {
      for (const id of crew.members) city.players.get(id).crew = null;
      city.crews.delete(crew.code);
    }
  }

  function dropBag(city, bag, pose) {
    Object.assign(bag, { x: pose.x, y: pose.y, z: pose.z, carrier: null, sawPolice: false, expires: Date.now() + 180000 });
    city.bags.set(bag.id, bag);
  }

  function relaySound(player, event, payload, outdoorRange, indoorRange) {
    const origin = player.voicePosition;
    if (!origin || !player.combat.health) return;
    const message = 'event: ' + event + '\ndata: ' + JSON.stringify({ speaker: player.id, ...payload, ...origin }) + '\n\n';
    for (const listener of player.city.players.values()) {
      const at = listener.voicePosition;
      if (listener === player || !at || at.room !== origin.room || !listener.stream || listener.stream.writableNeedDrain) continue;
      if (Math.hypot(origin.x - at.x, origin.y - at.y, origin.z - at.z) < (origin.room ? indoorRange : outdoorRange)) {
        listener.stream.write(message);
      }
    }
  }

  function leave(player) {
    const { city, id, token } = player;
    const bag = city.bags.get(player.bag);
    if (bag && player.pose) dropBag(city, bag, player.pose);
    leaveCrew(player);
    const job = city.jobs.get(player.job);
    if (job) closeJob(city, job);
    players.delete(token);
    city.players.delete(id);
    if (!city.players.size) cities.delete(city.code);
    player.stream?.end();
  }

  function reply(res, status, value) {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(value));
  }

  async function body(req) {
    let data = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      data += chunk;
      if (data.length > 4096) throw Error('Request too large');
    }
    const value = JSON.parse(data);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid request');
    return value;
  }

  async function api(req, res, url) {
    const route = url.pathname.slice('/multiplayer/'.length);
    if (route === 'events' && req.method === 'GET') {
      const player = players.get(url.searchParams.get('ticket'));
      if (!player) return reply(res, 401, { error: 'Rejoin the city' });
      player.stream?.end();
      player.stream = res;
      player.seen = Date.now();
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no'
      });
      res.write(': connected\n\n');
      res.on('close', () => {
        if (player.stream === res) player.stream = null;
      });
      return;
    }

    if (req.method !== 'POST') return reply(res, 405, { error: 'Method unavailable' });
    const data = await body(req);
    if (route === 'join') {
      const map = ['manhattan', 'regional', 'classic'].includes(data.map) && data.map;
      const code = typeof data.code === 'string' ? data.code.trim().toUpperCase() : '';
      if (!map) return reply(res, 400, { error: 'Unknown map' });
      let city = cities.get(code);
      if (code && !city) return reply(res, 404, { error: 'City code not found' });
      if (city && city.map !== map) return reply(res, 409, { error: 'Open the same map as the host' });
      if (city?.players.size >= capacity) return reply(res, 409, { error: 'City is full' });
      if (!city) {
        if (cities.size >= 16) return reply(res, 503, { error: 'Host has reached its city limit' });
        city = { code: randomUUID().slice(0, 8).toUpperCase(), map, players: new Map(), jobs: new Map(), crews: new Map(), bags: new Map() };
        cities.set(city.code, city);
      }
      const player = { city, id: randomUUID(), token: randomUUID(), seen: Date.now(), receipts: new Map(), combat: { health: 100, revision: 0 } };
      city.players.set(player.id, player);
      players.set(player.token, player);
      return reply(res, 200, { id: player.id, ticket: player.token, code: city.code, capacity });
    }

    const token = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1];
    const player = players.get(token);
    if (!player) return reply(res, 401, { error: 'Rejoin the city' });
    const { city } = player;
    player.seen = Date.now();
    const active = city.jobs.get(player.job);
    if (route === 'leave') leave(player);
    else if (route === 'crew/leave') {
      if (active) return reply(res, 409, { error: 'Finish the active job first' });
      leaveCrew(player);
    } else if (route === 'crew/join') {
      if (player.crew || active) return reply(res, 409, { error: 'Leave your current crew or finish your job first' });
      const code = typeof data.code === 'string' ? data.code.trim().toUpperCase() : '';
      let crew = city.crews.get(code);
      if (code && !crew) return reply(res, 404, { error: 'Crew code not found in this city' });
      if (!crew) {
        crew = { code: randomUUID().slice(0, 8).toUpperCase(), leader: player.id, members: new Set() };
        city.crews.set(crew.code, crew);
      }
      if (crew.members.size >= 2 || city.players.get(crew.leader).job) {
        return reply(res, 409, { error: 'Crew is full or already on a job' });
      }
      crew.members.add(player.id);
      player.crew = crew;
    } else if (route === 'pose') {
      const { x, y, z, yaw, mode, indoors, speed, carriedCash } = data;
      if (![x, y, z, yaw].every(value => Number.isFinite(value) && Math.abs(value) <= 100000)
        || ![0, 1, 2].includes(mode)) return reply(res, 400, { error: 'Invalid position' });
      const velocity = value => Number.isFinite(value) && Math.abs(value) <= 150 ? value : 0;
      const vx=velocity(data.vx),vy=velocity(data.vy),vz=velocity(data.vz);
      player.pose = { id: player.id, x, y, z, yaw, mode, indoors: indoors === true, speed: Number.isFinite(speed) ? speed : null, vx, vy, vz };
      const room = data.voiceRoom;
      player.voicePosition = !player.pose.indoors ? { x, y, z, room: null }
        : room && typeof room.room === 'string' && room.room.length > 0 && room.room.length <= 96
          && [room.x, room.z].every(value => Number.isFinite(value) && Math.abs(value) <= 250)
          ? { x: room.x, y: Number.isFinite(room.y) && Math.abs(room.y) <= 250 ? room.y : 0, z: room.z, room: room.room } : null;
      const now = Date.now();
      if (data.alive !== false) {
        if (Number.isInteger(data.voice) && data.voice >= 0 && data.voice < 32 && now >= (player.nextVoice || 0)) {
          player.nextVoice = now + 850;
          relaySound(player, 'voice', { take: data.voice }, 55, 18);
        }
        if (Number.isInteger(data.shots) && data.shots > 0 && data.shots <= 2 && now >= (player.nextShotSound || 0)) {
          player.nextShotSound = now + (data.shots === 2 ? 90 : 45);
          const payload = { count: data.shots };
          if (Array.isArray(data.shotWeapons) && data.shotWeapons.length === data.shots
            && data.shotWeapons.every(weapon => [2, 3, 4, 5, 6, 7, 9, 10, 11].includes(weapon))) {
            payload.weapons = data.shotWeapons;
          }
          relaySound(player, 'shot', payload, 125, 28);
        }
        if (data.horn === true && mode === 1 && !player.pose.indoors && now >= (player.nextHorn || 0)) {
          player.nextHorn = now + 330;
          relaySound(player, 'horn', {}, 65, 0);
        }
      }
      player.motionAudio = {
        mode, vx, vy, vz, speed: Number.isFinite(data.audioSpeed) ? Math.min(130, Math.abs(data.audioSpeed)) : 0,
        surface: ['pavement','grass','gravel','puddle'].includes(data.surface) ? data.surface : 'pavement',
        grounded: data.grounded === true, running: data.engineRunning === true,
        carStyle: Number.isInteger(data.carStyle) && data.carStyle >= 0 && data.carStyle < 10 ? data.carStyle : 0,
        workRig: ['bus', 'tow', 'truck', 'van'].includes(data.workRig) ? data.workRig : null
      };
      player.carriedCash = Number.isSafeInteger(carriedCash) && carriedCash > 0 ? carriedCash : 0;
      const bag = city.bags.get(player.bag);
      if (bag && data.alive === false) {
        player.bag = null;
        dropBag(city, bag, player.pose);
      } else if (bag) {
        bag.sawPolice ||= Number.isInteger(data.wanted) && data.wanted > 0 && data.wanted <= 5;
        player.bagClear = data.wanted === 0 && data.dispatchPending === false;
      }
      if (active?.leader === player.id && (mode !== 1 || indoors)) active.passenger = null;
    } else if (route === 'combat/hit') {
      const target = city.players.get(data.target);
      const from = player.pose;
      const to = target?.pose;
      const now = Date.now();
      if (!from || !to || target === player || from.indoors || to.indoors || from.mode !== 0
        || to.mode === 2 || active?.passenger === player.id
        || city.jobs.get(target.job)?.passenger === target.id
        || !player.combat.health || !target.combat.health || now < (target.protectedUntil || 0)
        || now < (player.nextHit || 0)
        || Math.hypot(from.x - to.x, from.y - to.y, from.z - to.z) > 120) {
        return reply(res, 409, { error: 'Player hit unavailable' });
      }
      const point = [data.x, data.y, data.z];
      if (!point.every(Number.isFinite) || Math.hypot(data.x - to.x, data.z - to.z) > (to.mode === 1 ? 2.8 : 1.5)
        || data.y < to.y - .75 || data.y > to.y + 2.6) {
        return reply(res, 409, { error: 'Shot missed' });
      }
      player.nextHit = now + 220;
      const combat = target.combat;
      combat.health = Math.max(0, combat.health - 25);
      combat.revision++;
      if (!combat.health) {
        combat.fatalSource = { x: from.x, z: from.z };
        target.respawnAt = now + 2000;
        const amount = Math.min(500, Math.floor((target.carriedCash || 0) / 10));
        if (amount) {
          const id = randomUUID();
          target.carriedCash -= amount;
          target.receipts.set(id, { id, kind: 'pvp', amount: -amount });
          player.receipts.set(id, { id, kind: 'pvp', amount });
        }
        const job = city.jobs.get(target.job);
        const carried = city.bags.get(target.bag);
        if (carried) {
          target.bag = null;
          dropBag(city, carried, to);
        } else if (job?.leader === target.id && job.phase === 'escape' && job.loot > 0) {
          dropBag(city, { id: randomUUID(), amount: job.loot, name: job.name }, to);
        }
        if (job?.leader === target.id) closeJob(city, job);
      }
      return reply(res, 200, { killed: !combat.health });
    } else if (route === 'combat/respawn') {
      if (player.combat.health || Date.now() < player.respawnAt) {
        return reply(res, 409, { error: 'Respawn is unavailable' });
      }
      player.combat.health = 100;
      delete player.combat.fatalSource;
      player.combat.revision++;
      player.protectedUntil = Date.now() + 4000;
    } else if (route === 'bag/pickup') {
      const bag = city.bags.get(data.id);
      const pose = player.pose;
      if (!bag || bag.carrier || bag.expires <= Date.now() || active || player.bag
        || !player.combat.health || !pose || pose.indoors || pose.mode !== 0
        || Math.hypot(pose.x - bag.x, pose.y - bag.y, pose.z - bag.z) > 3) {
        return reply(res, 409, { error: 'Loot bag is unavailable' });
      }
      bag.carrier = player.id;
      bag.sawPolice = false;
      player.bag = bag.id;
      player.bagClear = false;
    } else if (route === 'bag/cash') {
      if (player.receipts.get(data.id)?.kind === 'stolen-bag') return reply(res, 200, {});
      const bag = city.bags.get(data.id);
      const pose = player.pose;
      if (!bag || bag.carrier !== player.id || !player.combat.health || !pose || pose.indoors || pose.mode === 2
        || !bag.sawPolice || !player.bagClear || Math.hypot(pose.x - bag.x, pose.z - bag.z) < 75) {
        return reply(res, 409, { error: 'Lose the police and clear the pickup area' });
      }
      city.bags.delete(bag.id);
      player.bag = null;
      player.receipts.set(bag.id, { id: bag.id, kind: 'stolen-bag', amount: bag.amount, name: bag.name });
    } else if (route === 'bag/abandon') {
      const bag = city.bags.get(data.id);
      if (bag?.carrier === player.id) {
        city.bags.delete(bag.id);
        player.bag = null;
      }
    } else if (route === 'job/start') {
      const { site, name } = data;
      if (typeof site !== 'string' || !/^[a-z ]{1,24}@-?\d{1,6},-?\d{1,6}$/i.test(site)
        || typeof name !== 'string' || name.length > 100) return reply(res, 400, { error: 'Invalid job' });
      if (active || player.bag || city.jobs.has(site)) return reply(res, 409, { error: 'That location or player already has an active job' });
      if (player.crew && player.crew.leader !== player.id) return reply(res, 409, { error: 'Your crew leader starts the job' });
      const members = player.crew ? [...player.crew.members] : [player.id];
      if (members.some(id => city.players.get(id).job)) return reply(res, 409, { error: 'A crew member is already on a job' });
      const job = { id: randomUUID(), site, name, phase: 'approach', leader: player.id, members, loot: 0 };
      city.jobs.set(site, job);
      for (const id of members) city.players.get(id).job = site;
      return reply(res, 200, { id: job.id, coop: members.length > 1 });
    } else if (route === 'job/board') {
      const driver = city.players.get(active?.leader)?.pose;
      const passenger = player.pose;
      if (!active || data.id !== active.id || !active.car || active.leader === player.id
        || !driver || driver.mode !== 1 || driver.indoors || driver.speed === null || Math.abs(driver.speed) > 1.5
        || !passenger || passenger.indoors || passenger.mode !== 0
        || Math.hypot(driver.x - passenger.x, driver.y - passenger.y, driver.z - passenger.z) > 5
        || (!active.passenger && Math.hypot(driver.x - active.car.x, driver.z - active.car.z) > 12)) {
        return reply(res, 409, { error: 'Meet your driver on foot at the marked car while it is stopped' });
      }
      active.passenger = player.id;
    } else if (route === 'job/ack') {
      player.receipts.delete(data.id);
    } else if (route === 'job/update') {
      if (player.receipts.has(data.id) && data.phase === 'complete') return reply(res, 200, {});
      const job = active;
      if (!job || job.id !== data.id || job.leader !== player.id) return reply(res, 409, { error: 'Job is no longer active' });
      if (data.phase === 'end') closeJob(city, job);
      else if (data.phase === 'claim' && job.phase === 'escape' && job.members.length === 1 && player.combat.health) closeJob(city, job);
      else if (data.phase === 'collect' && job.phase === 'approach') job.phase = 'collect';
      else if (data.phase === 'loot' && job.phase === 'collect'
        && Number.isInteger(data.loot) && data.loot >= job.loot && data.loot <= 100000) job.loot = data.loot;
      else if (data.phase === 'escape' && job.phase === 'collect') {
        if (job.members.length > 1) {
          const { x, z } = data.car || {};
          if (![x, z].every(value => Number.isFinite(value) && Math.abs(value) <= 100000)) {
            return reply(res, 400, { error: 'Missing getaway car' });
          }
          job.car = { x, z };
        }
        if (data.loot !== undefined) {
          if (!Number.isInteger(data.loot) || data.loot < job.loot || data.loot > 100000) {
            return reply(res, 400, { error: 'Invalid loot total' });
          }
          job.loot = data.loot;
        }
        job.phase = 'escape';
      } else if (data.phase === 'complete' && job.phase === 'escape' && job.passenger && job.loot > 0
        && player.pose?.mode === 1 && !player.pose.indoors
        && Math.hypot(player.pose.x - job.car.x, player.pose.z - job.car.z) >= 50) {
        const share = Math.floor(job.loot / job.members.length);
        for (const [index, id] of job.members.entries()) {
          const amount = share + (index === 0 ? job.loot % job.members.length : 0);
          city.players.get(id).receipts.set(job.id, { id: job.id, amount, name: job.name });
        }
        closeJob(city, job);
      } else return reply(res, 409, { error: 'The crew has not cleared the getaway together' });
    } else return reply(res, 404, { error: 'Unknown route' });
    return reply(res, 200, {});
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname.startsWith('/multiplayer/')) return await api(req, res, url);
      const file = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
      const type = types[path.extname(file)];
      if (!file.startsWith(root + path.sep) || !type || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
        return reply(res, 404, { error: 'File not found' });
      }
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
      createReadStream(file).on('error', () => res.destroy()).pipe(res);
    } catch {
      if (!res.headersSent) reply(res, 400, { error: 'Invalid request' });
      else res.destroy();
    }
  });

  const snapshots = setInterval(() => {
    const cutoff = Date.now() - 15000;
    for (const player of players.values()) {
      if (player.seen < cutoff) leave(player);
    }
    for (const city of cities.values()) {
      for (const bag of city.bags.values()) {
        if (!bag.carrier && bag.expires <= Date.now()) city.bags.delete(bag.id);
      }
      const jobs = [...city.jobs.values()].map(({ name, phase }) => ({ name, phase }));
      const positions = [...city.players.values()].filter(player => city.jobs.get(player.job)?.passenger !== player.id)
        .filter(player => player.pose && !player.pose.indoors)
        .map(player => {
          const job = city.jobs.get(player.job);
          const carryingLoot = !!player.bag || job?.leader === player.id && job.phase === 'escape' && job.loot > 0;
          return { ...player.pose, alive: !!player.combat.health, carryingLoot };
        });
      for (const player of city.players.values()) {
        if (!player.stream || player.stream.writableNeedDrain) continue;
        const origin = player.pose;
        const nearby = origin && !origin.indoors ? positions.filter(pose =>
          pose.id !== player.id && Math.abs(pose.x - origin.x) <= 500 && Math.abs(pose.z - origin.z) <= 500) : [];
        const job = city.jobs.get(player.job);
        const driver = city.players.get(job?.leader)?.pose;
        const ride = job?.passenger === player.id && driver?.mode === 1 && !driver.indoors ? driver : null;
        const crew = player.crew && { code: player.crew.code, leader: player.crew.leader === player.id, count: player.crew.members.size };
        const bags = origin && !origin.indoors ? [...city.bags.values()].filter(bag => !bag.carrier
          && Math.hypot(bag.x - origin.x, bag.z - origin.z) <= 150) : [];
        const carriedBag = city.bags.get(player.bag);
        const at = player.voicePosition;
        const audioPeers = at ? [...city.players.values()].filter(peer => {
          const from = peer.voicePosition;
          return peer !== player && from && peer.combat.health && peer.motionAudio
            && city.jobs.get(peer.job)?.passenger !== peer.id && from.room === at.room
            && Math.hypot(from.x-at.x, from.y-at.y, from.z-at.z) < (at.room ? 18 : 65);
        }).map(peer => ({ id: peer.id, ...peer.voicePosition, ...peer.motionAudio })) : [];
        const snapshot = { nearby, audioPeers, jobs, bags, carriedBag, count: city.players.size, crew, job, ride, combat: player.combat, receipts: [...player.receipts.values()] };
        player.stream.write('data: ' + JSON.stringify(snapshot) + '\n\n');
      }
    }
  }, 100);
  snapshots.unref();
  server.on('close', () => clearInterval(snapshots));
  return server;
}

if (require.main === module) {
  const host = process.env.NYC_HOST || '0.0.0.0';
  const port = Number(process.env.NYC_PORT || 8737);
  const capacity = Number(process.env.NYC_CAPACITY || 8);
  createCityServer({ capacity }).listen(port, host, () => {
    console.log(`NYC multiplayer · ${capacity} players per city · http://localhost:${port}/?manhattan=1`);
    console.log('On the same network, use this computer’s LAN address and the same port.');
  });
}

module.exports = { createCityServer };
