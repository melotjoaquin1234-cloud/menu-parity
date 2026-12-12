import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {at,json,read,details,scenarios} from './cases.mjs'
import {questions,book,requires} from './spec.mjs'
import {sha,exec} from './runtime.mjs'
import {ticket} from './build.mjs'

export function inputOf(content){
  const blocks=[...content.matchAll(/^BEGIN (es|en|approved)\n([\s\S]*?)\nEND \1$/gm)]
  const ids=blocks.map(r=>r[1])
  assert.deepEqual(ids,ids.length===2?['es','en']:['es','en','approved'])
  return Object.fromEntries(blocks.map(r=>[r[1],r[2]]))
}
export function localFiles(){
  const m=json('proof/manifest.json')
  assert.equal(sha(readFileSync(at('proof/menu.v5'))),m.sha256)
  assert.equal(sha(readFileSync(at('proof/policy.json'))),m.policyHash)
  return m
}

export async function inspect(client,m) {
  const stat=await client.call('knolo_status')
  assert.equal(stat.mounts.length,1)
  assert.deepEqual([stat.mounts[0].status,stat.mounts[0].stateRoot],['ready',m.stateRoot])
  const v=await client.call('knolo_verify',{imageId:'menu'})
  assert.equal(v.results.length,1)
  const {imageId,byteSha256,stateRoot,valid}=v.results[0]
  assert.deepEqual({imageId,byteSha256,stateRoot,valid},{imageId:'menu',byteSha256:m.sha256,stateRoot:m.stateRoot,valid:true})
  return {protocol:client.init.protocolVersion,serverStatus:stat.mounts[0].status,verified:v.results[0].valid}
}

export async function getChecked(client,m,name,objectId){
  const doc=await client.call('knolo_get',{imageId:'menu',objectId,stateRoot:m.stateRoot})
  assert.deepEqual([doc.kind,doc.objectId,doc.stateRoot],['chunk',objectId,m.stateRoot])
  const path='menu/'+name+'.md'
  const head='source: '+path+'\nlocator: '
  assert(doc.content.startsWith(head),'Unexpected source for '+name+' / '+doc.content.slice(0,59))
  const pos=doc.content.indexOf('\n\n')
  assert(pos>0)
  const body=doc.content.slice(pos+2)
  assert.equal(sha(body+'\n'),m.documents[path],path+' document digest')
  if(!name.startsWith('ticket-')){
    assert.equal(body,read('pack/'+name+'.md'))
    return {path}
  }
  const id=name.slice(7)
  const scenario=scenarios.find(item=>item.id===id)
  assert.equal(body,ticket(scenario).trimEnd())
  const decision=details(inputOf(body))
  assert.deepEqual(decision,book[id],name+' expected decision')
  return {path,decision,rules:requires[id]}
}
export async function find(client,m,id,query){
  const result=await client.call('knolo_search',{query,limit:1,imageIds:['menu']})
  assert.equal(result.hits.length,1,query+' must return a top hit')
  assert.equal(result.receipts.length,1)
  const {imageId,objectId,stateRoot,receiptId,match}=result.hits[0]
  assert.deepEqual([imageId,stateRoot,match,receiptId],['menu',m.stateRoot,'all',result.receipts[0].receiptId],query)
  const doc=await getChecked(client,m,id,objectId)
  return {id,query,objectId,receiptId,...doc}
}
export function checkReceipt(dir,filename,image,m,query,id){
  const bundle=json(filename)
  const verify=JSON.parse(exec(dir,['receipt','verify',filename,'--pack',image]))
  const cite=JSON.parse(exec(dir,['receipt','cite',filename,'--pack',image]))
  assert.equal(verify.ok,true)
  assert.equal(verify.integrity,'record-and-replay')
  assert.equal(verify.decision,'allow')
  assert.equal(verify.principal,'box:reader')
  assert.equal(verify.byteSha256,m.sha256)
  assert.equal(verify.stateRoot,m.stateRoot)
  assert.equal(cite.version,'knolo-verified-answer-v1')
  assert.equal(cite.bundleSha256,'sha256-'+sha(readFileSync(filename)))
  assert.deepEqual(cite.pack,{byteSha256:m.sha256,stateRoot:m.stateRoot})
  const r=bundle.receipt
  assert.deepEqual([r.version,r.imageId,r.query,r.match,r.returned.length,r.receiptId],['openclaw-knolo-query-v1','menu',query,'all',1,verify.receiptId])
  assert.equal(r.returned[0].objectId,r.queryResult.hits[0].objectId)
  assert.equal(r.returned[0].start,0)
  assert.equal(r.returned[0].objectId,id)
  return {verify,cite}
}
export {questions}
