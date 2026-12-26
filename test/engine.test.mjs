import test from 'node:test'
import assert from 'node:assert/strict'
import { plan, planOriginal, sample } from '../engine.mjs'

const fresh = () => structuredClone(sample)
const byId = (plan, id) => plan.rows.find(row => row.id === id)

function checkSchedule(input, out) {
  const assigned = new Map(input.agents.map(a => [a.id, []]))
  assert.equal(out.rows.length, input.tasks.length)
  for (const [i, row] of out.rows.entries()) {
    const task = input.tasks[i]
    assert.equal(row.id, task.id)
    assert.equal(row.previous, task.owner)
    assert.equal(row.title, task.title)
    assert.ok(row.reason && row.checkpoint)
    if (row.state === 'blocked') {
      assert.equal(row.owner, null)
      assert.equal(row.start, null)
      assert.equal(row.end, null)
      continue
    }
    assert.equal(row.state, row.owner === row.previous ? 'kept' : 'moved')
    assert.ok(row.start >= 0)
    assert.equal(row.end - row.start, task.minutes)
    const agent = input.agents.find(a => a.id === row.owner)
    assert.ok(agent.online && agent.skills.includes(task.skill))
    if (task.private) assert.equal(row.owner, task.owner)
    for (const key of task.after) {
      const dependency = byId(out, key)
      assert.notEqual(dependency.end, null)
      assert.ok(dependency.end <= row.start)
    }
    assigned.get(agent.id).push(row)
  }
  for (const agent of input.agents) {
    const rows = assigned.get(agent.id).sort((a, b) => a.start - b.start)
    let free = 0, work = 0
    for (const row of rows) {
      assert.ok(free <= row.start)
      free = row.end
      work += row.end - row.start
    }
    assert.ok(work <= agent.minutes)
  }
  assert.equal(out.blocked, out.rows.filter(r => r.state === 'blocked').length)
  assert.equal(out.moved, out.rows.filter(r => r.state === 'moved').length)
  assert.equal(out.late, out.rows.filter(r => r.end > input.deadline).length)
  assert.equal(out.finish, Math.max(0, ...out.rows.map(r => r.end ?? 0)))
}

test('healthy zine keeps all owners with seven minutes of slack', () => {
  const input = fresh()
  const out = plan(input)
  checkSchedule(input, out)
  assert.deepEqual(input, sample)
  assert.deepEqual(out, plan(input))
  assert.deepEqual([out.finish, out.moved, out.saved, out.late, out.blocked], [38, 0, 0, 0, 0])
})

test('Comet drops out and the handoff unlocks parallel work', () => {
  const input = fresh()
  input.agents[0].online = false
  const out = plan(input)
  checkSchedule(input, out)
  assert.deepEqual(out.rows.map(r => r.owner), ['nova', 'ember', 'orbit', 'nova', 'orbit'])
  assert.equal(out.finish, 38)
  assert.equal(out.moved, 2)
  assert.equal(out.saved, 13 + 18 + 9 + 7)
  assert.match(byId(out, 'select').reason, /offline/)
  assert.equal(byId(out, 'select').checkpoint, input.tasks[0].checkpoint)
  assert.deepEqual(out, plan(input))
})

test('original owners preserve outages, quotas, dependencies and the deadline', () => {
  const input = fresh()
  input.agents[0].online = false
  const original = planOriginal(input)
  assert.deepEqual([original.finish, original.blocked, original.late], [8, 4, 0])
  assert.deepEqual(byId(original, 'releases'), { id: 'releases', owner: 'ember', start: 0, end: 8, state: 'kept' })
  assert.deepEqual(byId(original, 'export'), { id: 'export', owner: null, start: null, end: null, state: 'blocked' })
  assert.ok(!JSON.stringify(original).includes(input.tasks[1].checkpoint))
  input.agents[0].online = true
  input.agents[0].minutes = 13
  input.deadline = 20
  const limited = planOriginal(input)
  assert.deepEqual([limited.finish, limited.blocked, limited.late], [22, 2, 1])
  assert.equal(byId(limited, 'captions').start, 13)
  assert.equal(byId(limited, 'spreads').owner, null)
  input.deadline = 0
  assert.throws(() => planOriginal(input), TypeError)
})

test('quota exhaustion triggers the smallest necessary handoff', () => {
  const input = fresh()
  input.agents[0].minutes = 13
  const out = plan(input)
  checkSchedule(input, out)
  assert.equal(out.moved, 1)
  assert.equal(byId(out, 'spreads').owner, 'orbit')
  assert.equal(out.saved, 18 + 7)
  assert.equal(out.finish, 38)
})

test('privacy overrides the availability of a second qualified reviewer', () => {
  for (const [outage, reason] of [
    [{ online: false }, /Ember.*offline/],
    [{ minutes: 7 }, /Ember.*8 min.*7 min/],
    [{ skills: ['proof'] }, /Ember.*review skill/]
  ]) {
    const input = fresh()
    Object.assign(input.agents[1], outage)
    const out = plan(input)
    checkSchedule(input, out)
    assert.equal(out.blocked, 2)
    assert.equal(byId(out, 'releases').owner, null)
    assert.match(byId(out, 'releases').reason, reason)
    assert.ok(!JSON.stringify(out).includes(input.tasks[1].checkpoint))
    assert.match(byId(out, 'export').reason, /Waiting/)
    input.tasks[1].private = false
    const unlocked = plan(input)
    checkSchedule(input, unlocked)
    assert.equal(unlocked.blocked, 0)
    assert.equal(byId(unlocked, 'releases').owner, 'nova')
  }
})

