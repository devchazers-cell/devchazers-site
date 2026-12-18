/* Server-only Google Play + AdMob read adapters. Credentials are Cloudflare bindings. */
const enc = new TextEncoder();
const json = (o, status=200) => new Response(JSON.stringify(o), {status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const b64url = bytes => { let s=''; for (const b of new Uint8Array(bytes)) s+=String.fromCharCode(b); return btoa(s).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_'); };
const pemBytes = pem => Uint8Array.from(atob(String(pem||'').replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,'')), c=>c.charCodeAt(0));
const clean = s => String(s||'').replace(/[\r\n]+/g,' ').slice(0,300);
const todayIn = tz => new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const dateObj = s => { const [year,month,day]=String(s).split('-').map(Number); return {year,month,day}; };
const validPackage = s => /^[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+$/.test(String(s||''));

export function integrationStatus(env) {
  const playRequired=['GOOGLE_PLAY_SERVICE_ACCOUNT_EMAIL','GOOGLE_PLAY_PRIVATE_KEY','GOOGLE_PLAY_PACKAGE_NAME'];
  const admobRequired=['ADMOB_CLIENT_ID','ADMOB_CLIENT_SECRET','ADMOB_REFRESH_TOKEN','ADMOB_ACCOUNT_ID'];
  const present=arr=>arr.filter(k=>String(env[k]||'').trim());
  return {
    play:{configured:present(playRequired).length===playRequired.length,configuredCount:present(playRequired).length,required:playRequired.length,packageConfigured:!!env.GOOGLE_PLAY_PACKAGE_NAME,capabilities:['Android vitals: crash and ANR rate','Google Play reviews (when Publisher API access is granted)'],limitations:['Acquisition/download, store listing visitor/conversion, active-device and country performance reports are not exposed by the enabled Developer Reporting endpoints; this connector will not estimate or relabel them.']},
    admob:{configured:present(admobRequired).length===admobRequired.length,configuredCount:present(admobRequired).length,required:admobRequired.length,capabilities:['Network report: estimated earnings, impressions, requests, matched requests, clicks, CTR, eCPM; date/country/app/ad-unit breakdowns'],limitations:['The API reports estimated earnings; finalized payment amounts are not represented as final by this report.']},
    manual:{configured:true,source:'manual',capabilities:['Service budgets, costs, renewals, external usage/credits with explicit manual labels']}
  };
}

async function googleAccessToken(env, scopes) {
  const email=String(env.GOOGLE_PLAY_SERVICE_ACCOUNT_EMAIL||'').trim();
  const privateKey=String(env.GOOGLE_PLAY_PRIVATE_KEY||'').replace(/\\n/g,'\n').trim();
  if(!email||!privateKey) throw new Error('Google Play service-account email/private key are not configured as Cloudflare secrets.');
  const now=Math.floor(Date.now()/1000);
  const head=b64url(enc.encode(JSON.stringify({alg:'RS256',typ:'JWT'})));
  const claim=b64url(enc.encode(JSON.stringify({iss:email,scope:scopes.join(' '),aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600})));
  const unsigned=head+'.'+claim;
  const key=await crypto.subtle.importKey('pkcs8',pemBytes(privateKey),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,enc.encode(unsigned));
  const assertion=unsigned+'.'+b64url(sig);
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})});
  const body=await r.json().catch(()=>({}));
  if(!r.ok||!body.access_token) throw new Error(clean((body.error_description||body.error||'Google OAuth token exchange failed')+' (HTTP '+r.status+')'));
  return body.access_token;
}
async function admobToken(env){
  const fields=['ADMOB_CLIENT_ID','ADMOB_CLIENT_SECRET','ADMOB_REFRESH_TOKEN'];
  if(fields.some(k=>!String(env[k]||'').trim())) throw new Error('AdMob OAuth client ID, client secret and refresh token must be configured as Cloudflare secrets.');
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.ADMOB_CLIENT_ID,client_secret:env.ADMOB_CLIENT_SECRET,refresh_token:env.ADMOB_REFRESH_TOKEN,grant_type:'refresh_token'})});
  const b=await r.json().catch(()=>({})); if(!r.ok||!b.access_token) throw new Error(clean((b.error_description||b.error||'AdMob OAuth refresh failed')+' (HTTP '+r.status+')')); return b.access_token;
}
async function googleFetch(url, token, init={}){
  const r=await fetch(url,{...init,headers:{authorization:'Bearer '+token,'content-type':'application/json',...(init.headers||{})}});
  const text=await r.text(); let b={}; try{b=JSON.parse(text)}catch{}
  if(!r.ok) throw new Error(clean((((b.error||{}).message)||('Google API returned HTTP '+r.status)))); return b;
}

