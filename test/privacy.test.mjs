import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plan,sample} from '../engine.mjs'
import {agent,packets,rescue} from '../agent.mjs'
test('private checkpoints never enter CLI previews or handoffs',async()=>{
 const out=await agent(['--plan',new URL('../example.json',import.meta.url)])
 const restriction=sample.tasks.find(t=>t.private)
 assert.equal(JSON.stringify(out).includes(restriction.checkpoint),false)
 for(let i=0;i<16;i++){
   const data=structuredClone(sample)
   data.agents.forEach((p,k)=>p.online=!!(i&(1<<k)))
   assert.equal(JSON.stringify(packets(plan(data))).includes(restriction.checkpoint),false)
 }
 assert.deepEqual(packets(rescue(false).result),[])
})
test('distribution is self contained and includes the current planner',()=>{
 const demo=readFileSync(new URL('../Snowshift.html',import.meta.url),'utf8')
 assert.ok(demo.includes(readFileSync(new URL('../engine.mjs',import.meta.url),'utf8')))
 assert.ok(demo.includes("connect-src 'none'"))
 const localOnly=demo.replaceAll('http://www.w3.org/2000/svg','').replaceAll('https://github.com/DakaPhoenix/snowshift','')
 assert.doesNotMatch(localOnly,/<script[^>]*src=|<link |<iframe |fetch\(|https?:\/\/|\.ts\.net|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d+\.|localhost|[A-Za-z]:\\Users\\|Bearer |[\w.-]+@[\w.-]+\.[a-z]{2,}/i)
})
