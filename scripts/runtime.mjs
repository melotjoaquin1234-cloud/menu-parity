import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync,mkdtempSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {spawnSync} from 'node:child_process'
import {at} from './cases.mjs'
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const pretty=d=>JSON.stringify(d,null,2)+'\n'
export function workdir(prefix){
  mkdirSync(at('.runs'),{recursive:true})
  return mkdtempSync(at('.runs',prefix+'-'))
}
export function write(path,data) {
  mkdirSync(dirname(path),{recursive:true})
  writeFileSync(path,data)
}
export function env(home){
  const keep=['SystemRoot','SYSTEMROOT','WINDIR','PATH','Path','PATHEXT','ComSpec','TMP','TEMP','TMPDIR','LANG','LC_ALL']
  const values=Object.fromEntries(keep.filter(name=>process.env[name]).map(name=>[name,process.env[name]]))
  return {...values,NO_COLOR:'1',HOME:home,USERPROFILE:home,GROK_HOME:join(home,'blank'),KNOLO_HOME:join(home,'knolo')}
}
export const mcpBin=at('node_modules/@knolo/mcp/bin/knolo-mcp.mjs')
const cliBin=at('node_modules/@knolo/cli/bin/knolo.mjs')
export function exec(dir,argv,{fails=false}={}){
  const p=spawnSync(process.execPath,[cliBin,...argv],{cwd:dir,env:env(dir),encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024,windowsHide:true})
  if(p.error)throw p.error
  if(p.status===null || (!fails&&p.status!==0) || (fails&&p.status===0)){
    throw Error('Unexpected outcome for '+argv.slice(0,2).join(' ')+' ('+p.status+')\n'+p.stderr.slice(0,550)+'\n'+p.stdout.slice(0,320))
  }
  return (fails?p.stderr+'\n'+p.stdout:p.stdout).replace(/\r\n/g,'\n').trim()
}
export function mount(dir,manifest){
  const policy=at('proof/policy.json'), image=at('proof/menu.v5'), config=join(dir,'receiver.json')
  exec(dir,['mount','add','sha256:'+manifest.sha256,'--path',image,'--policy',policy,'--config',config,'--id','menu','--agent','proofreader','--audit-dir',join(dir,'audit')])
  return config
}
