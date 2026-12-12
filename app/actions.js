function reportRows(){
  const data=snapshot
  if(!data)return []
  const result=[[t.out,t.side,t.line,t.code,t.size,t.current,t.expected,t.reason]]
  if(data.status==='INVALID'){
    for(const e of data.errors)result.push([data.status,t.names[e.side],e.line||'','','','','',t.badRows[e.reason]])
    return result
  }
  const byKey=new Map(data.issues.map(x=>[x.key,x]))
  const truth=data.reference?new Map(readProof(input('approved').value).rows.map(r=>[keyOf(r),r.cents])):null
  for(const s of included()){
    for(const row of readProof(input(s).value).rows){
      const k=keyOf(row),item=byKey.get(k)
      const expected=item?.kind==='STRUCTURE'?'':truth?.get(k)??''
      const msg=!item?t.matchrow:item.kind==='STRUCTURE'&&item.repeated.includes(s)?t.repeat:item.kind==='PRICE'&&!item.fix.includes(s)?t.matchrow:t.why[item.kind]
      result.push([data.status,t.names[s],row.line,row.code,row.portion,row.cents,expected,msg])
    }
    for(const item of data.issues){
      if(item.missing?.includes(s)){
        const [code,portion]=item.key.split('|')
        result.push([data.status,t.names[s],'',code,portion,'','',t.miss])
      }
    }
  }
  return result
}
function exportCsv(){
  if(!snapshot)return
  const quote=value=>'"'+String(value).replaceAll('"','""')+'"'
  const text=reportRows().map(r=>r.map(quote).join(lang==='es'?';':',')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff'+text+'\r\n'],{type:'text/csv;charset=utf-8'}))
  a.download=(sample?'demo-':'')+'menu-'+snapshot.status.toLowerCase()+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),20000)
  get('notice').textContent=t.csvtip
}
function showEverything(){
  if(!snapshot)return
  limit=Infinity
  render()
}
get('save').onclick=exportCsv
get('print').onclick=()=>{showEverything();window.print()}
window.addEventListener('beforeprint',()=>{update();showEverything()})
window.addEventListener('afterprint',()=>{limit=30;render()})
get('review').onclick=()=>{update();document.querySelector('.results').scrollIntoView()}
get('master').onchange=()=>{change();update()}
get('new').onclick=()=>loadExample('')
get('scenario').onchange=e=>loadExample(e.target.value)
for(const name of ['es','en'])get(name+'Btn').onclick=()=>{lang=name;translate()}
construct()
loadExample('swapped')
translate()
