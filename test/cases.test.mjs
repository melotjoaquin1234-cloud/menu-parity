import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scenarios,materialize,details} from '../scripts/cases.mjs'
import {book,questions,requires} from '../scripts/spec.mjs'

test('every expected ticket has exactly one scenario and a retrieval exercise',()=>{
  assert.deepEqual(scenarios.map(x=>x.id),Object.keys(book))
  assert.deepEqual(questions.filter(([k])=>k.startsWith('ticket-')).map(([name])=>name.slice(7)),Object.keys(book))
  for(const id of Object.keys(book))for(const rule of requires[id])assert(questions.some(([k])=>k===rule))
})
for(const scenario of scenarios)test('winter counter / '+scenario.id,()=>{
  assert.deepEqual(details(materialize(scenario)),book[scenario.id])
})
test('identical bilingual files yield different conclusions when the tariff arrives',()=>{
  const [one,two]=['mirror','stale'].map(id=>materialize(scenarios.find(s=>s.id===id)))
  assert.deepEqual({...two,approved:undefined},{...one,approved:undefined})
  assert.equal(details(one).status,'ALIGNED')
  assert.equal(details(two).status,'HOLD')
})
test('collision retains total, count and the entire list of individual amounts',()=>{
  const clean=materialize(scenarios.find(s=>s.id==='clean'))
  const broken=materialize(scenarios.find(s=>s.id==='collision'))
  const amounts=text=>text.trim().split('\n').slice(1).map(l=>l.split(',').pop()).sort()
  assert.deepEqual(amounts(clean.en),amounts(broken.en))
  assert.deepEqual(details(clean).totals,details(broken).totals)
  assert.equal(details(broken).status,'HOLD')
})
