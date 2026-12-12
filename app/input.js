const get=id=>document.getElementById(id)
const sides=['es','en','approved']
let lang=['#es','#en'].includes(location.hash)?location.hash.slice(1):defaultLang
let t=words[lang],sample='swapped',dirty=false,delay=0,limit=30,snapshot=null,epoch=0
const el=(tag,cl,text)=>{
  const item=document.createElement(tag)
  if(cl)item.className=cl
  if(text!==undefined)item.textContent=text
  return item
}
const fmt=(text,parts)=>text.replace(/\{(\w+)\}/g,(m,k)=>parts[k]??m)
const price=n=>n===null?'—':(lang==='es'?(n/100).toFixed(2).replace('.',',')+'\u00a0€':'€'+(n/100).toFixed(2))
const sheet=side=>get('sheet-'+side)
const input=side=>get('data-'+side)
const included=()=>get('master').checked?sides:sides.slice(0,2)

function jump(side,line){
  const area=input(side), rows=area.value.split('\n')
  const before=rows.slice(0,Math.max(0,line-1))
  const offset=before.length?before.join('\n').length+1:0
  area.focus()
  area.setSelectionRange(offset,offset+(rows[Math.max(0,line-1)]||'').length)
  const lh=parseFloat(getComputedStyle(area).lineHeight)||21
  area.scrollTop=Math.max(0,(line-3)*lh)
  area.scrollIntoView({block:'center'})
}

function construct(){
  for(const side of sides){
    const sec=el('div','sheet');sec.id='sheet-'+side
    const title=el('div','entry'),label=el('label'),area=el('textarea')
    label.id='name-'+side
    const open=el('label','upload'),caption=el('span'),file=el('input')
    caption.id='open-'+side
    file.type='file';file.accept='.csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain'
    file.onchange=async e=>{
      const selected=e.target.files?.[0]
      e.target.value=''
      if(!selected)return
      const rev=epoch
      try{
        if(selected.size>1048576)throw Error()
        const text=new TextDecoder('utf-8',{fatal:true}).decode(await selected.arrayBuffer())
        if(epoch!==rev)return
        area.value=text
        change()
      }catch{get('notice').textContent=t.filefail}
    }
    open.append(caption,file)
    area.id='data-'+side;area.spellcheck=false;area.autocomplete='off'
    area.wrap='off'
    area.setAttribute('autocapitalize','off');area.setAttribute('autocorrect','off')
    label.htmlFor=area.id
    area.oninput=change
    title.append(label,open)
    sec.append(title,area)
    get('sheets').append(sec)
  }
}
function translate(){
  t=words[lang]
  document.documentElement.lang=lang
  document.title=t.title+' · '+get('brand').textContent.trim()
  for(const node of document.querySelectorAll('[data-msg]'))node.textContent=t[node.dataset.msg]
  for(const k of ['en','es'])get(k+'Btn').setAttribute('aria-pressed',String(lang===k))
  const selector=get('scenario')
  selector.replaceChildren()
  const placeholder=el('option','',t.newData);placeholder.disabled=true;placeholder.value=''
  selector.append(placeholder)
  for(const id of Object.keys(tickets)){
    const opt=el('option','',t.labels[id])
    opt.value=id
    selector.append(opt)
  }
  for(const side of sides){
    get('name-'+side).textContent=side==='approved'?t.referenceTitle:t.names[side]
    get('open-'+side).textContent=t.load
    sheet(side).querySelector('input[type=file]').setAttribute('aria-label',t.load+' · '+t.names[side])
    input(side).placeholder=t.empty
  }
  update()
}
function loadExample(id){
  if(dirty&&!confirm(t.confirm)){get('scenario').value=sample;return}
  epoch++
  dirty=false;sample=id;limit=30
  const dataset=tickets[id]||{}
  for(const side of sides)input(side).value=dataset[side]||''
  get('master').checked=Boolean(dataset.approved)
  get('notice').textContent=''
  update()
  if(!id){input('es').focus();get('inputs').scrollIntoView()}
}
function change(){
  epoch++
  dirty=true;sample='';limit=30
  get('notice').textContent=''
  get('save').disabled=get('print').disabled=true
  clearTimeout(delay)
  delay=setTimeout(update,160)
}
function update(){
  clearTimeout(delay)
  const approved=get('master').checked
  sheet('approved').hidden=!approved
  get('sheets').classList.toggle('pair',!approved)
  get('mode').textContent=sample?t.example:t.personal
  get('mode').classList.toggle('personal',!sample)
  get('scenario').value=sample
  const es=input('es').value,en=input('en').value
  const ready=!!(es.trim()&&en.trim()&&(!approved||input('approved').value.trim()))
  snapshot=ready?compare(es,en,approved?input('approved').value:undefined):null
  render()
}

