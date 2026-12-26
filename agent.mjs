// Snowshift. The running agent and interactive demo share engine.mjs.
// --demo is offline. --sprite must get a 200 through a real Fly connector.
import {sample,plan} from './engine.mjs'
import {probe} from './feed.mjs'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs/promises'

// Read at most one byte beyond the limit, even if the file grows mid-read.
async function readProject(source){
  const buffer=Buffer.alloc(32768+1)
  const file=await fs.open(source,'r')
  let size=0
  try{
    while(size<buffer.length){
      const {bytesRead}=await file.read(buffer,size,buffer.length-size)
      if(!bytesRead)break
      size+=bytesRead
    }
  }finally{await file.close()}
  if(size===buffer.length)throw Error('INPUT_SIZE')
  // Match the browser's File.text() handling of a leading UTF-8 BOM.
  return JSON.parse(new TextDecoder().decode(buffer.subarray(0,size)))
}

export function rescue(available){
  const input=structuredClone(sample)
  input.agents.find(a=>a.id==='comet').online=false  // editor ran out of quota
  // The backups depend on the shared asset service. Without it they may not
  // handle the photos. The owner-only review can continue locally.
  for(const a of input.agents)if(['nova','orbit'].includes(a.id))a.online=available
  return {input,result:plan(input)}
}
// Give the user only work that can actually move. A private checkpoint
// doesn't belong in a handoff even when its original owner is available.
export function packets(result){
  return result.rows.filter(r=>r.state==='moved').map(r=>({
    task:r.id,from:r.previous,to:r.owner,at:r.start,minutes:r.end-r.start,
    checkpoint:r.checkpoint
  }))
}
export async function agent(args,check=probe){
  const [mode,source]=args
  if(mode==='--plan'&&args.length===2){
    const input=await readProject(source)
    const result=plan(input)
    return {ok:true,source:'local-file',...result,rows:result.rows.map((r,i)=>input.tasks[i].private?
      {id:r.id,state:r.state,owner:r.owner,restricted:true}:r)}
  }
  if(mode==='--demo'&&args.length===1){
    const r=rescue(true).result
    return {ok:true,source:'simulation',finish:r.finish,saved:r.saved,blocked:r.blocked,handoffs:packets(r)}
  }
  if(mode!=='--sprite'||args.length!==2)throw Error('MODE')
  if(await check(source)!==true)throw Error('SERVICE_UNAVAILABLE')
  const {input,result:p}=rescue(true)
  return {ok:true,source:'sprite',available:input.agents.filter(a=>a.online).length,
    planned:p.rows.length-p.blocked,moved:p.moved,blocked:p.blocked,finish:p.finish,handoffs:packets(p)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{console.log(JSON.stringify(await agent(process.argv.slice(2))))}
  catch(e){
    const error=['CONNECTOR_NAME','CONNECTOR_SCOPE','CONNECTOR_URL','SERVICE_UNAVAILABLE','MODE','INPUT_SIZE'].includes(e.message)?e.message:'CHECK_FAILED'
    if(process.argv[2]==='--sprite'){
      const fallback=rescue(false).result
      console.log(JSON.stringify({ok:false,error,blocked:fallback.blocked,handoffs:packets(fallback)}))
    }else console.log(JSON.stringify({ok:false,error}))
    process.exitCode=1
  }
}
