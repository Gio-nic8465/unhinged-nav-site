const SIGNUP_ORIGINS=new Set(["https://unhingednav.com","https://www.unhingednav.com","https://unhinged-nav.gnicola8465.chatgpt.site","https://gio-nic8465.github.io"]);
const DELETE_ORIGINS=new Set(["https://unhingednav.com","https://www.unhingednav.com"]);
const MAX_SIGNUP=12000,MAX_DELETE=1024,LIMIT=10,WINDOW=3600000;
const headers=origin=>({... (origin?{"Access-Control-Allow-Origin":origin}:{}), "Access-Control-Allow-Headers":"content-type","Access-Control-Allow-Methods":"POST,OPTIONS","Vary":"Origin","Cache-Control":"no-store"});
const reply=(status,origin,body,extra={})=>new Response(body===null?null:JSON.stringify(body),{status,headers:{...headers(origin),...(body===null?{}:{"Content-Type":"application/json"}),...extra}});
async function readBody(req,max){const n=Number(req.headers.get("Content-Length")||0);if(n>max)return {error:413};const b=new Uint8Array(await req.arrayBuffer());if(!b.length)return {error:400};if(b.length>max)return {error:413};try{return {body:JSON.parse(new TextDecoder().decode(b))};}catch{return {error:400};}}
const trim=(v,n)=>typeof v==="string"?v.trim().slice(0,n):null;
const day=()=>new Date().toISOString().slice(0,10);
const esc=s=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
async function signup(req,env,origin){
 const parsed=await readBody(req,MAX_SIGNUP);if(parsed.error)return reply(parsed.error,origin,{ok:false,error:parsed.error===413?"payload_too_large":"invalid_json"});
 const b=parsed.body;if(!b||typeof b!=="object"||Array.isArray(b))return reply(400,origin,{ok:false,error:"invalid_json"});
 if(typeof b.website==="string"&&b.website.trim())return reply(200,origin,{ok:true});
 const ip=req.headers.get("CF-Connecting-IP")||req.headers.get("X-Forwarded-For")?.split(",")[0]?.trim()||req.headers.get("X-Real-IP")||"";
 if(ip){const ipHash=await (async()=>{const x=await crypto.subtle.digest("SHA-256",new TextEncoder().encode((env.IP_HASH_SALT||"unhinged-beta")+":"+ip));return [...new Uint8Array(x)].map(v=>v.toString(16).padStart(2,"0")).join("");})();
 const now=new Date(),expired=new Date(now.getTime()-WINDOW).toISOString();
 const row=await env.DB.prepare(`INSERT INTO beta_signup_rate_limits(ip_hash,window_start,request_count,updated_at) VALUES(?,?,1,?) ON CONFLICT(ip_hash) DO UPDATE SET window_start=CASE WHEN window_start<=? THEN excluded.window_start ELSE window_start END,request_count=CASE WHEN window_start<=? THEN 1 ELSE request_count+1 END,updated_at=excluded.updated_at WHERE window_start<=? OR request_count<? RETURNING request_count`).bind(ipHash,now.toISOString(),now.toISOString(),expired,expired,expired,LIMIT).first();
 if(!row){const current=await env.DB.prepare("SELECT window_start FROM beta_signup_rate_limits WHERE ip_hash=?").bind(ipHash).first();const started=Date.parse(current?.window_start||"");const retrySeconds=Number.isFinite(started)?Math.max(1,Math.ceil((WINDOW-(now.getTime()-started))/1000)):3600;return reply(429,origin,{ok:false,error:"too_many_requests"},{"Retry-After":String(retrySeconds)});}}
 const name=trim(b.name,101),email=(trim(b.email,255)||"").toLowerCase(),raw=(trim(b.phone_type??b.phoneType,20)||"").toLowerCase(),phone=raw==="ios"?"iphone":raw,country=trim(b.country,101);
 const consent=b.email_consent===true||b.emailConsent===true||b.emailConsent==="yes";
 if(!name||name.length>100)return reply(400,origin,{ok:false,error:"invalid_name"});
 if(!email||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return reply(400,origin,{ok:false,error:"invalid_email"});
 if(!["android","iphone"].includes(phone))return reply(400,origin,{ok:false,error:"invalid_phone_type"});
 if(!country||country.length<2||country.length>100)return reply(400,origin,{ok:false,error:"invalid_country"});
 if(!consent)return reply(400,origin,{ok:false,error:"consent_required"});
 const id=crypto.randomUUID(),now=new Date().toISOString(),campaign=trim(b.campaign,120),us=trim(b.utm_source,120),um=trim(b.utm_medium,120),uc=trim(b.utm_campaign,120),landing=trim(b.landing_url,500),referrer=trim(b.referrer_url,500);
 try{await env.DB.prepare("INSERT INTO beta_signups(id,name,email,phone_type,country,status,source,campaign,utm_source,utm_medium,utm_campaign,email_consent,consented_at,landing_url,referrer_url) VALUES(?,?,?,?,?,'new','website',?,?,?,?,1,?,?,?)").bind(id,name,email,phone,country,campaign,us,um,uc,now,landing,referrer).run();}
 catch(e){if(String(e?.message||"").toLowerCase().includes("unique"))return reply(200,origin,{ok:true,duplicate:true});console.error("beta signup insert failed");return reply(500,origin,{ok:false,error:"signup_failed"});}
 let sent=false;if(env.RESEND_API_KEY){try{const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:"Unhinged Nav <notifications@unhingednav.com>",to:["beta@unhingednav.com"],reply_to:email,subject:"New Unhinged Nav beta signup: "+(phone==="android"?"Android":"iPhone"),text:["A new tester joined the Unhinged Nav beta list.","",`Name: ${name}`,`Email: ${email}`,`Phone type: ${phone}`,`Country: ${country}`,`Campaign: ${campaign||"—"}`,`Submitted: ${now}`].join("\n"),html:`<h2>New Unhinged Nav beta signup</h2><p><strong>Name:</strong> ${esc(name)}</p><p><strong>Email:</strong> ${esc(email)}</p><p><strong>Phone type:</strong> ${esc(phone)}</p><p><strong>Country:</strong> ${esc(country)}</p><p><strong>Campaign:</strong> ${esc(campaign||"—")}</p><p><strong>Submitted:</strong> ${now}</p>`})});sent=r.ok;if(sent)await env.DB.prepare("UPDATE beta_signups SET backup_emailed_at=? WHERE id=?").bind(new Date().toISOString(),id).run();else console.error("Resend notification failed",r.status);}catch{console.error("Resend notification exception");}}
 else console.error("RESEND_API_KEY missing; signup saved without notification");
 return reply(201,origin,{ok:true,duplicate:false,notification_sent:sent});
}
async function deletion(req,env,origin){
 const parsed=await readBody(req,MAX_DELETE);
 if(parsed.error)return reply(parsed.error===413?413:400,origin,{error:parsed.error===413?"invalid_request":"Request could not be processed. Please try again."});
 const b=parsed.body;
 if(!b||typeof b!=="object"||Array.isArray(b)||b.confirm!==true)return reply(400,origin,{error:"Confirm that you are requesting account and data deletion."});
 const email=(trim(b.email,254)||"").trim().toLowerCase();
 if(!email||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return reply(400,origin,{error:"Enter a valid email address."});
 try{
  const requestedOn=day();
  const saved=await env.DB.prepare("INSERT INTO beta_deletion_requests(id,email,user_id,identity_verified,status,requested_on) SELECT ?,?,?,?, 'pending',? WHERE EXISTS(SELECT 1 FROM beta_deletion_requests WHERE email=? AND requested_on=?) OR (SELECT COUNT(*) FROM beta_deletion_requests WHERE requested_on=?)<200 ON CONFLICT(email,requested_on) DO UPDATE SET email=excluded.email RETURNING id")
   .bind(crypto.randomUUID(),email,null,0,requestedOn,email,requestedOn,requestedOn).first();
  if(!saved)return reply(503,origin,{error:"Request could not be saved. Please try again later."});
  return reply(202,origin,{accepted:true,message:"Your deletion request has been received. We will verify account and trip ownership before deleting data. This receipt does not mean deletion is complete."});
 }catch{return reply(503,origin,{error:"Request could not be saved. Please try again later."});}
}
export async function handleRequest(req,env){const origin=req.headers.get("Origin"),path=new URL(req.url).pathname.replace(/\/$/,"");const allowed=path==="/beta-signup"?SIGNUP_ORIGINS:path==="/account-deletion-request"?DELETE_ORIGINS:new Set([...SIGNUP_ORIGINS,...DELETE_ORIGINS]);if(origin&&!allowed.has(origin))return reply(403,undefined,{ok:false,error:path==="/beta-signup"?"origin_not_allowed":"unavailable"});if(req.method==="OPTIONS")return reply(204,path==="/beta-signup"?(origin||"https://unhingednav.com"):origin,null);if(req.method!=="POST")return reply(405,path==="/beta-signup"?(origin||"https://unhingednav.com"):origin,{ok:false,error:"method_not_allowed"});try{if(path==="/beta-signup")return await signup(req,env,origin||"https://unhingednav.com");if(path==="/account-deletion-request")return await deletion(req,env,origin);return reply(404,origin,{ok:false,error:"not_found"});}catch{return reply(503,origin,{ok:false,error:"unavailable"});}}
export default {fetch:handleRequest};
