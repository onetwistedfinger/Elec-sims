// The gateway accepts current Supabase signing keys via Auth's /user check below.
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store'
}
const reply = (status: number) => Response.json({deleted:status===200},{status,headers})
Deno.serve(async (req:Request) => {
  if(req.method==='OPTIONS')return new Response(null,{headers})
  if(req.method!=='POST')return reply(405)
  const authorization=req.headers.get('authorization')
  if(!authorization?.startsWith('Bearer '))return reply(401)
  const base=Deno.env.get('SUPABASE_URL')+'/auth/v1'
  const apikey=Deno.env.get('SUPABASE_ANON_KEY')!
  const admin=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  try {
    const me=await fetch(base+'/user',{headers:{authorization,apikey}})
    if(!me.ok)return reply(me.status>=500?503:401)
    const user=await me.json()
    const {password,confirm}=await req.json()
    if(!user.id||!user.email||user.is_anonymous||confirm!=='DELETE'||typeof password!=='string'||!password)return reply(400)
    const check=await fetch(base+'/token?grant_type=password',{method:'POST',
      headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({email:user.email,password})})
    if(!check.ok)return reply(check.status===429?429:403)
    const proof=await check.json()
    if(!proof.access_token||proof.user?.id!==user.id)return reply(403)
    // Never take a target ID from the caller.
    const result=await fetch(base+'/admin/users/'+encodeURIComponent(user.id),{method:'DELETE',
      headers:{apikey:admin,Authorization:'Bearer '+admin}})
    if(!result.ok){
      await fetch(base+'/logout?scope=local',{method:'POST',headers:{apikey,authorization:'Bearer '+proof.access_token}})
      return reply(502)
    }
    return reply(200)
  }catch{return reply(503)}
})
