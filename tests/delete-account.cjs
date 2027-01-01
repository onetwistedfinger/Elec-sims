// Node 24, no network or live credentials.
const assert=require('node:assert/strict');
let handler,calls=[],me=200,match=true;
global.Deno={env:{get:k=>k},serve:fn=>handler=fn};
global.fetch=async (url,opts)=>{
 calls.push([url,opts.method]);
 if(url.endsWith('/user'))return Response.json({id:'mine',email:'demo@example.org'},{status:me});
 if(url.includes('/token'))return Response.json({user:{id:match?'mine':'other'},access_token:'proof'});
 assert.ok(url.endsWith('/admin/users/mine')&&opts.method==='DELETE');
 return Response.json({});
};
require('../supabase/functions/delete-account/index.ts');
async function attempt(password,confirm){
 calls=[];
 const res=await handler(new Request('https://example.org',{method:'POST',headers:{authorization:'Bearer sample'},body:JSON.stringify({password,confirm,id:'someone-else'})}));
 return res.status;
}
(async()=>{
 me=401;assert.equal(await attempt('sample','DELETE'),401);assert.equal(calls.length,1);
 me=200;assert.equal(await attempt('sample',''),400);
 match=false;assert.equal(await attempt('sample','DELETE'),403);assert.equal(calls.length,2);
 match=true;assert.equal(await attempt('sample','DELETE'),200);assert.equal(calls.length,3);
 console.log('PASS mocked deletion permissions');
})();
