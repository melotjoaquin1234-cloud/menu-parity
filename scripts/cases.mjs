import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,dirname} from 'node:path'
import {compare} from '../src/compare.mjs'
import assert from 'node:assert/strict'
export const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
export const at=(...parts)=>resolve(root,...parts)
export const read=file=>readFileSync(at(file),'utf8').replace(/\r\n?/g,'\n').trimEnd()
export const json=file=>JSON.parse(read(file))
export const files=Object.fromEntries(['es','en','approved'].map(key=>[key,read('examples/'+key+'.csv')]))
export const scenarios=json('examples/scenarios.json')
export function materialize({reference,edits},data=files) {
  const sources={es:data.es,en:data.en}
  if(reference)sources.approved=data.approved
  for(const [side,find,replace] of edits){
    assert.equal(sources[side].split(find).length,2,'Each edit needs exactly one target')
    sources[side]=sources[side].replace(find,replace)
  }
  return sources
}
export function details(sources){
  const r=compare(sources.es,sources.en,sources.approved)
  return {
    status:r.status, totals:r.totals, matches:r.matches, keys:r.keys,
    flags:r.issues.map(x=>[x.kind,x.key]),
    changes:r.issues.flatMap(x=>(x.fix||[]).map(side=>[side,x.cells[side][0].line,x.approvedCents])),
    errors:r.errors.map(x=>[x.side,x.line,x.reason])
  }
}
