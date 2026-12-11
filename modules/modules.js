// VRChat ワールド（Plot_OverDose_OverRide）のモジュールデータ。形式は C:\Plot_OverDose_OverRide\ModuleData\FORMAT.md
// Firestore の modules/data の1ドキュメントに持つ:
//   { schemaVersion, prod: { dataVersion, updatedAt, source }, test: { 同じ }, overrides: { 要素のキー: { 項目: 値 } },
//     drugs, effects, character, starterSets, costBonus, solid（本番仕様。drugs 以外は無くてよい）, extra（ファイルの知らない項目） }
// テスト仕様は「本番仕様と違う値を入力した項目だけ」（overrides）で、配信と CLI の取得のときに本番仕様へ当てる。
// 知らない項目（Unity が後から足したもの）は消さずに残し、ファイルに書くときは知っている項目の後ろに並べる。
// ブラウザ・CLI（Node）・RoA_InformationStore の modules/build.js（このファイルの写し）が使うので、Firebase や import.meta.env に触らない
export const SCHEMA_VERSION = 1
export const CHANNELS = ['prod', 'test']
export const CHANNEL_LABELS = { prod: '本番仕様', test: 'テスト仕様' }

// 編集できる項目。type: text（1行）/ long（文章）/ int / float / bool / ids（モジュールの id を3つ）。
// min・max は画面で入力できる範囲（min の既定は 0）。optional は、無くてもよい項目（無ければシーンの値のまま）。
// en は英語の項目（English の表示。FORMAT.md の「英語」）。ref は値が指す先（effect: エフェクトの id / module: モジュールの id）。hidden は画面に出さない項目（値は Unity とのやり取りでそのまま通る）
const f = (key, label, type, extra = {}) => ({ key, label, type, ...extra })
const SIGNED = { min: -Infinity }
// 英語（English の表示）。どれも無くてよい。空なら、ワールドでは日本語のまま出る
const en = (key, label, type = 'text') => f(key, `${label}（英語）`, type, { optional: true, en: true })
export const DRUG_FIELDS = [f('name', '名前', 'text'), f('intro', '説明', 'long'), en('nameEn', '名前'), en('introEn', '説明', 'long')]
// display（オプション画面に出す文字）は数値を変えても自動では変わらないので、元の数値の隣に並べる（of: 元の数値の項目）
export const MODULE_FIELDS = [
  f('name', '名前', 'text'), f('intro', '説明', 'long'), en('nameEn', '名前'), en('introEn', '説明', 'long'),
  f('cost', '配合コスト', 'int', { max: 12 }),
  f('coolTime', 'クールタイム（秒）', 'float'), f('display.coolTime', '表示: クールタイム', 'text', { of: 'coolTime' }),
  f('alcp', 'AlcP', 'int'), f('display.alcp', '表示: AlcP', 'text', { of: 'alcp' }),
  f('hp', 'HP', 'int'), f('display.hp', '表示: HP', 'text', { of: 'hp' }),
  f('cp', 'CP', 'int'), f('display.cp', '表示: CP', 'text', { of: 'cp' }),
  f('capacity', '装弾数', 'int', { hidden: true }), f('maxFireCount', '最大の弾数', 'int'), f('addFireCount', '1発目に付く弾数', 'int'),
  f('quick', '2段階クールタイム', 'bool'), f('quickWindow', '撃てる残り秒数', 'float'), f('quickCostRate', 'その時の AlcP 倍率', 'int'),
  f('gainEffect', '自分が得るエフェクト', 'int', { min: -1, optional: true, ref: 'effect' }),
  f('display.damage', '表示: 与ダメージ', 'text'), f('display.hpRate', '表示: HP 倍率', 'text'), f('display.guardRate', '表示: 対ガード倍率', 'text'),
  f('display.style', '表示: 距離', 'text'), f('display.getEffect', '表示: 取得エフェクト', 'text'), f('display.giveEffect', '表示: 与エフェクト', 'text'),
  en('display.styleEn', '表示: 距離'), en('display.getEffectEn', '表示: 取得エフェクト'), en('display.giveEffectEn', '表示: 与エフェクト'),
]
export const BULLET_FIELDS = [
  f('effect', '相手に付けるエフェクト', 'int', { ref: 'effect' }),
  f('damage', '威力', 'int'), f('hpRate', 'HP 倍率', 'float'), f('guardRate', '対ガード倍率', 'float'), f('delayDamage', '遅れて出る威力', 'int'),
  f('decay', '距離で威力を変える', 'bool'), f('decayDistance', '変わる距離（m）', 'float'), f('decayDamage', '変わった後の威力', 'int'),
  f('lostDamage', '当たった後の威力', 'int'), f('lostNumber', 'その回数', 'int'),
  f('moveSpeed', '本人を動かす速さ', 'float', { optional: true }), f('moveStart', '動き始める秒数', 'float', { optional: true }),
  f('moveSteer', '向きを決め終わる秒数', 'float', { optional: true }), f('delayTime', '動きが終わる秒数', 'float', { optional: true }),
  // 範囲の外はワールドが丸める（FORMAT.md）。ファイルでの並びは Unity の書き出しに合わせて最後。画面では威力の隣に出す。無ければシーンの値のまま
  f('speed', '速さ（m/秒）', 'float', { optional: true, max: 300 }), f('life', '消えるまで（秒）', 'float', { optional: true, min: 0.05, max: 10 }),
  f('size', '当たり判定の倍率', 'float', { optional: true, min: 0.1, max: 5 }),
]
export const EFFECT_FIELDS = [
  f('name', '名前', 'text'), en('nameEn', '名前'), f('time', '効果時間（秒）', 'float'),
  f('hpTaken', '受ける HP ダメージ倍率', 'float'), f('hpTakenShot', '射撃から受ける HP 倍率', 'float'),
  f('cpTaken', '受ける CP ダメージ倍率', 'float'), f('cpTakenShot', '射撃から受ける CP 倍率', 'float'),
  f('move', '移動速度の倍率', 'float'), f('jump', 'ジャンプ力の倍率', 'float'), f('anchor', 'アンカーにも掛ける', 'bool'),
  f('fly', '飛ぶ', 'bool'), f('flySpeed', '飛ぶ速さ', 'float'),
  f('noDamage', 'ダメージを受けない', 'bool'), f('absorb', '攻撃を吸収する', 'bool'), f('noNewEffect', '新しいエフェクトを受けない', 'bool'),
  f('alcpFree', '撃つ時に消費しない', 'bool'), f('guardFree', 'ガードで AlcP を使わない', 'bool'),
  f('alcpOnStart', '付いた時に増える AlcP', 'int', SIGNED), f('alcpZero', '付いた時に AlcP を 0 に', 'bool'),
  f('alcpWait', 'AlcP 回復開始の倍率', 'float'), f('alcpRegen', 'AlcP 回復量の倍率', 'float'),
  f('cpWait', 'CP 回復開始の倍率', 'float'), f('cpInterval', 'CP 回復間隔の倍率', 'float'), f('cpAmount', 'CP 回復量の倍率', 'float'),
  f('hpTick', '継続で減る HP', 'int'), f('hpTickEvery', 'HP が減る間隔（秒）', 'float'),
  f('cpOnNone', '外れた時に減る CP', 'int'), f('reviveCP', '復活する CP', 'int'),
  f('instant', 'すぐ外れる（0〜2）', 'int', { max: 2 }), f('noTimer', '時間が進まない', 'bool'),
  f('note', '説明の書き足し', 'long'), en('noteEn', '説明の書き足し', 'long'),
]
export const CHARACTER_FIELDS = [
  f('maxHP', 'HP の上限', 'int'), f('maxCP', 'CP の上限', 'int'), f('maxAlcP', 'AlcP の上限', 'int'),
  f('cpRegenWait', 'CP 回復開始（秒）', 'float'), f('cpRegenInterval', 'CP 回復間隔（秒）', 'float'), f('cpRegenSteps', 'CP 全快までの回数', 'int'),
  f('alcpRegenWait', 'AlcP 回復開始（秒）', 'float'), f('alcpRegenSeconds', 'AlcP 全快まで（秒）', 'float'),
  f('breakTime', 'ブレイクの長さ（秒）', 'float'),
  f('lifeDamage', '生命保護: ダメージ', 'int'), f('lifeWindow', '生命保護: 時間（秒）', 'float'), f('damageCap', '時間内のダメージ上限', 'int'),
  f('runSpeed', '走る速さ', 'float'), f('walkSpeed', '歩く速さ', 'float'), f('strafeSpeed', '横の速さ', 'float'), f('jump', 'ジャンプ力', 'float'),
  f('guard.justTime', 'ガード: ジャスト受付（秒）', 'float'), f('guard.alcp', 'ガード: 最初の AlcP', 'int'), f('guard.coolTime', 'ガード: クールタイム（秒）', 'float'),
  f('guard.holdStart', 'ガード: 押し続けまで（秒）', 'float'), f('guard.holdEvery', 'ガード: 減る間隔（秒）', 'float'), f('guard.holdAlcp', 'ガード: 減る AlcP', 'int'),
  f('guard.accelStart', 'ガード: 加速開始（秒）', 'float'), f('guard.accel', 'ガード: 加速', 'float'),
  f('anchor.lockMax', 'アンカー: ロックオン距離（m）', 'float'), f('anchor.near', 'アンカー: 近い（m）', 'float'), f('anchor.far', 'アンカー: 遠い（m）', 'float'),
  f('anchor.time', 'アンカー: 時間（秒）', 'float'), f('anchor.resolveTime', 'アンカー: 解除まで（秒）', 'float'),
  f('anchor.nearRate', 'アンカー: 近い時の倍率', 'float'), f('anchor.farRate', 'アンカー: 遠い時の倍率', 'float'),
]
export const COST_BONUS_FIELDS = [f('cap', 'コストの上限', 'int'), f('hp', '1 余るごとの HP', 'int'), f('alcp', '1 余るごとの AlcP', 'int')]
export const SOLID_FIELDS = [f('name', '名前', 'text'), en('nameEn', '名前'), f('attack', '与ダメージの増減（%）', 'int', SIGNED), f('damage', '受ける HP ダメージの増減', 'float', SIGNED)]
export const STARTER_FIELDS = [
  f('name', '名前', 'text'), f('sub', 'ひとこと', 'text'), f('desc', '説明', 'long'),
  en('nameEn', '名前'), en('subEn', 'ひとこと'), en('descEn', '説明', 'long'),
  f('modules', 'モジュール', 'ids', { ref: 'module' }),
]
export const FIELDS = {
  drug: DRUG_FIELDS, module: MODULE_FIELDS, bullet: BULLET_FIELDS, effect: EFFECT_FIELDS,
  character: CHARACTER_FIELDS, costBonus: COST_BONUS_FIELDS, solid: SOLID_FIELDS, starter: STARTER_FIELDS,
}
export const KIND_LABELS = {
  drug: '薬品', module: 'モジュール', bullet: '弾丸', effect: 'エフェクト', character: 'キャラクター', costBonus: 'コストの余りでの上乗せ', solid: '抑制', starter: 'いきなり強いセット',
}
const DISPLAY_KEYS = ['damage', 'alcp', 'hp', 'cp', 'hpRate', 'guardRate', 'coolTime', 'style', 'getEffect', 'giveEffect', 'styleEn', 'getEffectEn', 'giveEffectEn']