function errorBox(e){
  const block=el('div','block')
  const link=el('button','jump',t.names[e.side]+(e.line?' · '+t.line+' '+e.line:'')+' ↗')
  link.onclick=()=>jump(e.side,e.line)
  block.append(link,el('div','desc',t.badRows[e.reason]))
  return block
}

function finding(item){
  const box=el('div','block'),parts=el('div','problem'+(snapshot.reference?'':' pair'))
  const header=el('div','heading')
  header.append(el('div','tag',t.why[item.kind]),el('strong','',item.key.replace('|',' · ')))
  const labels=[...new Set(Object.values(item.cells).flat().map(x=>x.name))]
  header.append(el('p','desc',labels.slice(0,3).join(' / ')+(labels.length>3?' …':'')))
  parts.append(header)
  for(const side of included()){
    const data=el('div','pricing')
    data.append(el('small','',t.names[side]))
    const rows=item.cells[side]
    if(!rows.length)data.append(el('span','missing',t.miss))
    for(const row of rows.slice(0,4)){
      const button=el('button',item.fix?.includes(side)?'wrong':'',price(row.cents)+' ')
      button.append(el('span','',t.line+' '+row.line+' ↗'))
      button.onclick=()=>jump(side,row.line)
      data.append(button)
    }
    if(rows.length>4)data.append(el('small','',rows.length+' '+t.rows))
    parts.append(data)
  }
  let msg=''
  const names=keys=>keys.map(k=>t.names[k]).join(' '+t.and+' ')
  if(item.kind==='STRUCTURE'){
    if(item.missing.length)msg+=t.missing+' · '+names(item.missing)+'. '
    if(item.repeated.length)msg+=t.repeat+' · '+names(item.repeated)+'. '
    msg+=t.structure
  }else if(item.kind==='DISAGREE')msg=t.two
  else msg=fmt(t.fix,{s:names(item.fix),p:price(item.approvedCents)})
  box.append(parts,el('p','rule',msg))
  return box
}
function render(){
  const data=snapshot
  const results=document.querySelector('.results')
  const list=get('findings'),summary=get('summary')
  list.replaceChildren();summary.replaceChildren()
  get('statusLabel').textContent=sample?t.sample:t.actual
  results.classList.toggle('clear',!!data&&['ALIGNED','MATCH'].includes(data.status))
  get('save').disabled=!data
  get('print').disabled=!data
  if(!data){
    get('outcome').textContent=t.inputWait
    get('narrative').textContent=get('master').checked?t.fillMaster:t.missingData
    return
  }
  const bad=data.status==='INVALID'
  const issues=bad?data.errors:data.issues
  const equal=new Set(Object.values(data.totals)).size===1
  const n=issues.length
  get('outcome').textContent=data.status==='HOLD'&&n===1?t.single:fmt(t[data.status],{n})
  let desc=bad?t.bad:n?(equal?t.diffEqual:t.diff):data.reference?t.allGood:t.twoGood
  if(sample==='mislabelled')desc=t.rename
  get('narrative').textContent=fmt(desc,{n:data.keys,k:data.matches})
  for(const side of included()){
    const total=el('div','total')
    total.append(el('span','',t.names[side]),el('b','',price(data.totals[side])),el('small','',bad&&data.totals[side]===null?'—':data.counts[side]+' '+t.rows))
    summary.append(total)
  }
  const shown=issues.slice(0,limit)
  for(const item of shown)list.append(bad?errorBox(item):finding(item))
  if(issues.length>limit){
    const more=el('button','',t.more+' ('+(issues.length-limit)+')')
    more.id='more';more.onclick=()=>{limit+=30;render()}
    list.append(more)
  }
}
