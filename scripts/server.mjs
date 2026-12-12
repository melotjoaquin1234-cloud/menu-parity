import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {env,mcpBin} from './runtime.mjs'
import {once} from 'node:events'

export async function connect(dir,config){
  const child=spawn(process.execPath,[mcpBin,'--config',config],{
    env:env(dir),cwd:dir,stdio:['pipe','pipe','pipe'],windowsHide:true
  })
  let lastError='', next=0
  const lines=createInterface({input:child.stdout,crlfDelay:Infinity})
  const waiting=new Map()
  child.stderr.setEncoding('utf8')
  child.stderr.on('data',v=>{lastError=(lastError+v).slice(-960)})
  const cancel=e=>{
    for(const entry of waiting.values()){clearTimeout(entry.timer);entry.reject(e)}
    waiting.clear()
  }
  child.on('exit',code=>cancel(Error('MCP closed '+code+' '+lastError)))
  child.on('error',cancel)
  child.stdin.on('error',cancel)
  lines.on('line',line=>{
    let msg
    try{msg=JSON.parse(line)}catch(e){cancel(e);return}
    const cb=waiting.get(msg.id)
    if(!cb)return
    waiting.delete(msg.id)
    clearTimeout(cb.timer)
    if(msg.error)cb.reject(Error(JSON.stringify(msg.error)))
    else cb.resolve(msg.result)
  })
  const send=message=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...message})+'\n')
  function request(method,params={}){
    const id=++next
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{waiting.delete(id);reject(Error('MCP timed out on '+method+' '+lastError))},15000)
      waiting.set(id,{resolve,reject,timer})
      send({id,method,params})
    })
  }
  async function close(){
    lines.close()
    if(child.exitCode!==null||child.signalCode)return
    const exit=once(child,'exit')
    child.stdin.end()
    const timer=setTimeout(()=>child.kill(),1600)
    try{await exit}finally{clearTimeout(timer)}
  }
  try{
    const init=await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'menu-parity',version:'1.0.0'}})
    send({method:'notifications/initialized'})
    return {request,close,init,call:async(name,args={})=>{
      const response=await request('tools/call',{name,arguments:args})
      if(response.isError)throw Error(name+' returned '+JSON.stringify(response.content).slice(0,480))
      if(response.structuredContent)return response.structuredContent
      const data=response.content?.find(x=>x.type==='text')?.text
      if(!data)throw Error('Missing '+name+' payload')
      return JSON.parse(data)
    }}
  }catch(e){await close();throw e}
}
