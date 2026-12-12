import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import {read,json} from '../scripts/cases.mjs'
import {documentPage} from '../scripts/render.mjs'

test('the offline reviewer can be reproduced without network dependencies',()=>{
  const text=read('review.html')
  assert.equal(documentPage().trimEnd(),text)
  assert(!/<(?:script|link|img|iframe)\b[^>]*\b(?:src|href)=/i.test(text))
  assert(!/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket)\s*\(/i.test(text))
  const scripts=[...text.matchAll(/<script>([\s\S]+?)<\/script>/g)]
  assert.equal(scripts.length,1)
  new Script(scripts[0][1])
})

test('the release note cites the same bundle as the query log',()=>{
  const match=json('proof/results.json').answers.find(row=>row.id==='ticket-swapped')
  const note=read('EVIDENCE.md')
  const blocks=[...note.matchAll(/\x60{3}json\n(.*?)\n\x60{3}/gs)]
  assert.deepEqual(blocks.map(row=>JSON.parse(row[1])),[match.verify,match.cite])
  assert(note.includes(match.objectId))
  assert(note.includes(match.query))
  for(const key of ['sha256','stateRoot'])assert(read('README.md').includes(json('proof/manifest.json')[key]))
})

test('both language packs cover the same situations and placeholders',()=>{
  const en=json('app/en.json'), es=json('app/es.json')
  function fields(tree){
    if(typeof tree==='string'){
      assert.ok(tree.trim().length)
      return (tree.match(/\{\w+\}/g)||[]).sort()
    }
    return Object.fromEntries(Object.entries(tree).map(([k,v])=>[k,fields(v)]))
  }
  assert.deepEqual(fields(es),fields(en))
})
