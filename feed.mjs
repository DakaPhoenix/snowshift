// The connector is a capability check for the shared photo service.
// Only synthetic data crosses the gateway, no local mesh metadata.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
const run=promisify(execFile)
export const connectorName='hackmas-synthetic'
async function discover(name){
  const {stdout}=await run('sprite-env',['connectors','find',name],{timeout:6500,maxBuffer:131072})
  return JSON.parse(stdout)
}
// Sprite 2 injects the credential. Never send a key or follow a redirect.
// A denied or unrecognized connector must not silently start an offline run.
export async function probe(name,find=discover,get=fetch){
  if(name!==connectorName)throw Error('CONNECTOR_NAME')
  const data=await find(name)
  const c=data?.connector
  if(data?.match!=='connected'||!c||![c.name,c.provider_account_name,c.display_name].includes(name)
      ||(c.provider&&c.provider!=='custom_api'))throw Error('CONNECTOR_SCOPE')
  const base=c.gateway_base_url
  if(typeof base!=='string'||!/^http:\/\/sprite\.internal\/v1\/gateway\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\/?$/i.test(base))throw Error('CONNECTOR_URL')
  const res=await get(base.replace(/\/$/,'')+'/status/200',{
    method:'GET',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(6500)
  })
  await res.body?.cancel()
  if(res.status!==200)throw Error('SERVICE_UNAVAILABLE')
  return true
}
