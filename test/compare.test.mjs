import test from 'node:test'
import assert from 'node:assert/strict'
import {readProof, compare, cents, LIMIT} from '../src/compare.mjs'
const es='Id;porción;Plato;Precio\n007;R;Tosta de puerros;5,40 €\nA1;1/2;Pimientos;6,20\nA1;1;Pimientos;11'
const en='code,portion,dish,price\nA1,1,Peppers,€11.00\n007,R,"Leek, toast",5.4\nA1,1/2,Peppers,"6,20"'
const master='007|R|P|5.40\nA1|1|P|11.00\nA1|1/2|P|6.20'
test('exact euros without binary floating point',()=>{
  for(const [s,n] of [['1',100],['1.00',100],['1,7',170],['EUR 0,07',7],['€1',100],['12.90 eur',1290],['9,02\u00a0€',902],['999999.99',99999999]])assert.equal(cents(s),n,s)
  for(const s of ['1.234','1,000','12 500','.10','5.', '1,0,9','1e3','1.200,50','1,000.00','-4','+1','1 € €','€12 EUR','€€1','$10','£5','USD 5','12%','3/4','1000000','Infinity','NaN','',' ','≈ 5',null,5.1,{}])assert.equal(cents(s),null)
})
test('proof order, labels, decimal separators, BOM and header language are independent',()=>{
  const r=compare('\ufeff'+es.replaceAll('\n','\r\n'),en,master)
  assert.equal(r.status,'MATCH')
  assert.deepEqual(r.totals,{es:2260,en:2260,approved:2260})
  assert.deepEqual(r.issues,[])
  assert.equal(r.matches,3)
  assert.equal(compare(es,en).status,'ALIGNED')
})
test('a pair can agree and still be stale against the optional reference',()=>{
  const r=compare(es,en,master.replace('5.40','6.10'))
  assert.equal(r.status,'HOLD')
  assert.deepEqual(r.issues.map(x=>[x.kind,x.key,x.fix,x.approvedCents]),[['STALE','007|R',['es','en'],610]])
})
test('a swap preserves all totals but breaks two portion prices',()=>{
  const proof=en.replace('€11.00','6.20').replace('"6,20"','11.00')
  const r=compare(es,proof,master)
  assert.equal(r.status,'HOLD')
  assert.deepEqual(r.totals,{es:2260,en:2260,approved:2260})
  assert.deepEqual(r.issues.map(x=>[x.kind,x.key,x.fix,x.approvedCents,x.cells.en[0].line]),[['PRICE','A1|1',['en'],1100,2],['PRICE','A1|1/2',['en'],620,4]])
  const u=compare(es,proof)
  assert.equal(u.issues.length,2)
  assert(u.issues.every(x=>x.kind==='DISAGREE'&&x.approvedCents===undefined))
})
test('no guessing missing or extra rows, even if labels match',()=>{
  let r=compare(es,en.replace('007','7'),master)
  assert.equal(r.keys,4)
  assert.equal(r.issues.length,2)
  assert.deepEqual(r.issues.map(x=>[x.key,x.missing]),[['007|R',['en']],['7|R',['es','approved']]])
  r=compare(es,en.replace('007,R','007,r'),master)
  assert.equal(r.issues.length,2)
})
test('repeated identities are reported without choosing a winner',()=>{
  const r=compare(es,en+'\nA1,1/2,Peppers,11.50',master+'\nA1|1/2|P|6.20')
  const [x]=r.issues
  assert.equal(r.issues.length,1)
  assert.deepEqual([x.kind,x.repeated,x.missing],['STRUCTURE',['en','approved'],[]])
  assert.deepEqual(x.cells.en.map(row=>row.line),[4,5])
  assert.equal(x.approvedCents,undefined)
})
test('bad rows invalidate the whole comparison, never appear as omissions',()=>{
  for(const s of ['\n','A;M;X','A;M;X;4;5','A;;Name;3','A;M; ;0.54','A;M;Name;1,000','A;M;X;;','A;M;"price;1','A;M;"bad"extra;3','A;M;Good;4\nB,M,Other,5','\u202eA;M;Name;1000']){
    const r=compare(es,s,master)
    assert.equal(r.status,'INVALID',s)
    assert.equal(r.totals.en,null)
    assert.deepEqual(r.issues,[])
    assert(r.errors.length>0)
  }
  assert.equal(compare(es,en,'').status,'INVALID')
  assert.equal(compare(es,en,null).status,'INVALID')
  assert.equal(readProof('X;R;Ñ;3\n\nA;M;B;four').errors[0].line,3)
})
test('quoted names and tabs',()=>{
  const input='X\tH\t"Peppers; ""smoked"" | pear"\t€3.10'
  assert.equal(readProof(input).rows[0].name,'Peppers; "smoked" | pear')
})
test('an unchanged key and price cannot establish that the label is correct',()=>{
  const result=compare(es,en.replace('Leek, toast','Pear tart'),master)
  assert.equal(result.status,'MATCH')
})
test('limits reject oversized inputs and excessive rows',()=>{
  assert.equal(readProof('X'.repeat(1024*1024+1)).errors[0].reason,'INPUT_LIMIT')
  assert.equal(readProof('X'.repeat(1025)).errors[0].reason,'ROW_LIMIT_CHARS')
  assert.equal(readProof('X;M;Y;1\n'.repeat(LIMIT+1)).errors[0].reason,'ROW_LIMIT')
})
test('all permutations have the same aggregate, only the identity permutation passes',()=>{
  function permutations(list){
    if(!list.length)return [[]]
    return list.flatMap((x,i)=>permutations(list.filter((_,k)=>k!==i)).map(p=>[x,...p]))
  }
  const numbers=[101,700,400,332,1051,190]
  const menu=list=>list.map((x,i)=>'R;'+i+';Dish;'+(x/100).toFixed(2)).join('\n')
  const canonical=menu(numbers)
  let held=0,total=0
  for(const order of permutations(numbers)){
    const r=compare(canonical,menu(order).split('\n').reverse().join('\n'),canonical)
    assert.equal(r.totals.es,r.totals.en)
    assert.equal(r.issues.length,numbers.filter((x,i)=>x!==order[i]).length)
    total++
    if(r.status==='HOLD')held++
  }
  assert.deepEqual([total,held],[720,719])
})
