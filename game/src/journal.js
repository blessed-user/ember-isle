export const SIDE_QUESTS = [
  { id: 'greetings', title: 'Isle Greetings', desc: 'Speak with all six islanders', target: 6 },
  { id: 'shards', title: 'Shard Hunter', desc: 'Gather all fifteen aether shards', target: 15 },
  { id: 'cartographer', title: "Cartographer's Round", desc: 'Discover all five landmarks', target: 5 },
  { id: 'roadrunner', title: 'Roadrunner', desc: 'Drive the rover 1,000 metres', target: 1000 },
  { id: 'firstlight', title: 'First Light', desc: 'Light the first ember beacon', target: 1 },
];

export function createJournal() {
  const talked = new Set();
  const discovered = new Set();
  const done = new Set();
  let shards = 0;
  let metres = 0;
  let lit = 0;

  function talk(id) { talked.add(id); }
  function discover(id) { discovered.add(id); }
  function addShard() { shards++; }
  function addMetres(m) { metres += m; }
  function litBeacon(n) { lit = Math.max(lit, n); }
  function hasDiscovered(id) { return discovered.has(id); }
  function hasTalked(id) { return talked.has(id); }
  function shardCount() { return shards; }
  function doneCount() { return done.size; }

  function valueOf(id) {
    if (id === 'greetings') return talked.size;
    if (id === 'shards') return shards;
    if (id === 'cartographer') return discovered.size;
    if (id === 'roadrunner') return metres;
    if (id === 'firstlight') return lit;
    return 0;
  }

  function progress(id) {
    const q = SIDE_QUESTS.find((x) => x.id === id);
    if (!q) return 0;
    return Math.min(valueOf(id), q.target);
  }

  function evaluate() {
    const out = [];
    for (const q of SIDE_QUESTS) {
      if (done.has(q.id)) continue;
      if (valueOf(q.id) >= q.target) {
        done.add(q.id);
        out.push({ id: q.id, title: q.title });
      }
    }
    return out;
  }

  return {
    talk, discover, addShard, addMetres, litBeacon,
    hasDiscovered, hasTalked, shardCount, doneCount,
    evaluate, progress,
  };
}