// ファイルの中身の区分（この順にファイルへ書く）。list は配列、one は入れ物1つ。drugs 以外は無くてよい
const SECTIONS = [['drugs', 'list'], ['effects', 'list'], ['character', 'one'], ['starterSets', 'list'], ['costBonus', 'one'], ['solid', 'list']]
const SECTION_KEYS = SECTIONS.map(([s]) => s)
const META_KEYS = ['schemaVersion', 'channel', 'dataVersion', 'updatedAt', 'source']
// 配列の区分の、要素の種類と番号の項目
const LISTS = { effects: ['effect', 'id'], starterSets: ['starter', 'index'], solid: ['solid', 'level'] }

// 上書き・編集で要素を指すキー。弾丸の key は薬品の中でだけ重ならないので、薬品の番号を付ける
export const drugKey = (d) => `d${d.index}`
export const moduleKey = (m) => `m${m.id}`
export const bulletKey = (d, b) => `b${d.index}:${b.key}`
export const effectKey = (e) => `e${e.id}`
export const starterKey = (s) => `t${s.index}`
export const solidKey = (s) => `s${s.level}`
const LIST_KEYS = { effects: effectKey, starterSets: starterKey, solid: solidKey }

// 項目の読み書き（'display.coolTime'・'guard.alcp' は入れ物の中）。undefined を入れると消す
export const getField = (obj, key) => key.split('.').reduce((o, k) => o?.[k], obj)
export function setField(obj, key, value) {
  const [head, ...rest] = key.split('.')
  if (rest.length) return { ...obj, [head]: setField(obj?.[head] ?? {}, rest.join('.'), value) }
  const out = { ...obj }
  if (value === undefined) delete out[head]
  else out[head] = value
  return out
}

