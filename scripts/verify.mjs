import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {at,json} from './cases.mjs'
import {mount,workdir} from './runtime.mjs'
import {build} from './build.mjs'
import {connect} from './server.mjs'
import {questions,inspect,localFiles,getChecked,checkReceipt} from './protocol.mjs'

const m=localFiles()
const recreated=await build()
assert.deepEqual(recreated.manifest,m,'source manifest must reproduce the published pin')
assert.ok(recreated.image.equals(readFileSync(at('proof/menu.v5'))),'pack differs from a fresh build')
assert.ok(recreated.policy.equals(readFileSync(at('proof/policy.json'))),'policy changed')
const dir=workdir('verify')
const config=mount(dir,m)
const results=json('proof/results.json'),answers=results.answers
const ids=questions.map(([id])=>id)
assert.deepEqual(answers.map(r=>r.id),ids)
assert.deepEqual(readdirSync(at('proof/receipts')).sort(),ids.map(s=>s+'.json').sort())
assert.equal(new Set(answers.map(r=>r.objectId)).size,questions.length)
assert.equal(new Set(answers.map(r=>r.receiptId)).size,questions.length)
const client=await connect(dir,config)
let count=0
try{
  const server=await inspect(client,m)
  assert.deepEqual(server,results.server)
  for(const [id,query] of questions){
    const row=answers.find(r=>r.id===id)
    const file=at('proof/receipts',id+'.json')
    const {verify,cite}=checkReceipt(dir,file,at('proof/menu.v5'),m,query,row.objectId)
    assert.equal(verify.redactedCaller,true)
    const content=await getChecked(client,m,id,row.objectId)
    assert.deepEqual(row,{id,query,objectId:row.objectId,receiptId:verify.receiptId,...content,verify,cite})
    for(const rule of content.rules||[]){
      const position=ids.indexOf(rule)
      assert.ok(position>=0&&position<count,'read the rule before the decision')
    }
    console.log(id,content.decision?.status||'rule',verify.integrity,cite.bundleSha256.slice(0,19))
    count++
  }
  // An intact receipt for the clean proof is still the wrong evidence for a price swap.
  const clean=answers.find(x=>x.id==='ticket-clean')
  await assert.rejects(getChecked(client,m,'ticket-swapped',clean.objectId),/Unexpected source/)
  // A broad search can return a rule and a ticket. Never parse policy prose as prices.
  const broad=await client.call('knolo_search',{query:'matching proofs with no tariff',limit:4})
  const contentIds=broad.hits.map(h=>h.objectId)
  for(const id of ['authority','ticket-aligned'])assert.ok(contentIds.includes(answers.find(r=>r.id===id).objectId))
  console.log('Verified',count,'bundles and citations, rebuilt identical bytes and replayed all 10 proof decisions.')
  console.log('Checked that a valid receipt for a different ticket is insufficient.')
}finally{await client.close()}
