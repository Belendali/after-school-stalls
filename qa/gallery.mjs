import {chromium} from 'playwright-core'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:320,height:600}})
const errors=[]
p.on('pageerror',e=>errors.push(e))
await p.goto(new URL('../out/index.html',import.meta.url).href)
await p.waitForSelector('#name:not(:empty)')
const names=new Set()
for(let i=0;i<3;i++){
 names.add(await p.innerText('#name'))
 await p.click('#next')
 await p.waitForTimeout(650)
}
console.log(names,errors)
if(names.size!==3||errors.length)throw Error('navigation')
await p.setViewportSize({width:1129,height:1590})
const cards=['mix','sift','box','sugar','wind','candy','stove','brush','sauce']
await p.setContent('<style>body{margin:0;background:#282727;display:grid;grid-template-columns:repeat(3,375px);gap:2px}img{width:375px;height:530px;object-fit:cover;object-position:center 44%}</style>'+cards.map(x=>'<img src="data:image/png;base64,'+fs.readFileSync('qa/'+x+'.png').toString('base64')+'">').join(''))
await p.screenshot({path:'out/三摊试玩.jpg',quality:93,fullPage:true})
}finally{await b.close()}
