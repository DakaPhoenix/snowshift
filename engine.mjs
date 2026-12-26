// Snowshift's planner is pure. The same input runs in a browser or on a Sprite.
// All times are whole minutes from now. Agent minutes are remaining work quota,
// so waiting for a dependency consumes wall time but does not use quota.
export const sample = {
  title: 'First Snow · A winter photo zine',
  deadline: 45,
  agents: [
    { id: 'comet', name: 'Comet', skills: ['edit', 'layout', 'proof'], online: true, minutes: 36 },
    { id: 'ember', name: 'Ember', skills: ['review', 'proof'], online: true, minutes: 20 },
    { id: 'nova', name: 'Nova', skills: ['edit', 'proof', 'review'], online: true, minutes: 26 },
    { id: 'orbit', name: 'Orbit', skills: ['layout', 'print'], online: true, minutes: 28 }
  ],
  tasks: [
    { id: 'select', title: 'Choose the final eight photos', skill: 'edit', minutes: 13,
      after: [], owner: 'comet', private: false,
      checkpoint: 'Twelve frames shortlisted. Keep the station shot as the opener.' },
    { id: 'releases', title: 'Check photo releases', skill: 'review', minutes: 8,
      after: [], owner: 'ember', private: true,
      checkpoint: 'Three releases checked. Verify the last two in the private folder.' },
    { id: 'spreads', title: 'Lay out the spreads', skill: 'layout', minutes: 18,
      after: ['select'], owner: 'comet', private: false,
      checkpoint: 'Cover locked. Place the eight photos in the saved two-page grid.' },
    { id: 'captions', title: 'Proof the captions', skill: 'proof', minutes: 9,
      after: ['select'], owner: 'nova', private: false,
      checkpoint: 'Captions drafted. Match each place name to the final sequence.' },
    { id: 'export', title: 'Export the print PDF', skill: 'print', minutes: 7,
      after: ['releases', 'spreads', 'captions'], owner: 'orbit', private: false,
      checkpoint: 'Print preset saved. Check bleed and embed fonts before export.' }
  ]
}

