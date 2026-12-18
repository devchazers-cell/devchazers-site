import { json, fail, requireAdmin, svc, redactSecrets } from './_shared.js';
import { integrationStatus, testPlay, testAdmob, playReport, playReviews, admobReport } from './_studio_data.js';
const TABLE='hq_studio_budget_records';
const safeErr=(env,e)=>redactSecrets(env,(e&&e.message)||'Integration request failed.');
const isoDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''));
async function loadManual(env){
  try { return {ok:true,records:await svc(env,TABLE+'?select=id,service,record_type,quantity,unit,amount,currency,period_start,period_end,renewal_date,notes,created_at&order=created_at.desc&limit=300')}; }
  catch(e){return {ok:false,records:[],error:'Manual budget table is not installed. Apply optional-modules/07-ai-studio-manager.sql.'};}
}
async function loadConnectionTests(env){
  try { return await svc(env,'hq_studio_connection_status?select=provider,last_test_ok,verified_at,last_error,updated_at'); }
  catch { return []; }
}
async function recordConnectionTest(env,user,provider,ok,error=''){
  try { await svc(env,'hq_studio_connection_status?on_conflict=provider',{method:'POST',headers:{prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify([{provider,last_test_ok:!!ok,verified_at:ok?new Date().toISOString():null,last_error:String(error||'').slice(0,300),updated_by:user?.id||null,updated_at:new Date().toISOString()}])}); }
  catch { /* optional schema; live test result still returns, status remains session-only */ }
}
async function loadUsage(env){
  const month=new Date(); month.setUTCDate(1); const dayStart=month.toISOString().slice(0,10);
  try{
    const rows=await svc(env,'ai_usage_stats?select=day,provider,model,requests,input_tokens,output_tokens,errors&day=gte.'+dayStart+'&limit=5000');
    const total=rows.reduce((a,r)=>({requests:a.requests+(Number(r.requests)||0),input_tokens:a.input_tokens+(Number(r.input_tokens)||0),output_tokens:a.output_tokens+(Number(r.output_tokens)||0),errors:a.errors+(Number(r.errors)||0)}),{requests:0,input_tokens:0,output_tokens:0,errors:0});
    return {available:true,period:dayStart.slice(0,7),source:'server-recorded provider usage; provider-reported token fields only',...total};
  }catch{return {available:false,source:'unavailable',note:'Apply the existing AI manager schema before token totals can be read.'};}
}
export async function onRequestGet({request,env}){
  const auth=await requireAdmin(request,env); if(!auth.ok)return fail(auth.error,auth.status);
  const url=new URL(request.url), what=url.searchParams.get('what')||'status';
  if(what==='status'){
    const [manual,usage,tests]=await Promise.all([loadManual(env),loadUsage(env),loadConnectionTests(env)]);
    return json({ok:true,integrations:integrationStatus(env),connectionTests:tests,manual:{available:manual.ok,records:manual.records,error:manual.error||null},aiUsage:usage,fetchedAt:new Date().toISOString()});
  }
  return fail('Unknown query.',404);
}
export async function onRequestPost({request,env}){
  const auth=await requireAdmin(request,env); if(!auth.ok)return fail(auth.error,auth.status);
  let b;try{b=await request.json()}catch{return fail('Body must be JSON.',400)}
  const action=String(b.action||'');
  try{
    if(action==='test'){
      if(!['play','admob'].includes(b.provider))return fail('Choose Google Play or AdMob.',400);
      try{
        const result=b.provider==='play'?await testPlay(env):await testAdmob(env);
        await recordConnectionTest(env,auth.user,b.provider,true,'');
        return json(result);
      }catch(e){const msg=safeErr(env,e);await recordConnectionTest(env,auth.user,b.provider,false,msg);throw e;}
    }
    if(action==='play-report') return json({ok:true,data:await playReport(env,Number(b.days)||7)});
    if(action==='admob-report') return json({ok:true,data:await admobReport(env,String(b.period||'today'),{currency:b.currency})});
    if(action==='briefing'){
      const [play,admob,reviews]=await Promise.allSettled([playReport(env,7),admobReport(env,String(b.period||'today'),{currency:b.currency}),playReviews(env,10)]);
      return json({ok:true,date:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',dateStyle:'full'}).format(new Date()),fetchedAt:new Date().toISOString(),play:play.status==='fulfilled'?{ok:true,data:play.value}:{ok:false,error:safeErr(env,play.reason)},admob:admob.status==='fulfilled'?{ok:true,data:admob.value}:{ok:false,error:safeErr(env,admob.reason)},reviews:reviews.status==='fulfilled'?{ok:true,data:reviews.value}:{ok:false,error:safeErr(env,reviews.reason)},limitations:['Play acquisitions/downloads are not available from this configured reporting endpoint; no download count is inferred.','AdMob amounts are estimated earnings, not finalized payouts.','This report does not include store listing conversion, release information or aggregate ratings.']});
    }
    if(action==='manual-add'){
      const service=String(b.service||'').trim().toLowerCase().replace(/[^a-z0-9._ -]/g,'').slice(0,60);
      const record_type=String(b.record_type||'');
      const quantity=b.quantity===''||b.quantity==null?null:Number(b.quantity);
      const amount=b.amount===''||b.amount==null?null:Number(b.amount);
      const currency=String(b.currency||'USD').toUpperCase().slice(0,3);
      const allowed=['cost','usage','budget','renewal'];
      if(!service||!allowed.includes(record_type))return fail('Provide a service name and record type.',400);
      if(quantity!==null&&(!Number.isFinite(quantity)||quantity<0))return fail('Quantity must be a non-negative number.',400);
      if(amount!==null&&(!Number.isFinite(amount)||amount<0))return fail('Amount must be a non-negative number.',400);
      if((b.period_start&&!isoDate(b.period_start))||(b.period_end&&!isoDate(b.period_end))||(b.renewal_date&&!isoDate(b.renewal_date)))return fail('Dates must use YYYY-MM-DD.',400);
      if(b.period_start&&b.period_end&&b.period_end<b.period_start)return fail('Period end must not be earlier than period start.',400);
      if(record_type==='budget'&&(!(amount>0)||!b.period_start||!b.period_end))return fail('A budget record needs a positive amount and both period dates so usage percentage can be calculated honestly.',400);
      if(record_type==='renewal'&&!b.renewal_date)return fail('A renewal record needs a renewal date.',400);
      const row={user_id:auth.user.id,service,record_type,quantity,unit:String(b.unit||'').slice(0,40),amount,currency,period_start:b.period_start||null,period_end:b.period_end||null,renewal_date:b.renewal_date||null,notes:String(b.notes||'').slice(0,500),created_at:new Date().toISOString()};
      const saved=await svc(env,TABLE,{method:'POST',body:JSON.stringify([row])});
      return json({ok:true,record:Array.isArray(saved)?saved[0]:saved});
    }
    if(action==='manual-delete'){
      const id=String(b.id||''); if(!/^[0-9a-f-]{20,40}$/i.test(id))return fail('Invalid record ID.',400);
      await svc(env,TABLE+'?id=eq.'+encodeURIComponent(id),{method:'DELETE',headers:{prefer:'return=minimal'}});
      return json({ok:true,deleted:true});
    }
    return fail('Unknown action.',400);
  }catch(e){return fail(safeErr(env,e),e.message&&/not installed/i.test(e.message)?503:502);}
}
