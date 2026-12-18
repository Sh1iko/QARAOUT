import test from 'node:test'
import assert from 'node:assert/strict'
import { Mission } from '../src/mission.ts'
import { center, dist, levels, modes, TILE } from '../src/levels.ts'

const idle = { x: 0, y: 0, run: false }
const walk = { ...idle, x: 1 }
const sprint = { ...walk, run: true }
const dt = 1 / 30
const place = (actor, x, y) => Object.assign(actor, center(x, y))

function tick(game, frames, input = idle) {
  for (let i = 0; i < frames; i++) game.update(dt, input)
}

// Follow the game's route with actual player movement so a route through
// a passage too narrow for the character cannot pass the reachability test.
function walkTo(game, target, run = false) {
  const route = game.path(game.player, target)
  assert.ok(route.length, 'No route to ' + JSON.stringify(target))
  const p = game.player
  const tolerance = run ? 3 : 2
  for (const point of route) {
    for (let i = 0; i < 30 && dist(p, point) > tolerance; i++) {
      game.update(dt, { run, x: point.x - p.x, y: point.y - p.y })
      if (game.status === 'caught') return
    }
    assert.ok(dist(p, point) <= tolerance, 'Player blocked on route')
  }
}

levels.forEach(({ name, map }, index) => {
  test(name + ' — map, objectives, optional log and exit', () => {
    const effects = []
    const game = new Mission(index, 2, effect => effects.push(effect))
    game.grace = Infinity // Test geometry independently of stealth.
    assert.ok(map.every(row => row.length === map[0].length && /^#.*#$/.test(row)))
    assert.match(map[0] + map.at(-1), /^#+$/)
    for (const symbol of 'PX123D*abc') assert.equal(map.join('').split(symbol).length, 2, symbol)
    assert.ok(game.grates.length && game.pickups.some(p => p.kind === '+'))
    assert.equal(game.solid(game.door.x, game.door.y), true)
    assert.deepEqual(game.path(game.player, game.door), [])
    if (index === 1) assert.deepEqual(game.path(game.player, game.terminals[2]), [])
    for (const [i, terminal] of game.terminals.entries()) {
      walkTo(game, terminal)
      assert.equal(game.nearby?.terminal, terminal)
      game.interact()
      game.interact()
      assert.equal(game.count, i + 1)
      assert.equal(game.solid(game.door.x, game.door.y), i === 0)
      assert.equal(game.notice, game.data.reports[i])
    }
    assert.ok(game.guards.every(g => g.state === 'listen'))
    assert.equal(game.goal, game.exit)
    for (const [y, row] of map.entries()) {
      for (const [x, tile] of [...row].entries()) {
        if (tile !== '#') assert.ok(game.path(game.start, center(x, y)).length, `Unreachable tile ${x},${y}`)
      }
    }
    walkTo(game, game.pickups.find(p => p.kind === '*'))
    assert.equal(game.log, true)
    walkTo(game, game.exit)
    game.interact()
    assert.equal(game.status, 'won')
    const elapsed = game.elapsed
    tick(game, 10, sprint)
    game.interact()
    assert.equal(game.elapsed, elapsed)
    assert.equal(effects.filter(e => e === 'win').length, 1)
  })

  test(name + ' — drones complete ordered patrols around walls and locked doors', () => {
    modes.forEach((_, difficulty) => {
      const game = new Mission(index, difficulty)
      game.grace = Infinity
      assert.equal(game.guards.length, difficulty + 1)
      const routes = game.guards.map(g => [...g.route.slice(1), g.route[0]])
      for (let frame = 0; frame < 40 / dt && routes.some(r => r.length); frame++) {
        tick(game, 1)
        game.guards.forEach((guard, i) => {
          assert.equal(guard.state, 'patrol')
          assert.ok(game.fits(guard.x, guard.y, 9))
          if (routes[i].length && dist(guard, routes[i][0]) < 7) routes[i].shift()
        })
      }
      assert.ok(routes.every(r => !r.length), 'Patrol stalled or skipped a waypoint')
    })
  })

  test(name + ' — a timed sprint can beat the live easy patrol without extra items', () => {
    // Let the drone pass before taking the shortest route. Try a few starting
    // times so minor patrol speed changes don't require re-recording a run.
    for (let delay = 0; delay <= 9; delay++) {
      const game = new Mission(index, 0)
      game.lampSwitch()
      tick(game, delay / dt)
      for (const target of [...game.terminals, game.exit]) {
        if (game.status === 'caught') break
        walkTo(game, target, true)
        game.interact()
      }
      if (game.status === 'won') return
    }
    assert.fail('Easy route could not be completed with the active patrol')
  })
})

test('Exit is locked early, only generator hall permits out-of-order activation', () => {
  levels.forEach((_, index) => {
    const game = new Mission(index, 0)
    Object.assign(game.player, game.exit)
    game.interact()
    assert.equal(game.status, 'playing')
    Object.assign(game.player, game.terminals[1])
    game.interact()
    assert.equal(game.count, index === 0 ? 1 : 0)
  })
})

test('A wall occludes the player. In sight, a drone sounds one alarm, pursues, then catches', () => {
  const effects = []
  const game = new Mission(0, 0, e => effects.push(e))
  const guard = game.guards[0]
  game.grace = 0
  place(guard, 6, 2)
  guard.angle = 0
  place(game.player, 8, 2)
  tick(game, 12)
  assert.equal(guard.focus, 0)
  place(guard, 1, 5)
  guard.angle = 0
  guard.repath = 0
  place(game.player, 4, 5)
  tick(game, 10)
  assert.equal(game.chase, true)
  tick(game, 90)
  assert.equal(game.status, 'caught')
  assert.deepEqual(effects, ['alarm', 'caught'])
})

test('The log announces its 15-token bonus only once, and the player must still finish', () => {
  const effects = []
  const game = new Mission(1, 1, effect => effects.push(effect))
  Object.assign(game.player, game.pickups.find(p => p.kind === '*'))
  tick(game, 15)
  assert.ok(game.log)
  assert.match(game.notice, /\+15\b/)
  assert.deepEqual(effects, ['power'])
  assert.equal(game.status, 'playing')
})

test('Retry restores resources and respects each difficulty’s checkpoint and progress rules', () => {
  modes.forEach((_, difficulty) => {
    const game = new Mission(0, difficulty)
    Object.assign(game.player, game.terminals[0])
    game.interact()
    const log = game.pickups.find(p => p.kind === '*')
    Object.assign(game.player, log)
    tick(game, 1)
    assert.ok(log.used && game.log)
    game.grace = 0
    Object.assign(game.player, center(3, 12))
    place(game.guards[0], 3, 12)
    tick(game, 1)
    assert.equal(game.status, 'caught')
    game.retry()
    assert.equal(game.status, 'playing')
    assert.equal(dist(game.player, difficulty === 0 ? game.terminals[0] : game.start), 0)
    assert.equal(game.count, difficulty === 2 ? 0 : 1)
    assert.equal(game.log, difficulty !== 2)
    assert.equal(log.used, game.log)
    assert.ok(game.grace > 0 && game.lamp && game.battery === 100 && game.stamina === 100)
    assert.ok(game.guards.every(g => g.state === 'patrol' && dist(g, g.route[0]) === 0))
  })
})

test('Grates creak once per crossing and alert the nearest drone depending on pace and difficulty', () => {
  for (const [difficulty, input, heard] of [[0, walk, false], [0, sprint, true], [1, walk, true]]) {
    const effects = []
    const game = new Mission(0, difficulty, e => effects.push(e))
    const grate = game.grates[0]
    game.player.x = grate.x - TILE / 2 - 1
    game.player.y = grate.y
    place(game.guards[0], 9, 6)
    if (game.guards[1]) place(game.guards[1], 10, 6)
    tick(game, 5, input)
    assert.equal(effects.filter(e => e === 'grate').length, 1)
    assert.equal(game.guards[0].state === 'listen', heard)
    assert.equal(game.guards.filter(g => g.state === 'listen').length, Number(heard))
  }
})

test('A decoy cannot go through a wall and drones return to patrol after investigating', () => {
  const game = new Mission(0, 0)
  game.grace = Infinity
  place(game.player, 6, 2)
  game.player.angle = 0
  assert.equal(game.lure(), false)
  game.player.angle = Math.PI
  place(game.guards[0], 4, 2)
  assert.equal(game.lure(), true)
  assert.ok(game.clear(game.player, game.decoy, 10))
  assert.equal(game.guards[0].state, 'listen')
  tick(game, 300)
  assert.equal(game.decoy, null)
  assert.equal(game.noise, null)
  assert.equal(game.guards[0].state, 'patrol')
})

test('Battery pickup is saved at full charge, relights a drained lamp and only works once', () => {
  const game = new Mission(0, 1)
  const battery = game.pickups.find(item => item.kind === '+')
  Object.assign(game.player, battery)
  tick(game, 1)
  assert.equal(battery.used, false)
  assert.equal(game.useBattery(), false)
  Object.assign(game.player, game.start)
  game.battery = 0.01
  tick(game, 1)
  game.lampSwitch()
  assert.equal(game.lamp, false)
  Object.assign(game.player, battery)
  tick(game, 1)
  assert.ok(battery.used && game.lamp && game.battery === 100)
  game.battery = 30
  tick(game, 1)
  assert.ok(game.battery < 30)
  assert.equal(game.useBattery(), true)
  assert.equal(game.battery, 100)
})