// Validate the closed wire format before planning. Never evaluate a checkpoint,
// template a command, or accept an injected assignment from the input.
const fail = field => { throw new TypeError('Invalid Snowshift ' + field) }
const data = (x, key) => {
  const p = Object.getOwnPropertyDescriptor(x, key)
  return p?.enumerable && Object.hasOwn(p, 'value')
}
function record(x, fields, field) {
  if (!x || typeof x !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) ||
      Reflect.ownKeys(x).length !== fields.length || !fields.every(k => data(x, k))) fail(field)
}
function list(x, min, max, field) {
  if (!Array.isArray(x) || Object.getPrototypeOf(x) !== Array.prototype || x.length < min || x.length > max ||
      Reflect.ownKeys(x).length !== x.length + 1) fail(field)
  for (let i = 0; i < x.length; i++) if (!data(x, i)) fail(field)
}
function text(x, n, field) {
  if (typeof x !== 'string' || !x.length || x.length > n || x.trim() !== x ||
      /[<>\p{Cc}\p{Cf}]/u.test(x)) fail(field)
}
function slug(x, field) {
  if (typeof x !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,31}$/.test(x)) fail(field)
}
function minutes(x, min, field) {
  if (!Number.isInteger(x) || x < min || x > 1440) fail(field)
}
function unique(xs, field) {
  if (new Set(xs).size !== xs.length) fail(field)
}
function validate(input) {
  record(input, ['title', 'deadline', 'agents', 'tasks'], 'project')
  const { agents, tasks } = input
  text(input.title, 100, 'title')
  minutes(input.deadline, 1, 'deadline')
  // Bound the exact search by design. A larger job must be split into batches.
  list(agents, 1, 6, 'agents')
  list(tasks, 1, 6, 'tasks')
  for (const a of agents) {
    record(a, ['id', 'name', 'skills', 'online', 'minutes'], 'agent')
    slug(a.id, 'agent id')
    text(a.name, 48, 'agent name')
    list(a.skills, 1, 12, 'skills')
    for (const skill of a.skills) slug(skill, 'skill')
    unique(a.skills, 'duplicate skill')
    minutes(a.minutes, 0, 'agent minutes')
    if (typeof a.online !== 'boolean') fail('online flag')
  }
  unique(agents.map(a => a.id), 'duplicate agent')
  const byId = new Map(agents.map((a, i) => [a.id, i]))
  for (const t of tasks) {
    record(t, ['id', 'title', 'skill', 'minutes', 'after', 'owner', 'checkpoint', 'private'], 'task')
    slug(t.id, 'task id')
    text(t.title, 100, 'task title')
    text(t.checkpoint, 240, 'checkpoint')
    slug(t.skill, 'task skill')
    minutes(t.minutes, 1, 'task minutes')
    if (!byId.has(t.owner)) fail('owner')
    if (typeof t.private !== 'boolean') fail('private flag')
    list(t.after, 0, tasks.length - 1, 'dependencies')
    for (const dep of t.after) slug(dep, 'dependency id')
    unique(t.after, 'duplicate dependency')
  }
  unique(tasks.map(t => t.id), 'duplicate task')
  const index = new Map(tasks.map((t, i) => [t.id, i]))
  const deps = tasks.map(t => t.after.map(id => {
    if (!index.has(id)) fail('unknown dependency')
    return index.get(id)
  }))
  const mark = tasks.map(() => 0)
  function visit(i) {
    if (mark[i] === 1) fail('dependency cycle')
    if (mark[i] === 2) return
    mark[i] = 1
    deps[i].forEach(visit)
    mark[i] = 2
  }
  tasks.forEach((_, i) => visit(i))
  return { agents, tasks, deps, deadline: input.deadline, owners: tasks.map(t => byId.get(t.owner)) }
}

// Search every feasible task ordering and assignment. For a fixed ordering,
// starting each job as early as possible can never make another job later.
// Sorting starts by (time, task index) removes equivalent interleavings.
function search({ agents, tasks, deps, deadline, owners }, fixed) {
  const pool = tasks.map((t, i) => agents
    .map((_, j) => j)
    .filter(j => (j === owners[i] || !(fixed || t.private)) &&
      agents[j].online && agents[j].skills.includes(t.skill))
    .sort((a, b) => Number(b === owners[i]) - Number(a === owners[i]) || a - b))
  const free = agents.map(() => 0)
  const quota = agents.map(a => a.minutes)
  const chosen = tasks.map(() => -1)
  const ends = tasks.map(() => null)
  let best
  function walk(prev, time, count, onTime, moved, finish, sum) {
    // Prefer on-time tasks, then fewer blockers, then fewer handoffs. Break
    // ties by final and total completion time, then stable traversal order.
    const score = [onTime, count, -moved, -finish, -sum]
    const delta = best && score.findIndex((n, i) => n !== best.score[i])
    if (!best || (delta >= 0 && score[delta] > best.score[delta])) {
      best = { score, chosen: chosen.slice(), ends: ends.slice(), quota: quota.slice(), finish, moved }
    }
    if (count === tasks.length) return
    let possible = count, punctual = onTime
    for (let i = 0; i < tasks.length; i++) {
      if (chosen[i] >= 0) continue
      const duration = tasks[i].minutes
      let earliest = Infinity
      for (const j of pool[i]) {
        if (quota[j] >= duration) earliest = Math.min(earliest, Math.max(time, free[j]))
      }
      if (earliest < Infinity) possible++
      if (earliest + duration <= deadline) punctual++
    }
    // Optimistic bound, ignoring dependencies and shared capacity.
    if (punctual < best.score[0] || (punctual === best.score[0] &&
        (possible < best.score[1] || (possible === best.score[1] && moved > best.moved)))) return
    for (let i = 0; i < tasks.length; i++) {
      if (chosen[i] >= 0 || deps[i].some(k => ends[k] === null)) continue
      const ready = deps[i].reduce((t, k) => Math.max(t, ends[k]), 0)
      const duration = tasks[i].minutes
      for (const j of pool[i]) {
        const before = free[j]
        const start = Math.max(before, ready)
        if (quota[j] < duration || start < time || (start === time && i < prev)) continue
        const end = start + duration
        chosen[i] = j
        ends[i] = free[j] = end
        quota[j] -= duration
        walk(i, start, count + 1, onTime + Number(end <= deadline),
          moved + Number(j !== owners[i]), Math.max(finish, end), sum + end)
        quota[j] += duration
        free[j] = before
        ends[i] = null
        chosen[i] = -1
      }
    }
  }
  walk(-1, 0, 0, 0, 0, 0, 0)
  return best
}