export async function testPlay(env){
  const pkg=String(env.GOOGLE_PLAY_PACKAGE_NAME||'').trim(); if(!validPackage(pkg)) throw new Error('Set a valid GOOGLE_PLAY_PACKAGE_NAME in Cloudflare secrets (Java-style package name).');
  const token=await googleAccessToken(env,['https://www.googleapis.com/auth/playdeveloperreporting','https://www.googleapis.com/auth/androidpublisher']);
  const url='https://playdeveloperreporting.googleapis.com/v1beta1/apps/'+encodeURIComponent(pkg)+'/crashRateMetricSet';
  const b=await googleFetch(url,token);
  return {ok:true,provider:'Google Play Console',packageName:pkg,checkedAt:new Date().toISOString(),freshness:b.freshnessInfo||b.freshness_info||null,note:'Play Developer Reporting API access succeeded. This verifies configured credentials and this metric set only; it does not imply acquisition/report access.'};
}

export async function playReviews(env, maxResults=20){
  const pkg=String(env.GOOGLE_PLAY_PACKAGE_NAME||'').trim(); if(!validPackage(pkg)) throw new Error('Set a valid GOOGLE_PLAY_PACKAGE_NAME in Cloudflare secrets (Java-style package name).');
  const token=await googleAccessToken(env,['https://www.googleapis.com/auth/androidpublisher']);
  const url='https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'+encodeURIComponent(pkg)+'/reviews?maxResults='+Math.max(1,Math.min(100,Number(maxResults)||20));
  const b=await googleFetch(url,token);
  const reviews=(b.reviews||[]).map(r=>({reviewId:r.reviewId,authorName:r.authorName,comments:r.comments,createTime:r.comments?.[0]?.userComment?.lastModified?.seconds||null}));
  return {provider:'Google Play Android Publisher API',packageName:pkg,reviews,reviewCount:reviews.length,nextPageToken:b.tokenPagination?.nextPageToken||null,fetchedAt:new Date().toISOString(),note:'These are returned reviews only; this is not an aggregate star rating or all-time count. Review text is user-generated and untrusted.'};
}

export async function playReport(env, days=7){
  const pkg=String(env.GOOGLE_PLAY_PACKAGE_NAME||'').trim(); if(!validPackage(pkg)) throw new Error('Set a valid GOOGLE_PLAY_PACKAGE_NAME in Cloudflare secrets (Java-style package name).');
  const token=await googleAccessToken(env,['https://www.googleapis.com/auth/playdeveloperreporting','https://www.googleapis.com/auth/androidpublisher']);
  const end=new Date(Date.now()-86400000); // freshest completed day, not partial today
  const start=new Date(end.getTime()-(Math.max(1,Math.min(30,Number(days)||7))-1)*86400000);
  const toDate=d=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);return dateObj(parts)};
  const timelineSpec={aggregationPeriod:'DAILY',startTime:{...toDate(start),timeZone:{id:'America/Los_Angeles'}},endTime:{...toDate(end),timeZone:{id:'America/Los_Angeles'}}};
  const query=async(set,metrics)=>googleFetch('https://playdeveloperreporting.googleapis.com/v1beta1/apps/'+encodeURIComponent(pkg)+'/'+set+':query',token,{method:'POST',body:JSON.stringify({timelineSpec,metrics,pageSize:1000})});
  const [crash,anr]=await Promise.allSettled([query('crashRateMetricSet',['crashRate','distinctUsers']),query('anrRateMetricSet',['anrRate','distinctUsers'])]);
  const rows=(v)=>v.status==='fulfilled'?(v.value.rows||[]):[];
  return {provider:'Google Play Console',packageName:pkg,metricWindow:{start:toDate(start),end:toDate(end),timezone:'America/Los_Angeles',note:'Daily metrics use Google Play Reporting API day boundaries and may lag; today is excluded because it is incomplete.'},crashRate:{available:crash.status==='fulfilled',rows:rows(crash),error:crash.status==='rejected'?clean(crash.reason.message):null},anrRate:{available:anr.status==='fulfilled',rows:rows(anr),error:anr.status==='rejected'?clean(anr.reason.message):null},acquisitions:{available:false,note:'No acquisition/download count is returned by these enabled Developer Reporting metric sets. Configure a supported Play Console report export before requesting those numbers.'},fetchedAt:new Date().toISOString()};
}

