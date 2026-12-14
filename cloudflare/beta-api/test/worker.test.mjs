import test from "node:test";
import assert from "node:assert/strict";
import {handleRequest} from "../src/index.mjs";
const origin="https://unhingednav.com";
function envMock(){const calls=[];return {calls,DB:{prepare(sql){return {bind(...values){return {async run(){calls.push({sql,values});return {success:true};},async first(){calls.push({sql,values});return {request_count:1};}};}};}}};}
function req(path,body,extra={}){return new Request("https://worker.test"+path,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json",...extra},body:JSON.stringify(body)});}
test("blocks unapproved origins",async()=>{const e=envMock();assert.equal((await handleRequest(req("/beta-signup",{}, {Origin:"https://evil.example"}),e)).status,403);assert.equal(e.calls.length,0);});
test("answers CORS preflight",async()=>{const r=await handleRequest(new Request("https://worker.test/beta-signup",{method:"OPTIONS",headers:{Origin:origin}}),envMock());assert.equal(r.status,204);});
test("rejects unknown route",async()=>assert.equal((await handleRequest(req("/unknown",{}),envMock())).status,404));
test("requires signup consent",async()=>{const e=envMock();const r=await handleRequest(req("/beta-signup",{name:"Tester",email:"test@example.com",phone_type:"android",country:"US"}),e);assert.equal(r.status,400);assert.equal(e.calls.length,0);});
test("stores a valid signup",async()=>{const e=envMock();const r=await handleRequest(req("/beta-signup",{name:"Tester",email:"test@example.com",phone_type:"android",country:"US",email_consent:true}),e);assert.equal(r.status,201);assert.equal(e.calls.length,1);assert.match(e.calls[0].sql,/INSERT INTO beta_signups/);});
test("requires explicit deletion confirmation",async()=>{const e=envMock();assert.equal((await handleRequest(req("/account-deletion-request",{email:"test@example.com",confirm:false}),e)).status,400);assert.equal(e.calls.length,0);});
test("stores public deletion receipt",async()=>{const e=envMock();const r=await handleRequest(req("/account-deletion-request",{email:"test@example.com",confirm:true}),e);assert.equal(r.status,202);assert.equal(e.calls.length,1);});
