import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import fs from 'node:fs/promises'
import {plan,sample} from '../engine.mjs'
import {agent,packets,rescue} from '../agent.mjs'
// Exercise short reads and size boundaries without writing project files.
function mockProject(t,data){
 const state={bytes:0,closed:false}
 t.mock.method(fs,'open',async()=>({
  async read(buffer,offset,length){
   const bytesRead=data.copy(buffer,offset,state.bytes,state.bytes+Math.min(511,length))
   state.bytes+=bytesRead
   return {bytesRead}
  },
  async close(){state.closed=true}
 }))
 return state
}
test('CLI accepts a 32 KiB UTF-8 BOM project without exposing private prerequisites',async t=>{
 const input=structuredClone(sample)
 input.agents[1].online=false
 const data=Buffer.alloc(32768,' ')
 data.write('\uFEFF'+JSON.stringify(input))
 const file=mockProject(t,data)
 const out=await agent(['--plan','example.json'])
 assert.deepEqual(file,{bytes:32768,closed:true})
 assert.equal(out.blocked,2)
 assert.match(out.rows.find(r=>r.id==='export').reason,/private prerequisite/)
 assert.ok(!JSON.stringify(out).includes(input.tasks[1].title))
 assert.ok(!JSON.stringify(out).includes(input.tasks[1].checkpoint))
})
test('CLI stops at the first byte beyond the input limit and closes the file',async t=>{
 const file=mockProject(t,Buffer.alloc(65536))
 await assert.rejects(agent(['--plan','example.json']),/INPUT_SIZE/)
 assert.deepEqual(file,{bytes:32769,closed:true})
})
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
 const card='<meta property="og:image" content="https://dakaphoenix.github.io/snowshift/cover.png">'
 assert.ok(demo.includes(card))
 const cover=readFileSync(new URL('../docs/cover.png',import.meta.url))
 assert.deepEqual([cover.readUInt32BE(16),cover.readUInt32BE(20)],[1200,630])
 const localOnly=demo.replace(card,'').replaceAll('http://www.w3.org/2000/svg','').replaceAll('https://github.com/DakaPhoenix/snowshift','')
 assert.doesNotMatch(localOnly,/<script[^>]*src=|<link |<iframe |fetch\(|https?:\/\/|\.ts\.net|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d+\.|localhost|[A-Za-z]:\\Users\\|Bearer |[\w.-]+@[\w.-]+\.[a-z]{2,}/i)
})
