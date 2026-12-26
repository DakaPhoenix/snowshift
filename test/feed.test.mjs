import {test} from 'node:test'
import assert from 'node:assert/strict'
import {probe,connectorName as name} from '../feed.mjs'
import {rescue,agent} from '../agent.mjs'
const url='http://sprite.internal/v1/gateway/custom_api/c_demo'
const data={match:'connected',connector:{name,provider:'custom_api',gateway_base_url:url}}
test('one approved call with no key, personal data or redirect',async()=>{
 let n=0
 const proof=await agent(['--sprite',name],x=>probe(x,async()=>data,async(target,opts)=>{
  assert.equal(target,url+'/status/200');assert.equal(opts.method,'GET')
  assert.equal(opts.redirect,'error');assert.equal(opts.credentials,'omit')
  assert.ok(!opts.body&&!opts.headers)
  n++
  return new Response(null,{status:200})
 }))
 assert.equal(n,1)
 const {handoffs,...summary}=proof
 assert.deepEqual(summary,{ok:true,source:'sprite',available:3,planned:5,moved:2,blocked:0,finish:38})
 assert.deepEqual(handoffs.map(h=>[h.task,h.to]),[['select','nova'],['spreads','orbit']])
 assert.equal(JSON.stringify(proof).includes('private folder'),false)
})
for(const [kind,bad] of Object.entries({
  missingProvider:{...data,connector:{name,gateway_base_url:url}},
  misleadingDisplay:{...data,connector:{...data.connector,name:'other',display_name:name}},
  accountMismatch:{...data,connector:{...data.connector,provider_account_name:'other'}},
  wrongProvider:{...data,connector:{...data.connector,provider:'other'}},
  restricted:{...data,match:'restricted'},other:{...data,connector:{...data.connector,name:'unrelated'}},
  host:{...data,connector:{...data.connector,gateway_base_url:'http://external.test/v1/gateway/id'}},
  path:{...data,connector:{...data.connector,gateway_base_url:url+'/../bad'}},
  query:{...data,connector:{...data.connector,gateway_base_url:url+'?x=1'}}
}))test('reject '+kind+' before making a request',async()=>{
 let count=0;await assert.rejects(probe(name,async()=>bad,()=>count++));assert.equal(count,0)
})
test('no successful proof for unavailable service, no hidden demo fallback',async()=>{
 await assert.rejects(probe(name,async()=>data,async()=>new Response(null,{status:503})))
 await assert.rejects(agent(['--sprite',name],async()=>false))
 await assert.rejects(agent(['--sprite','wrong']))
 assert.equal(rescue(false).result.blocked,4)
 assert.equal((await agent(['--demo'])).source,'simulation')
})
