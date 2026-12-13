import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import worker from '../.vercel/output/functions/site.func/worker.mjs';
const base='https://test.example';
let verified=false;
const sent=[];
globalThis.fetch=async (url,init)=>{
 const data=JSON.parse(init.body);
 const action=url.split('accounts:')[1].split('?')[0];
 if(action==='lookup') return Response.json({users:[{localId:'student',email:'test@example.com',emailVerified:verified}]});
 if(action==='sendOobCode')sent.push(data.requestType);
 if(action==='signInWithPassword' && data.password==='incorrect')return Response.json({error:{message:'INVALID_LOGIN_CREDENTIALS'}},{status:400});
 return Response.json({idToken:'mock-token'});
};
const call=(path,body,cookie='')=>worker.fetch(new Request(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',Origin:base,Cookie:cookie},body:body?JSON.stringify(body):undefined}),{FIREBASE_API_KEY:'test'});
const password='/api/auth/password/';
const user={name:'Demo',email:'test@example.com',password:'mock-only'};
const reg=await call(password+'register',user);
assert.equal(reg.status,200);assert(!reg.headers.has('set-cookie'));
assert.equal((await call(password+'login',user)).status,403);
await call(password+'resend',user);
await call(password+'forgot',{email:user.email});
assert.deepEqual(sent,['VERIFY_EMAIL','VERIFY_EMAIL','PASSWORD_RESET']);
verified=true;
assert.equal((await call(password+'login',{...user,password:'incorrect'})).status,401);
const login=await call(password+'login',user);
const cookie=login.headers.get('set-cookie');
assert.match(cookie,/HttpOnly/);
const session='/api/learning/session';
assert.equal((await (await call(session)).json()).viewer,null);
assert.equal((await (await call(session,null,cookie)).json()).viewer.id,'student');
const files=readdirSync('.client.local/assets').filter(n=>n.endsWith('.mp4')||/^email-Lesson-.*js$/.test(n));
assert.equal(files.length,3);
for(const f of files){
 assert.equal((await call('/assets/'+f)).status,401);
 assert.equal((await call('/assets/'+f,null,cookie)).status,200);
}
assert.match((await call('/api/auth/email/sign-out',{},cookie)).headers.get('set-cookie'),/Max-Age=0/);
console.log('Passed: verification, login, resend, reset, session, gated lessons and videos, sign-out (mock Firebase)');