const isText = (def) => def.type === 'text' || def.type === 'long'
const lines = (v) => String(v).replace(/\r\n?/g, '\n')
const round4 = (n) => Math.round(n * 1e4) / 1e4
// 改行の書き方だけの違いは、違いに数えない
export const sameValue = (a, b) => {
  if (typeof a === 'string' && typeof b === 'string') return lines(a) === lines(b)
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => x === b[i])
  return a === b
}

// 値の確認。問題があれば文、無ければ ''。
// 範囲（min 以上・max 以下）は画面の入力でだけ確かめる（range）。Unity のデータには回復の弾（威力が負）や、撃つと増えるコスト（負）があるので、
// 取り込みでは型だけを見て、画面でも本番仕様が範囲の外の項目はそのまま直せるようにする（negative）
export function checkValue(def, v, { range = false, negative = false } = {}) {
  if (isText(def)) return typeof v === 'string' ? '' : '文字を入れてください'
  if (def.type === 'bool') return typeof v === 'boolean' ? '' : 'true か false にしてください'
  if (def.type === 'ids') {
    if (!Array.isArray(v) || v.length !== 3 || !v.every(Number.isInteger)) return 'モジュールの id を3つ、整数で入れてください'
    return range && v.some((x) => x < 0) ? '0 以上にしてください' : ''
  }
  if (typeof v !== 'number' || !Number.isFinite(v)) return '数値を入れてください'
  if (def.type === 'int' && !Number.isInteger(v)) return '整数を入れてください'
  const min = def.min ?? 0
  if (range && v < min && !negative) return `${min} 以上にしてください`
  if (range && def.max !== undefined && v > def.max) return `${def.max} 以下にしてください`
  return ''
}
const tidy = (def, v) => (isText(def) ? lines(v) : def.type === 'float' ? round4(v) : def.type === 'ids' ? [...v] : v)

