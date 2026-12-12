// Compare the numeric prices of explicitly identified menu items.
// Each source uses a single delimiter and an optional four-column header.
export const LIMIT = 5000
const ID = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,40}$/
const headerPattern = /^(code|codigo|id)\|(size|portion|porcion|tamano|racion)\|(name|dish|nombre|plato)\|(price|precio|eur)$/
const collate = (a,b) => a<b ? -1 : a>b ? 1 : 0
const invalidChars = /[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/

export function cents(value) {
  if(typeof value !== 'string') return null
  const m = /^(?:(€|EUR)[\s\u00a0]*)?([0-9]{1,6})(?:[,.]([0-9]{1,2}))?(?:[\s\u00a0]*(€|EUR))?$/i.exec(value.trim())
  if(!m || (m[1] && m[4])) return null
  return Number(m[2])*100 + Number((m[3] || '').padEnd(2,'0'))
}

// One physical line per dish. Newlines inside quotes are deliberately unsupported.
function fields(line, delimiter) {
  const out=[]
  let part='', quoted=false, ended=false
  for(let i=0;i<line.length;i++){
    const ch=line[i]
    if(quoted){
      if(ch==='"' && line[i+1]==='"'){ part+='"';i++ }
      else if(ch==='"'){ quoted=false;ended=true }
      else part+=ch
    }else if(ch===delimiter){
      out.push(part.trim())
      part='';ended=false
    }else if(ended){
      if(ch.trim()) return null
    }else if(ch==='"'){
      if(part.trim())return null
      quoted=true;part=''
    }else part+=ch
  }
  if(quoted)return null
  out.push(part.trim())
  return out.length===4?out:null
}
function detect(line) {
  const options=['\t',';','|',','].filter(sep=>fields(line,sep))
  return options.length===1 ? options[0] : null
}
function header(row){
  const key=row.join('|').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  return headerPattern.test(key)
}
export function readProof(source) {
  const errors=[], rows=[]
  const fail=(line,reason)=>errors.push({line,reason})
  if(typeof source!=='string'||source.length>1024*1024) return {rows,errors:[{line:0,reason:'INPUT_LIMIT'}]}
  const lines=source.replace(/^\uFEFF/,'').split(/\r\n?|\n/)
  let sep=null, seen=0
  for(let i=0;i<lines.length;i++){
    const line=lines[i], number=i+1
    if(!line.trim())continue
    if(++seen>LIMIT+1){fail(number,'ROW_LIMIT');break}
    if(line.length>1024){fail(number,'ROW_LIMIT_CHARS');continue}
    if(invalidChars.test(line)){fail(number,'CONTROL');continue}
    if(!sep)sep=detect(line)
    const row=sep&&fields(line,sep)
    if(!row){fail(number,'FOUR_FIELDS');continue}
    if(seen===1&&header(row))continue
    const [code,portion,name,price]=row,amount=cents(price)
    if(!ID.test(code)){fail(number,'CODE');continue}
    if(!ID.test(portion)){fail(number,'PORTION');continue}
    if(!name||name.length>240||name.includes('\t')){fail(number,'NAME');continue}
    if(amount===null){fail(number,'PRICE');continue}
    if(rows.length===LIMIT){fail(number,'ROW_LIMIT');break}
    rows.push({line:number,code,portion,name,cents:amount})
  }
  if(!rows.length&&!errors.length)fail(0,'EMPTY')
  return {rows,errors}
}
const keyOf=r=>r.code+'|'+r.portion
function index(rows){
  const map=new Map()
  for(const row of rows){
    const k=keyOf(row)
    if(!map.has(k))map.set(k,[])
    map.get(k).push(row)
  }
  return map
}
export function compare(es,en,approved) {
  const reference=approved!==undefined
  const sources={es:readProof(es),en:readProof(en)}
  if(reference)sources.approved=readProof(approved)
  const sides=Object.keys(sources)
  const errors=sides.flatMap(side=>sources[side].errors.map(item=>({side,...item})))
  const counts={}, totals={}
  for(const side of sides){
    const table=sources[side]
    counts[side]=table.rows.length
    totals[side]=table.errors.length ? null : table.rows.reduce((s,x)=>s+x.cents,0)
  }
  const base={reference,counts,totals,errors}
  // A partial parse could invent missing rows. Stop before offering changes.
  if(errors.length)return {...base,status:'INVALID',issues:[],matches:0,keys:null}
  const indices=sides.map(side=>index(sources[side].rows))
  const keys=[...new Set(indices.flatMap(m=>[...m.keys()]))].sort(collate)
  const issues=[]
  let matches=0
  for(const key of keys){
    const values=indices.map(index=>index.get(key)||[])
    const cells=Object.fromEntries(sides.map((s,i)=>[s,values[i]]))
    const [esRows,enRows,masterRows]=values
    const repeated=sides.filter((_,i)=>values[i].length>1)
    const missing=sides.filter((_,i)=>values[i].length===0)
    const display={key,cells}
    if(repeated.length||missing.length){
      issues.push({...display,kind:'STRUCTURE',repeated,missing})
      continue
    }
    const a=esRows[0].cents,b=enRows[0].cents
    if(reference){
      const truth=masterRows[0].cents
      if(a!==truth || b!==truth){
        const fix=['es','en'].filter((_,i)=>values[i][0].cents!==truth)
        issues.push({...display,kind:a===b?'STALE':'PRICE',fix,approvedCents:truth})
        continue
      }
    }else if(a!==b){
      issues.push({...display,kind:'DISAGREE'})
      continue
    }
    matches++
  }
  const status=issues.length?'HOLD':reference?'MATCH':'ALIGNED'
  return {...base,status,issues,matches,keys:keys.length}
}