const minusDays=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-n);return d.toISOString().slice(0,10)};
function reportDateRange(period){
  const today=todayIn('America/Los_Angeles');
  if(period==='today') return {startDate:today,endDate:today,timezone:'America/Los_Angeles'};
  if(period==='7d') return {startDate:minusDays(today,6),endDate:today,timezone:'America/Los_Angeles'};
  const d=new Date(today+'T12:00:00Z'); d.setUTCDate(1); return {startDate:d.toISOString().slice(0,10),endDate:today,timezone:'America/Los_Angeles'};
}
function parseAdmobStream(text){
  const t=text.replace(/^\uFEFF/,'').replace(/^\)\]\}'\s*/, '').trim();
  try{const a=JSON.parse(t);return Array.isArray(a)?a:[a]}catch{}
  const out=[]; for(const line of t.split(/\r?\n/)){const s=line.trim();if(!s)continue;try{out.push(JSON.parse(s))}catch{}}
  if(!out.length && t) throw new Error('AdMob returned an unrecognized streaming report format.'); return out;
}
export async function testAdmob(env){
  const account=String(env.ADMOB_ACCOUNT_ID||'').trim(); if(!/^accounts\/[A-Za-z0-9_-]+$/.test(account)) throw new Error('Set ADMOB_ACCOUNT_ID as an account resource (accounts/pub-...) in Cloudflare secrets.');
  const token=await admobToken(env);
  const b=await googleFetch('https://admob.googleapis.com/v1/'+account,token);
  return {ok:true,provider:'AdMob',account:b.name||account,displayName:b.publisherId||'',checkedAt:new Date().toISOString(),note:'AdMob account endpoint returned successfully.'};
}
export async function admobReport(env,period='today',extra={}){
  const account=String(env.ADMOB_ACCOUNT_ID||'').trim(); if(!/^accounts\/[A-Za-z0-9_-]+$/.test(account)) throw new Error('ADMOB_ACCOUNT_ID must be an AdMob resource name such as accounts/pub-1234567890123456.');
  const token=await admobToken(env); const range=reportDateRange(['today','7d','month'].includes(period)?period:'today');
  const currency=String(extra.currency||'USD').toUpperCase(); if(!/^[A-Z]{3}$/.test(currency)) throw new Error('Report currency must be a three-letter code.');
  const reportSpec={dateRange:{startDate:dateObj(range.startDate),endDate:dateObj(range.endDate)},timeZone:range.timezone,localizationSettings:{currencyCode:currency,languageCode:'en-US'},dimensions:['DATE','COUNTRY','AD_UNIT'],metrics:['ESTIMATED_EARNINGS','IMPRESSIONS','AD_REQUESTS','MATCHED_REQUESTS','CLICKS','IMPRESSION_CTR','MATCH_RATE','IMPRESSION_RPM','SHOW_RATE'],maxReportRows:5000};
  const r=await fetch('https://admob.googleapis.com/v1/'+account+'/networkReport:generate',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({reportSpec})});
  const text=await r.text(); if(!r.ok){let b={};try{b=JSON.parse(text)}catch{};throw new Error(clean((((b.error||{}).message)||('AdMob report returned HTTP '+r.status))))}
  const parts=parseAdmobStream(text); const header=parts.find(x=>x.header)?.header||null, footer=parts.find(x=>x.footer)?.footer||null, rows=parts.filter(x=>x.row).map(x=>x.row);
  return {provider:'AdMob',period,range:{start:range.startDate,end:range.endDate,timezone:range.timezone},currency:(header&&header.localizationSettings&&header.localizationSettings.currencyCode)||reportSpec.localizationSettings.currencyCode,earningsType:'estimated',rows,footer,fetchedAt:new Date().toISOString(),freshnessNote:'Estimated earnings may be adjusted and are not finalized payout amounts.'};
}