// 入力欄の値（数値の欄は文字列で来る）を項目の型に直す。{ value } か { error }。prod は今の本番仕様の値
export function parseInput(def, raw, prod) {
  let value = raw
  if (def.type === 'ids') value = typeof raw === 'string' ? raw.split(/[\s,、，]+/).filter(Boolean).map(Number) : raw
  else if (!isText(def) && def.type !== 'bool') value = String(raw).trim() === '' ? NaN : Number(raw)
  const error = checkValue(def, value, { range: true, negative: typeof prod === 'number' && prod < (def.min ?? 0) })
  return error ? { error } : { value: tidy(def, value) }
}

// 薬品 → [{ key, kind, entity, drug }]（薬品・モジュール3つ・弾丸の順）
export const entitiesOf = (drug) => [
  { key: drugKey(drug), kind: 'drug', entity: drug, drug },
  ...(drug.modules ?? []).map((m) => ({ key: moduleKey(m), kind: 'module', entity: m, drug })),
  ...(drug.bullets ?? []).map((b) => ({ key: bulletKey(drug, b), kind: 'bullet', entity: b, drug })),
]
// 区分の要素 [{ key, kind, entity }]
export function sectionEntities(content, section) {
  const value = content?.[section]
  if (section === 'drugs') return (value ?? []).flatMap(entitiesOf)
  if (LISTS[section]) return (value ?? []).map((e) => ({ key: LIST_KEYS[section](e), kind: LISTS[section][0], entity: e }))
  return value ? [{ key: section, kind: section, entity: value }] : []
}
// 中身の要素すべて
export const allEntities = (content) => SECTION_KEYS.flatMap((s) => sectionEntities(content, s))

