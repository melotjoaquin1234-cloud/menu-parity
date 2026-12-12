import {scenarios,materialize,details} from './cases.mjs'
import {readFileSync} from 'node:fs'
import {compare} from '../src/compare.mjs'
const args=process.argv.slice(2)
if(!args.length){
  for(const item of scenarios)console.log(item.id,JSON.stringify(details(materialize(item))))
}else if(args.length===2||args.length===3){
  const sources=args.map(file=>readFileSync(file,'utf8'))
  const r=compare(...sources)
  console.log(JSON.stringify(r,null,2))
  if(r.status==='HOLD'||r.status==='INVALID')process.exitCode=2
}else{
  console.error('Usage: node scripts/check.mjs es.csv en.csv [approved.csv]')
  process.exitCode=1
}
