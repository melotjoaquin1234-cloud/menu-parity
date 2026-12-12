// Explicit expected results for the winter counter. Amounts are cents.
// Each ticket's proof text, including the header, starts at line 1.
function expect(status,totals,matches,options={}){
  const [es,en,approved]=totals
  const amounts=approved===undefined?{es,en}:{es,en,approved}
  return {status,totals:amounts,matches,keys:6,flags:[],changes:[],errors:[],...options}
}
const pair=[4000,4000]
const all=[...pair,4000]
export const book={
  aligned:expect('ALIGNED',pair,6),
  clean:expect('MATCH',all,6),
  swapped:expect('HOLD',all,4,{
    flags:[['PRICE','L2|L'],['PRICE','L2|S']],
    changes:[['en',3,725],['en',4,450]]
  }),
  unresolved:expect('HOLD',[3950,4000],5,{flags:[['DISAGREE','R4|U']]}),
  mirror:expect('ALIGNED',[3950,3950],6),
  stale:expect('HOLD',[3950,3950,4000],5,{
    flags:[['STALE','R4|U']],changes:[['es',5,1400],['en',6,1400]]
  }),
  collision:expect('HOLD',all,4,{flags:[['STRUCTURE','L2|L'],['STRUCTURE','L2|S']]}),
  ambiguous:expect('INVALID',[null,4000,4000],0,{keys:null,errors:[['es',4,'PRICE']]}),
  'leading-zero':expect('HOLD',all,5,{keys:7,flags:[['STRUCTURE','07|U'],['STRUCTURE','7|U']]}),
  mislabelled:expect('MATCH',all,6)
}
export const questions=[
  ['identity','portion identity'],
  ['money','decimal grammar'],
  ['authority','price authority tariff'],
  ['boundaries','review boundaries'],
  ['format','input format'],
  ['ticket-aligned','"two matching proofs"'],
  ['ticket-clean','reordered page tariff'],
  ['ticket-swapped','swapped soup portions'],
  ['ticket-unresolved','one disagreement without tariff'],
  ['ticket-mirror','matching prices missing authority'],
  ['ticket-stale','matching old price after a tariff update'],
  ['ticket-collision','duplicate serving missing portion'],
  ['ticket-ambiguous','ambiguous price precision'],
  ['ticket-leading-zero','distinct codes leading zero'],
  ['ticket-mislabelled','wrong label matching key']
]
export const requires={
  aligned:['authority'], clean:['identity','authority'],
  swapped:['identity','authority'], unresolved:['authority'],
  mirror:['authority'], stale:['authority'], collision:['identity'],
  ambiguous:['money','format'], 'leading-zero':['identity'], mislabelled:['boundaries']
}