// Firestore のドキュメント → 中身（区分と extra だけ。無い区分は入れない）
export const contentOf = (doc) => Object.fromEntries([...SECTION_KEYS, 'extra'].filter((k) => doc?.[k] !== undefined).map((k) => [k, doc[k]]))

// 要素ごとに fn(要素の情報) の結果で置き換える
function mapContent(content, fn) {
  const out = { ...content }
  if (content.drugs) {
    out.drugs = content.drugs.map((drug) => ({
      ...fn({ key: drugKey(drug), kind: 'drug', entity: drug, drug }),
      modules: (drug.modules ?? []).map((m) => fn({ key: moduleKey(m), kind: 'module', entity: m, drug })),
      bullets: (drug.bullets ?? []).map((b) => fn({ key: bulletKey(drug, b), kind: 'bullet', entity: b, drug })),
    }))
  }
  for (const [section, [kind]] of Object.entries(LISTS)) {
    if (content[section]) out[section] = content[section].map((e) => fn({ key: LIST_KEYS[section](e), kind, entity: e }))
  }
  for (const section of ['character', 'costBonus']) {
    if (content[section]) out[section] = fn({ key: section, kind: section, entity: content[section] })
  }
  return out
}

// 上書きのうち、今の本番仕様と違う値になっているものだけ [項目, 値]
export const overrideEntries = (kind, entity, over) => FIELDS[kind]
  .map((def) => [def, getField(over, def.key)])
  .filter(([def, v]) => v !== undefined && !checkValue(def, v) && !sameValue(v, getField(entity, def.key)))
export const diffCount = (kind, entity, over) => (over ? overrideEntries(kind, entity, over).length : 0)
export const entitiesDiffCount = (entities, overrides) => entities.reduce((n, e) => n + diffCount(e.kind, e.entity, overrides?.[e.key]), 0)
export const drugDiffCount = (drug, overrides) => entitiesDiffCount(entitiesOf(drug), overrides)

// 本番仕様に上書きを当てた、全部の値が入ったテスト仕様の中身
export const applyOverrides = (content, overrides = {}) => mapContent(content, ({ key, kind, entity }) =>
  overrideEntries(kind, entity, overrides?.[key]).reduce((e, [def, v]) => setField(e, def.key, v), entity))

// 残す上書きだけにする: 今ある要素の、編集できる項目で、本番仕様と違う値
export function pruneOverrides(content, overrides = {}) {
  const out = {}
  for (const { key, kind, entity } of allEntities(content)) {
    const kept = overrideEntries(kind, entity, overrides?.[key])
    if (kept.length) out[key] = kept.reduce((o, [def, v]) => setField(o, def.key, tidy(def, v)), {})
  }
  return out
}

