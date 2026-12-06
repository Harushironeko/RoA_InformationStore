import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildChannel, missingGlyphs } from './build.js'
import { applyEdits, replaceProd } from './modules.js'

const display = { damage: '300', alcp: '100', hp: '0', cp: '0', hpRate: 'x1', guardRate: 'x1', coolTime: '3s', style: '中距離', getEffect: 'ー', giveEffect: 'ー' }
const module = (id, slot) => ({ id, slot, name: `M${id}`, intro: '', cost: 2, coolTime: 3, alcp: 100, hp: 0, cp: 0, capacity: 0, maxFireCount: 1, addFireCount: 0, quick: false, quickWindow: 1, quickCostRate: 5, display })
const drug = (index) => ({ index, name: `薬${index}`, intro: '', sort: 'Beginner', staff: false, debug: false, rp: false, modules: [0, 1, 2].map((s) => module(index * 3 + s, s)), bullets: [] })
const v1 = replaceProd(null, { schemaVersion: 1, channel: 'prod', drugs: [drug(1)] }).doc
// built を「配信中」として次に渡す形にする
const liveOf = ({ files: { 'index.json': index, ...files } }) => ({ index: JSON.parse(index), files })

test('最初の配信: 版 1 が data-1.json に入り、test も出る', () => {
  for (const channel of ['prod', 'test']) {
    const built = buildChannel(v1, channel)
    const index = JSON.parse(built.files['index.json'])
    assert.deepEqual([index.channel, index.latest, index.slots], [channel, 1, [0, 1, 0, 0, 0, 0, 0, 0]])
    assert.equal(JSON.parse(built.files['data-1.json']).channel, channel)
    assert.equal(built.changed, true)
  }
})

test('テスト仕様だけ進むと test の枠だけ増え、前の枠は残る', () => {
  const v2 = applyEdits(v1, { test: { m3: { coolTime: 5 } } }).doc
  const prod = buildChannel(v2, 'prod', liveOf(buildChannel(v1, 'prod')))
  assert.equal(prod.changed, false)
  const live = liveOf(buildChannel(v1, 'test'))
  const test2 = buildChannel(v2, 'test', live)
  assert.equal(test2.changed, true)
  assert.deepEqual(JSON.parse(test2.files['index.json']).slots, [0, 1, 2, 0, 0, 0, 0, 0])
  assert.equal(test2.files['data-1.json'], live.files['data-1.json'])
  assert.equal(JSON.parse(test2.files['data-2.json']).drugs[0].modules[0].coolTime, 5)
})

test('版が8つ進むと同じ枠を書き換える。データが読めないときは配信中のまま', () => {
  let doc = v1
  for (let i = 0; i < 8; i++) doc = applyEdits(doc, { prod: { m3: { alcp: 200 + i } } }).doc
  const live = liveOf(buildChannel(v1, 'prod'))
  const built = buildChannel(doc, 'prod', live)
  assert.deepEqual(JSON.parse(built.files['index.json']).slots, [0, 9, 0, 0, 0, 0, 0, 0])
  assert.equal(JSON.parse(built.files['data-1.json']).dataVersion, 9)
  const kept = buildChannel(null, 'prod', live)
  assert.deepEqual([kept.changed, kept.files['data-1.json'], JSON.parse(kept.files['index.json'])], [false, live.files['data-1.json'], live.index])
  assert.deepEqual(buildChannel(null, 'prod').files, {})
})

test('フォントに無い字', () => {
  assert.equal(missingGlyphs({ drugs: [{ name: '薬A', intro: '行\n改' }] }, '薬行改'), 'A')
  // エフェクトなど薬品以外の文章も見る。版などの見出しは見ない
  assert.equal(missingGlyphs({ updatedAt: '2026-12-06T00:00:00+09:00', drugs: [], effects: [{ name: '不死' }] }, '不'), '死')
})
