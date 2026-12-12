import {workdir,mount,exec,write,pretty} from './runtime.mjs'
import {at} from './cases.mjs'
import {existsSync,copyFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {connect} from './server.mjs'
import {questions,inspect,localFiles,find,checkReceipt} from './protocol.mjs'

const m=localFiles()
const dir=workdir('replay'), config=mount(dir,m), image=at('proof/menu.v5')
const client=await connect(dir,config)
const answers=[]
let server
try{
  server=await inspect(client,m)
  for(const [id,query] of questions){
    const row=await find(client,m,id,query)
    answers.push(row)
    console.log(id,row.decision?.status||'rule',row.objectId.slice(7,19))
  }
}finally{await client.close()}
const staged=join(dir,'proof')
mkdirSync(join(staged,'receipts'),{recursive:true})
for(const answer of answers){
  const bundle=join(staged,'receipts',answer.id+'.json')
  exec(dir,['receipt','export',answer.receiptId,'--config',config,'--out',bundle,'--redact'])
  Object.assign(answer,checkReceipt(dir,bundle,image,m,answer.query,answer.objectId))
}
write(join(staged,'results.json'),pretty({server,answers}))
console.log(answers.length,'live MCP queries and portable receipt checks passed in',dir.split(/[\\/]/).pop())
if(process.argv.includes('--freeze')){
  const target=at('proof/receipts')
  if(existsSync(target))throw Error('Release receipts already exist. Keep them or choose a new release directory.')
  mkdirSync(target,{recursive:true})
  for(const {id} of answers)copyFileSync(join(staged,'receipts',id+'.json'),join(target,id+'.json'))
  copyFileSync(join(staged,'results.json'),at('proof/results.json'))
  console.log('Saved release proof')
}