// 日本時間の ISO 8601（秒まで）
export const jstIso = (now = new Date()) => new Date(now.getTime() + 9 * 3600e3).toISOString().replace(/\.\d+Z$/, '+09:00')

const stable = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x))
const versionOf = (doc, channel) => doc?.[channel]?.dataVersion ?? 0

// 中身を置き換えて、変わった仕様の版を 1 増やす。本番仕様が変わればテスト仕様の中身も変わるので、両方増やす。
// 何も変わらなければ doc をそのまま返す（番号も増やさない）
export function commit(doc, content, overrides, source, now = new Date()) {
  const kept = pruneOverrides(content, overrides)
  const prodChanged = stable(content) !== stable(doc ? contentOf(doc) : null)
  const testChanged = prodChanged || stable(kept) !== stable(doc?.overrides ?? {})
  if (!testChanged) return { doc, prodChanged, testChanged }
  const stamp = (channel) => ({ dataVersion: versionOf(doc, channel) + 1, updatedAt: jstIso(now), source })
  return {
    doc: { schemaVersion: SCHEMA_VERSION, prod: prodChanged ? stamp('prod') : doc.prod, test: stamp('test'), ...content, overrides: kept },
    prodChanged, testChanged,
  }
}

// 編集画面の入力をサーバーの最新に当てる。
// edits: { prod: { 要素のキー: { 項目: 値 } }, test: { 要素のキー: { 項目: 値 か null（テスト仕様を消す）} } }
// 無くなった要素・正しくない値は飛ばす
export function applyEdits(doc, edits, now = new Date()) {
  const usable = (kind, map) => FIELDS[kind].filter((def) => map?.[def.key] !== undefined)
  const content = mapContent(contentOf(doc), ({ key, kind, entity }) =>
    usable(kind, edits.prod?.[key]).reduce((e, def) => (checkValue(def, edits.prod[key][def.key]) ? e : setField(e, def.key, edits.prod[key][def.key])), entity))
  const overrides = {}
  for (const { key, kind } of allEntities(content)) {
    let over = doc.overrides?.[key] ?? {}
    for (const def of usable(kind, edits.test?.[key])) {
      const v = edits.test[key][def.key]
      if (v === null || !checkValue(def, v)) over = setField(over, def.key, v === null ? undefined : v)
    }
    overrides[key] = over
  }
  return commit(doc, content, overrides, 'alche', now)
}

// ---- ファイルの形（FORMAT.md）。Firestore は項目の順を保たないので、ここで並べ直す ----
// 要素の頭に置く、編集できない項目
const LEAD = { drug: ['index'], module: ['id', 'slot'], bullet: ['key', 'label', 'use'], effect: ['id'], starter: ['index'], solid: ['level'], character: [], costBonus: [] }
const TAIL = { drug: ['sort', 'staff', 'debug', 'rp', 'modules', 'bullets'] }
// keys の順に並べ、知らない項目は名前の順で後ろに付ける
function ordered(obj, keys) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj
  const out = {}
  for (const k of [...keys, ...Object.keys(obj).sort()]) if (!(k in out) && obj[k] !== undefined) out[k] = obj[k]
  return out
}
// 種類の項目の順。入れ子でない項目を先に、入れ子の入れ物（display・guard・anchor）を後に
function orderEntity(kind, e) {
  const flat = FIELDS[kind].filter((def) => !def.key.includes('.')).map((def) => def.key)
  const nests = [...new Set(FIELDS[kind].filter((def) => def.key.includes('.')).map((def) => def.key.split('.')[0]))]
  const out = ordered(e, [...LEAD[kind], ...flat, ...(TAIL[kind] ?? []), ...nests])
  for (const n of nests) {
    const inner = n === 'display' ? DISPLAY_KEYS : FIELDS[kind].filter((def) => def.key.startsWith(`${n}.`)).map((def) => def.key.slice(n.length + 1))
    if (out[n] !== undefined) out[n] = ordered(out[n], inner)
  }
  return out
}
const byNumber = (field) => (a, b) => a[field] - b[field]
const orderDrug = (d) => ({
  ...orderEntity('drug', d),
  modules: [...(d.modules ?? [])].sort(byNumber('slot')).map((m) => orderEntity('module', m)),
  bullets: (d.bullets ?? []).map((b) => orderEntity('bullet', b)),
})

