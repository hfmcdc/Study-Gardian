import test from 'node:test'
import assert from 'node:assert/strict'
import { createDetector } from './src/detect.ts'
const off = { device: false, eyes: false, missing: false, head: false }
const run = (d, f, from, to) => { const r = []; for (let t = from; t <= to; t += 500) { const x = d.step({ ...off, ...f }, t); if (x.remind) r.push([t, x.remind.kind, x.remind.strict]) } return r }
test('device at 10 s, repeats every 30 s', () => assert.deepEqual(run(createDetector(), { device: true }, 1000, 41000), [[11000, 'device', false], [41000, 'device', true]]))
test('face missing needs 30 s', () => assert.deepEqual(run(createDetector(), { missing: true }, 1000, 31000), [[31000, 'missing', false]]))
test('device outranks eyes', () => assert.equal(run(createDetector(), { device: true, eyes: true }, 1000, 11000)[0][1], 'device'))
test('a break in the condition restarts the count', () => { const d = createDetector(); run(d, { eyes: true }, 1000, 9000); run(d, {}, 9500, 11000); assert.equal(run(d, { eyes: true }, 11500, 20000).length, 0) })