// The same outage and quota limits with transfers disabled. The comparison
// only needs timing and ownership, so it never carries checkpoint text.
export function planOriginal(input) {
  const project = validate(input)
  const { finish, ends } = search(project, true)
  let blocked = 0, late = 0
  const rows = project.tasks.map((t, i) => {
    const end = ends[i]
    if (end === null) {
      blocked++
      return { id: t.id, owner: null, start: null, end, state: 'blocked' }
    }
    if (end > project.deadline) late++
    return { id: t.id, owner: t.owner, start: end - t.minutes, end, state: 'kept' }
  })
  return { finish, rows, blocked, late }
}

export function plan(input) {
  const project = validate(input)
  const { agents, tasks, deps, owners, deadline } = project
  const result = search(project, false)
  // Gross work recovered by deadline, never hypothetical wait time for an
  // offline agent. Include downstream work unlocked by a handoff. Compare
  // against the best schedule under the SAME outage, quotas and original owners.
  const original = result.moved ? search(project, true) : result
  let saved = 0, blocked = 0, late = 0
  const rows = tasks.map((t, i) => {
    const from = agents[owners[i]]
    const to = agents[result.chosen[i]]
    const end = result.ends[i]
    const state = !to ? 'blocked' : from === to ? 'kept' : 'moved'
    let reason
    if (!to) {
      blocked++
      const missing = deps[i].find(k => result.ends[k] === null)
      if (missing !== undefined) {
        reason = tasks[missing].private ? 'Waiting on a private prerequisite.' : 'Waiting on “' + tasks[missing].title + '”.'
      } else if (t.private) {
        const issue = !from.online ? 'is offline'
          : !from.skills.includes(t.skill) ? 'needs the ' + t.skill + ' skill'
          : 'needs ' + t.minutes + ' min and has ' + result.quota[owners[i]] + ' min left'
        reason = 'This private step must stay with ' + from.name + ', who ' + issue + '.'
      } else if (!agents.some(a => a.online && a.skills.includes(t.skill))) reason = 'No matching agent is online.'
      else reason = 'No matching agent has enough minutes left.'
    } else {
      if (end > deadline) late++
      else if (original.ends[i] === null || original.ends[i] > deadline) saved += t.minutes
      if (t.private) reason = 'Only ' + from.name + ' can handle this private step.'
      else if (from === to) reason = 'Original assignment kept.'
      else if (!from.online) reason = from.name + ' is offline. ' + to.name + ' can resume here.'
      else if (!from.skills.includes(t.skill)) reason = to.name + ' has the required skill.'
      else if (result.quota[owners[i]] < t.minutes) reason = from.name + ' has too few minutes left.'
      else reason = 'Handoff keeps more work on time.'
    }
    return { id: t.id, title: t.title, owner: to?.id ?? null, previous: t.owner,
      start: end === null ? null : end - t.minutes, end, state, reason,
      checkpoint: t.private && !to ? 'Private checkpoint withheld.' : t.checkpoint }
  })
  return { finish: result.finish, saved, moved: result.moved, blocked, late, rows }
}
