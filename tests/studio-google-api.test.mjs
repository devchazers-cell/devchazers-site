import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
const bytesToBase64=b=>Buffer.from(b).toString('base64');
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const pkcs8=await crypto.subtle.exportKey('pkcs8',pair.privateKey);
const pem='-----BEGIN PRIVATE KEY-----\n'+bytesToBase64(pkcs8).match(/.{1,64}/g).join('\n')+'\n-----END PRIVATE KEY-----';
const calls=[];
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json'}});
globalThis.fetch=async(input,init={})=>{
 const url=String(input);calls.push({url,init});
 if(url==='https://oauth2.googleapis.com/token')return json({access_token:'test-access-token',expires_in:3600});
 if(url.endsWith('/crashRateMetricSet'))return json({freshnessInfo:{freshness:[{aggregationPeriod:'DAILY'}]}});
 if(url.endsWith('/crashRateMetricSet:query')||url.endsWith('/anrRateMetricSet:query'))return json({rows:[{dimensions:[{dimension:'date',stringValue:'2026-12-17'}],metrics:[{metric:url.includes('crash')?'crashRate':'anrRate',decimalValue:'0.01'}]}]});
 if(url.includes('/applications/com.example.game/reviews?'))return json({reviews:[{reviewId:'r1',authorName:'Reviewer',comments:[{userComment:{text:'Solid game',starRating:5}}]}]});
 if(url==='https://admob.googleapis.com/v1/accounts/pub-1234567890123456')return json({name:'accounts/pub-1234567890123456',publisherId:'pub-1234567890123456'});
 if(url.endsWith('/networkReport:generate'))return new Response([
   JSON.stringify({header:{localizationSettings:{currencyCode:'USD'}}}),
   JSON.stringify({row:{dimensionValues:{DATE:{value:'20261217'},COUNTRY:{value:'PK'}},metricValues:{ESTIMATED_EARNINGS:{microsValue:'1500000'},IMPRESSIONS:{integerValue:'100'},AD_REQUESTS:{integerValue:'120'},MATCHED_REQUESTS:{integerValue:'110'},CLICKS:{integerValue:'2'},IMPRESSION_CTR:{doubleValue:0.02},MATCH_RATE:{doubleValue:0.9167},IMPRESSION_RPM:{microsValue:'15000'}}}}),
   JSON.stringify({footer:{matchingRowCount:1}})
 ].join('\n'),{headers:{'content-type':'application/json'}});
 return json({error:{message:'unmocked '+url}},404);
};
const data=await import('../functions/api/hq/_studio_data.js');
const playEnv={GOOGLE_PLAY_SERVICE_ACCOUNT_EMAIL:'service@example.test',GOOGLE_PLAY_PRIVATE_KEY:pem,GOOGLE_PLAY_PACKAGE_NAME:'com.example.game'};
const admobEnv={ADMOB_CLIENT_ID:'client-id-test',ADMOB_CLIENT_SECRET:'client-secret-test',ADMOB_REFRESH_TOKEN:'refresh-token-test',ADMOB_ACCOUNT_ID:'accounts/pub-1234567890123456'};

test('Play service-account OAuth, vitals queries, and reviews use the intended Google APIs',async()=>{
 calls.length=0;
 const tested=await data.testPlay(playEnv);assert.equal(tested.ok,true);assert.equal(tested.packageName,'com.example.game');
 assert.ok(calls.some(c=>c.url==='https://oauth2.googleapis.com/token'));
 assert.ok(calls.some(c=>c.url==='https://playdeveloperreporting.googleapis.com/v1beta1/apps/com.example.game/crashRateMetricSet'));
 const vitals=await data.playReport(playEnv,3);assert.equal(vitals.crashRate.available,true);assert.equal(vitals.anrRate.available,true);assert.equal(vitals.acquisitions.available,false);
 const query=calls.find(c=>c.url.endsWith('/crashRateMetricSet:query'));assert.equal(JSON.parse(query.init.body).timelineSpec.aggregationPeriod,'DAILY');
 const reviews=await data.playReviews(playEnv,10);assert.equal(reviews.reviewCount,1);assert.match(reviews.note,/not an aggregate/);
 assert.ok(calls.some(c=>c.url.startsWith('https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.example.game/reviews?')));
});

test('AdMob test and network report use account resource, supported timezone, and report metrics',async()=>{
 calls.length=0;
 const tested=await data.testAdmob(admobEnv);assert.equal(tested.ok,true);
 assert.ok(calls.some(c=>c.url==='https://admob.googleapis.com/v1/accounts/pub-1234567890123456'));
 const report=await data.admobReport(admobEnv,'today',{currency:'USD'});assert.equal(report.earningsType,'estimated');assert.equal(report.rows.length,1);assert.equal(report.currency,'USD');
 const req=calls.find(c=>c.url.endsWith('/networkReport:generate'));const spec=JSON.parse(req.init.body).reportSpec;
 assert.equal(spec.timeZone,'America/Los_Angeles');assert.ok(spec.metrics.includes('MATCH_RATE'));assert.ok(spec.metrics.includes('IMPRESSION_RPM'));assert.ok(spec.metrics.includes('IMPRESSION_CTR'));
 assert.equal(report.rows[0].dimensionValues.COUNTRY.value,'PK');
});
