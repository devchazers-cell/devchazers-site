import test from 'node:test';
import assert from 'node:assert/strict';
const calls=[];
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
let admin=true;
globalThis.fetch=async(input,init={})=>{
 const url=String(input);calls.push({url,init});
 if(url.endsWith('/auth/v1/user'))return json({id:'admin-test',email:'admin@example.invalid'});
 if(url.endsWith('/rest/v1/rpc/is_admin'))return json(admin);
 if(url.includes('/rest/v1/hq_studio_budget_records')||url.includes('/rest/v1/ai_usage_stats'))return json([]);
 return json({error:{message:'unexpected mock URL'}},404);
};
const route=await import('../functions/api/hq/studio-integrations.js');
const tools=await import('../functions/api/hq/_ai_tools.js');
const secretValues={GOOGLE_PLAY_SERVICE_ACCOUNT_EMAIL:'play-private@example.invalid',GOOGLE_PLAY_PRIVATE_KEY:'play-private-key-not-real',GOOGLE_PLAY_PACKAGE_NAME:'com.example.test',ADMOB_CLIENT_ID:'admob-client-not-real',ADMOB_CLIENT_SECRET:'admob-secret-not-real',ADMOB_REFRESH_TOKEN:'admob-refresh-not-real',ADMOB_ACCOUNT_ID:'accounts/pub-1234567890123456'};
const env={SUPABASE_URL:'https://test.supabase.co',SUPABASE_ANON_KEY:'test-anon',SUPABASE_SERVICE_ROLE_KEY:'test-service-role',...secretValues};
const req=(path,method='GET',body=null,token='test-session')=>new Request('https://example.invalid/api/hq/studio-integrations'+path,{method,headers:token?{authorization:'Bearer '+token,'content-type':'application/json'}:{'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});

test('studio integration status is admin-only and never returns secret values',async()=>{
 calls.length=0;admin=true;
 const res=await route.onRequestGet({request:req('?what=status'),env});
 const data=await res.json();assert.equal(res.status,200);assert.equal(data.integrations.play.configured,true);assert.equal(data.integrations.admob.configured,true);
 for(const secret of Object.values(secretValues))assert.equal(JSON.stringify(data).includes(secret),false);
 assert.equal(calls.some(c=>c.url.includes('googleapis.com')||c.url.includes('admob.googleapis.com')),false,'status must not call external provider APIs');
 admin=false;const denied=await route.onRequestGet({request:req('?what=status'),env});assert.equal(denied.status,403);
});

test('unconfigured external providers fail honestly without outbound provider calls',async()=>{
 calls.length=0;admin=true;const empty={SUPABASE_URL:env.SUPABASE_URL,SUPABASE_ANON_KEY:env.SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY:env.SUPABASE_SERVICE_ROLE_KEY};
 const play=await route.onRequestPost({request:req('', 'POST',{action:'play-report'}),env:empty});assert.equal(play.status,502);assert.equal((await play.json()).ok,false);
 const admob=await route.onRequestPost({request:req('', 'POST',{action:'admob-report'}),env:empty});assert.equal(admob.status,502);assert.equal((await admob.json()).ok,false);
 assert.equal(calls.some(c=>c.url.includes('googleapis.com')||c.url.includes('admob.googleapis.com')),false);
});

test('AI tool catalog includes actual API readers and manual budget data',()=>{
 const names=tools.toolCatalog().map(x=>x.name);
 assert.ok(names.includes('get_studio_briefing'));assert.ok(names.includes('get_admob_report'));assert.ok(names.includes('get_play_vitals'));assert.ok(names.includes('get_play_reviews'));assert.ok(names.includes('get_studio_budget'));
 assert.ok(tools.toolCatalog().find(x=>x.name==='get_admob_report').describe.includes('estimated earnings'));
});