// 配信と CLI の取得で出すファイル。test は上書きを当てた全部の値
export function channelFile(doc, channel = 'prod') {
  if (!CHANNELS.includes(channel)) throw new Error('channel は prod か test です')
  const content = channel === 'test' ? applyOverrides(contentOf(doc), doc.overrides) : contentOf(doc)
  const meta = doc[channel] ?? {}
  const out = {
    schemaVersion: SCHEMA_VERSION, channel, dataVersion: meta.dataVersion ?? 0, updatedAt: meta.updatedAt ?? '', source: meta.source ?? '',
    drugs: [...(content.drugs ?? [])].sort(byNumber('index')).map(orderDrug),
  }
  for (const [section, [kind, id]] of Object.entries(LISTS)) {
    if (content[section]) out[section] = [...content[section]].sort(byNumber(id)).map((e) => orderEntity(kind, e))
  }
  for (const section of ['character', 'costBonus']) if (content[section]) out[section] = orderEntity(section, content[section])
  // 区分の順（FORMAT.md と Unity の書き出しに合わせる）に並べ直し、知らない項目を後ろに付ける
  const sorted = ordered(out, [...META_KEYS, ...SECTION_KEYS])
  for (const k of Object.keys(content.extra ?? {}).sort()) if (!(k in sorted)) sorted[k] = content.extra[k]
  return sorted
}

// Firestore は配列の中に配列を入れられない
const nestedArray = (v, inArray = false) => (Array.isArray(v) ? inArray || v.some((x) => nestedArray(x, true)) : v && typeof v === 'object' ? Object.values(v).some((x) => nestedArray(x)) : false)

