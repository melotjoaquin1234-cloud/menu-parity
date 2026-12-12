import {read,json,scenarios,materialize} from './cases.mjs'
export function documentPage({language='en',brand='Menu parity',meta='',service='',foot='',extraWords={}}={}){
  const words={en:json('app/en.json'),es:json('app/es.json')}
  for(const lang of ['en','es']){
    if(extraWords[lang]){
      const entries=Object.entries(words[lang])
      entries.splice(entries.findIndex(([key])=>key==='size'),0,...Object.entries(extraWords[lang]))
      words[lang]=Object.fromEntries(entries)
    }
  }
  const demo=Object.fromEntries(scenarios.map(item=>[item.id,materialize(item)]))
  const inline=x=>JSON.stringify(x).replaceAll('<','\\u003c')
  const tags={
    LANG:language,TITLE:words[language].title,DESC:words[language].intro,BRAND:brand,
    META:meta,STYLE:read('app/style.css'),SERVICE:service,FOOT:foot,
    ENGINE:read('src/compare.mjs').replace(/^export /gm,''),
    WORDS:inline(words),TICKETS:inline(demo),
    LOGIC:read('app/input.js')+'\n'+read('app/actions.js')
  }
  return read('app/view.html').replace(/__([A-Z]+)__/g,(_,name)=>{
    if(!(name in tags))throw Error('Missing '+name)
    return tags[name]
  })+'\n'
}