test('a partial rescue excludes late and blocked work from recovered minutes', () => {
  const input = fresh()
  input.agents[0].online = false
  input.deadline = 22
  const out = plan(input)
  checkSchedule(input, out)
  assert.equal(out.saved, 13 + 9)
  assert.equal(out.late, 2)
  assert.equal(out.blocked, 0)
  input.agents.forEach(a => { a.online = false })
  const empty = plan(input)
  checkSchedule(input, empty)
  assert.deepEqual([empty.finish, empty.blocked, empty.late, empty.saved], [0, 5, 0, 0])
})

test('task input order does not constrain dependency order', () => {
  const input = fresh()
  input.tasks.reverse()
  const out = plan(input)
  checkSchedule(input, out)
  assert.equal(out.finish, 38)
  assert.equal(out.rows[0].id, 'export')
})

test('search schedules two short jobs before a long one to meet more deadlines', () => {
  const input = fresh()
  input.deadline = 10
  input.agents.length = 1
  input.tasks = [10, 6, 4].map((minutes, i) => ({
    ...input.tasks[0], id: 'job' + i, minutes
  }))
  const out = plan(input)
  checkSchedule(input, out)
  assert.equal(out.late, 1)
  assert.equal(byId(out, 'job0').start, 10)
  assert.equal(out.moved, 0)
  assert.equal(out.saved, 0)
})

test('search reserves the only multi-skilled worker for the exclusive job', () => {
  const input = fresh()
  input.agents = [input.agents[0], input.agents[2]]
  input.agents[0].minutes = 18
  input.tasks = [input.tasks[0], { ...input.tasks[2], after: [] }]
  const out = plan(input)
  checkSchedule(input, out)
  assert.equal(out.blocked, 0)
  assert.equal(out.moved, 1)
  assert.equal(byId(out, 'select').owner, 'nova')
  assert.equal(byId(out, 'spreads').owner, 'comet')
})

test('all sample outage combinations are deterministic, feasible and non-mutating', () => {
  for (let mask = 0; mask < 16; mask++) {
    const input = fresh()
    input.agents.forEach((a, i) => { a.online = Boolean(mask & (1 << i)) })
    const clone = structuredClone(input)
    const result = plan(input)
    const baseline = planOriginal(input)
    const recovered = result.rows.reduce((total, row, i) => {
      const before = baseline.rows[i]
      assert.ok(before.owner === null || before.owner === input.tasks[i].owner)
      const gained = row.end !== null && row.end <= input.deadline &&
        (before.end === null || before.end > input.deadline)
      return total + (gained ? input.tasks[i].minutes : 0)
    }, 0)
    assert.equal(result.saved, recovered)
    checkSchedule(input, result)
    assert.deepEqual(result, plan(clone))
    assert.deepEqual(input, clone)
  }
})

test('closed schema rejects malformed wire data, cycles and out-of-range inputs', () => {
  for (const edit of [
    x => { x.unknown = true },
    x => { x.title = '<svg>' },
    x => { x.deadline = 0 },
    x => { x.deadline = 1441 },
    x => { x.agents[0].minutes = -1 },
    x => { x.agents[0].minutes = 2.5 },
    x => { x.agents[0].online = 'yes' },
    x => { x.agents[0].id = 'nova' },
    x => { x.agents[0].skills.push('edit') },
    x => { x.tasks[0].id = 'select\n' },
    x => { x.tasks[0].id = 'spreads' },
    x => { x.tasks[0].private = 0 },
    x => { x.tasks[0].owner = 'unknown' },
    x => { x.tasks[0].minutes = 0 },
    x => { x.tasks[0].minutes = Infinity },
    x => { x.tasks[0].checkpoint = 'x'.repeat(241) },
    x => { x.tasks[0].after = ['export'] },
    x => { x.tasks[1].after = ['releases'] },
    x => { x.tasks[2].after = ['select', 'select'] },
    x => { x.tasks[1].after = ['ghost'] },
    x => { x.tasks[0].callback = 'ignored' },
    x => { x.tasks = Array(7).fill(x.tasks[0]) },
    x => { x.agents = Array(7).fill(x.agents[0]) },
    x => { x.tasks = new Array(3) },
    x => { x.tasks = [] },
    x => { x.agents = [] }
  ]) {
    const input = fresh()
    edit(input)
    assert.throws(() => plan(input), TypeError, String(edit))
  }
  for (const bad of [null, false, 1, NaN, 'text', {}, []]) {
    assert.throws(() => plan(bad), TypeError)
  }
})

test('a checkpoint stays plain text and a property getter is never invoked', () => {
  const input = fresh()
  input.tasks[0].checkpoint = 'throw new Error("This is a note")'
  assert.equal(plan(input).rows[0].checkpoint, input.tasks[0].checkpoint)
  let read = false
  Object.defineProperty(input.tasks[0], 'checkpoint', { get() { read = true } })
  assert.throws(() => plan(input), TypeError)
  assert.equal(read, false)
})
