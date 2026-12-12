import {buildBox} from '@knolo/box'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {read,at,scenarios,materialize} from './cases.mjs'
import {workdir,exec,write,pretty,sha} from './runtime.mjs'

const rules=['authority','boundaries','format','identity','money']
const titles={
  aligned:'Two matching proofs with no tariff',
  clean:'Reordered page with a tariff',
  swapped:'Swapped soup portions',
  unresolved:'One disagreement without a tariff',
  mirror:'Matching prices with missing authority',
  stale:'Matching old price after a tariff update',
  collision:'Duplicate serving and missing portion',
  ambiguous:'Ambiguous price precision',
  'leading-zero':'Two distinct codes with a leading zero',
  mislabelled:'Wrong label with a matching key'
}
export function ticket(item){
  const sources=materialize(item)
  const rows=Object.entries(sources).map(([id,text])=>'BEGIN '+id+'\n'+text+'\nEND '+id)
  return '# Ticket '+item.id+' · '+titles[item.id]+'\n\nWinter counter proof. Use each delimited block as a separate source. The header counts as line 1 in its block.\n\n'+rows.join('\n\n')+'\n'
}
export async function build(){
  const dir=workdir('build')
  const corpus=join(dir,'menu'),output=join(dir,'image')
  const docs=new Map()
  for(const name of rules)docs.set(name+'.md',read('pack/'+name+'.md')+'\n')
  for(const item of scenarios)docs.set('ticket-'+item.id+'.md',ticket(item))
  assert.equal(docs.size,15)
  for(const [name,data] of docs)write(join(corpus,name),data)
  const pins=await buildBox({
    output,grokHome:dir,agents:['proofreader'],autoRebuild:false,
    scopes:{files:{roots:[corpus]},skills:{roots:[]},memory:{roots:[]},transcripts:{roots:[]}}
  })
  assert.deepEqual(pins.skipped,[])
  assert.deepEqual(Object.keys(pins.scopes),['files'])
  const image=readFileSync(join(output,'files.v5'))
  const policy=readFileSync(join(output,'policy.json'))
  const {sha256,stateRoot}=pins.scopes.files
  assert.equal(sha(image),sha256)
  assert.ok(!image.includes(dir))
  exec(dir,['verify',join(output,'files.v5')])
  const documents=Object.fromEntries([...docs.entries()].sort(([a],[b])=>a<b?-1:1).map(([name,data])=>['menu/'+name,sha(data)]))
  const manifest={name:'menu-parity',version:'1.0.0',license:'Apache-2.0',sha256,stateRoot,policyHash:sha(policy),documents}
  return {image,policy,manifest,docs}
}
if(process.argv[1]===at('scripts/build.mjs')){
  const {manifest,image,policy}=await build()
  write(at('proof/menu.v5'),image)
  write(at('proof/policy.json'),policy)
  write(at('proof/manifest.json'),pretty(manifest))
  console.log(manifest.sha256,manifest.stateRoot,image.length,'bytes')
}