// Unity から来たファイル（本番仕様）を確かめて、中身にする。知らない項目は残す（要素の中の項目はその要素に、全体の項目は extra に）
export function contentFromFile(raw) {
  if (raw?.schemaVersion !== SCHEMA_VERSION) throw new Error(`schemaVersion が ${raw?.schemaVersion} です（${SCHEMA_VERSION} だけ扱えます）`)
  if (raw.channel && raw.channel !== 'prod') throw new Error('書き込めるのは本番仕様（channel: prod）のファイルだけです')
  if (!Array.isArray(raw.drugs) || !raw.drugs.length) throw new Error('drugs がありません')
  const problems = []
  const need = (ok, where, message) => { if (!ok) problems.push(`${where}: ${message}`) }
  const int = (v, min = 0) => Number.isInteger(v) && v >= min
  const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
  // 知っている項目を確かめて整える。無い optional の項目は無いまま
  const values = (kind, e, where) => FIELDS[kind].reduce((out, def) => {
    const v = getField(e, def.key)
    if (v === undefined && def.optional) return out
    const error = checkValue(def, v)
    need(!error, `${where} の ${def.key}`, `${error}（${JSON.stringify(v)}）`)
    return error ? out : setField(out, def.key, tidy(def, v))
  }, isObject(e) ? e : {})
  const seen = new Set()
  const drugs = raw.drugs.map((d, i) => {
    const where = `薬品 ${d?.index ?? `(${i + 1}番目)`}`
    need(int(d?.index) && !seen.has(d.index), where, 'index が無いか、重なっています')
    seen.add(d?.index)
    need(typeof d?.sort === 'string', where, 'sort がありません')
    need(Array.isArray(d?.modules) && d.modules.length === 3, where, 'modules は3つ必要です')
    const keys = new Set()
    return {
      ...values('drug', d, where), index: d?.index, sort: d?.sort ?? '', staff: !!d?.staff, debug: !!d?.debug, rp: !!d?.rp,
      modules: (Array.isArray(d?.modules) ? d.modules : []).map((m, slot) => {
        need(m?.slot === slot && m?.id === d.index * 3 + slot, `${where} のモジュール ${slot}`, 'slot は 0〜2 の順、id は index × 3 + slot です')
        return { ...values('module', m, `モジュール ${m?.id}`), id: m?.id, slot: m?.slot }
      }),
      bullets: (Array.isArray(d?.bullets) ? d.bullets : []).map((b) => {
        const at = `${where} の弾丸 ${b?.key}`
        need(typeof b?.key === 'string' && !keys.has(b.key), at, 'key が無いか、重なっています')
        keys.add(b?.key)
        need(Array.isArray(b?.use) && b.use.every((u) => typeof u === 'string'), at, 'use は文字列の配列です')
        return { ...values('bullet', b, at), key: b?.key, label: String(b?.label ?? ''), use: Array.isArray(b?.use) ? b.use : [] }
      }),
    }
  }).sort(byNumber('index'))
  const content = { drugs }
  for (const [section, [kind, id]] of Object.entries(LISTS)) {
    if (raw[section] === undefined) continue
    if (!Array.isArray(raw[section])) { need(false, section, '配列ではありません'); continue }
    const ids = new Set()
    content[section] = raw[section].map((e, i) => {
      const where = `${KIND_LABELS[kind]} ${e?.[id] ?? `(${i + 1}番目)`}`
      need(int(e?.[id], kind === 'starter' ? 0 : 1) && !ids.has(e[id]), where, `${id} が無いか、重なっています`)
      ids.add(e?.[id])
      return values(kind, e, where)
    }).sort(byNumber(id))
  }
  for (const section of ['character', 'costBonus']) {
    if (raw[section] === undefined) continue
    if (!isObject(raw[section])) need(false, section, '入れ物ではありません')
    else content[section] = values(section, raw[section], KIND_LABELS[section])
  }
  const extra = Object.fromEntries(Object.entries(raw).filter(([k, v]) => !META_KEYS.includes(k) && !SECTION_KEYS.includes(k) && v !== undefined))
  if (Object.keys(extra).length) content.extra = extra
  need(!nestedArray(content), 'ファイル', '配列の中に配列があります（Firestore に入れられません）')
  if (problems.length) throw new Error(`ファイルの中身に問題があります:\n${problems.slice(0, 20).join('\n')}${problems.length > 20 ? `\n…ほか ${problems.length - 20} 件` : ''}`)
  return content
}

// Unity からの書き込み: 本番仕様を構造ごと置き換える。テスト仕様の上書きは、残っている要素の分だけ残す
export const replaceProd = (doc, raw, now = new Date()) => commit(doc, contentFromFile(raw), doc?.overrides ?? {}, 'unity', now)

// 表示の文字（display）と元の数値の食い違い。文字の中の最初の数が、数値と違えば知らせる
export function displayMismatch(module, def) {
  if (!def.of) return ''
  const number = getField(module, def.of)
  const shown = String(getField(module, def.key) ?? '').match(/-?\d+(\.\d+)?/)
  return shown && Number(shown[0]) === number ? '' : `数値は ${number}`
}

// 値が指す先の名前（ref の付いた項目）。エフェクトの -1・0 は「なし」、見つからない番号は '?'
export function refName(def, value, content) {
  if (def.ref === 'effect') {
    if (!Number.isInteger(value)) return ''
    if (value <= 0) return 'なし'
    return content?.effects?.find((e) => e.id === value)?.name ?? (content?.effects ? '（無い番号）' : '')
  }
  if (def.ref === 'module') {
    if (!Array.isArray(value)) return ''
    const modules = new Map((content?.drugs ?? []).flatMap((d) => d.modules ?? []).map((m) => [m.id, m.name]))
    return value.map((id) => modules.get(id) ?? '（無い番号）').join(' ／ ')
  }
  return ''
}
