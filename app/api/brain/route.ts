import {getChatGPTUser} from "../../chatgpt-auth";
import {getDb} from "../../../db";
import {records} from "../../../db/schema";
import {eq, and, like, or} from "drizzle-orm";
import {z} from "zod";
import {initial,kinds} from "../../data";
export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const error=(message:string,status=400)=>reply({error:message},status);
async function identity() {
 const user=await getChatGPTUser();
 if(user)return {id:user.userId,name:(user.fullName||user.email.split('@')[0]).slice(0,64)};
 if(process.env.NODE_ENV==="development")return {id:"local",name:"Alex Morgan"};
 return null;
}
const id=z.string().regex(/^[a-z0-9-]{1,50}$/i);
const rev=z.number().int().nonnegative();
const name=z.string().trim().min(1).max(64);
const code=z.object({path:z.string().trim().min(1).max(1500).refine(s=>!s.includes("://")||/^https:\/\/[^\s/]+\//i.test(s)),snippet:z.string().max(12000)});
const action=z.discriminatedUnion("type",[
 z.object({type:z.literal("memory"),id,rev,title:z.string().trim().min(1).max(160),body:z.string().trim().min(1).max(30000),kind:z.enum(kinds),collection:id,tags:z.string().max(400),refs:z.array(code).max(8)}),
 z.object({type:z.literal("delete"),id,rev}),
 z.object({type:z.literal("folder"),id,rev,name,color:z.string().regex(/^#[a-f0-9]{6}$/i)}),
 z.object({type:z.literal("prefs"),rev,name,stars:z.array(id).max(2000),hide:z.boolean()})
]);
export async function GET(){
 const user=await identity(); if(!user)return error("Sign in to load this workspace.",401);
 const db=getDb();
 const now=Date.now();
 const prefKey="user:"+user.id;
 const rows=await db.select({key:records.key,value:records.value,revision:records.revision}).from(records).where(or(like(records.key,"memory:%"),like(records.key,"folder:%"),eq(records.key,prefKey),eq(records.key,"start")));
 let start=Number(rows.find(r=>r.key==="start")?.value);
 if(!start){
   await db.insert(records).values({key:"start",value:String(now),editor:user.id,changed:now}).onConflictDoNothing();
   start=now;
 }
 const data=initial(start,user.name);
 for(const row of rows){
  if(row.key==="start")continue;
  const value=JSON.parse(row.value), entry={...value,rev:row.revision};
  if(row.key===prefKey)data.prefs=entry;
  else if(row.key.startsWith("folder:")){
   const i=data.folders.findIndex(f=>f.id===entry.id);
   if(i<0)data.folders.push(entry);else data.folders[i]=entry;
  }else{
   data.memories=data.memories.filter(m=>m.id!==row.key.slice(7));
   if(value)data.memories.push(entry);
  }
 }
 return reply(data);
}
export async function POST(request:Request){
 const user=await identity();if(!user)return error("Sign in before saving.",401);
 if(!request.headers.get("content-type")?.startsWith("application/json")||request.headers.get("sec-fetch-site")==="cross-site")return error("Invalid request",403);
 const parsed=action.safeParse(await request.json().catch(()=>null));if(!parsed.success)return error("Check all fields and use HTTPS for links.");
 const item=parsed.data;
 const db=getDb(), now=Date.now(), prefKey="user:"+user.id;
 const key=item.type==="prefs"?prefKey:(item.type==="folder"?"folder:":"memory:")+item.id;
 const [prev]=await db.select().from(records).where(eq(records.key,key));
 const conflict=()=>error("This changed in another session. Reopen it to see the latest version.",409);
 if((prev?.revision??0)!==item.rev)return conflict();
 let saved:unknown=item;
 if(item.type==="delete")saved=null;
 if(item.type==="memory"){
  const [prefs]=await db.select().from(records).where(eq(records.key,prefKey));
  const author=prev?JSON.parse(prev.value)?.author:null;
  saved={...item,author:author||(prefs&&JSON.parse(prefs.value).name)||user.name,time:now};
 }
 const value=JSON.stringify(saved);
 if(new TextEncoder().encode(value).length>200000)return error("Shorten the entry or use a link for longer code.");
 const change={value,editor:user.id,changed:now,revision:item.rev+1};
 const updated=prev?await db.update(records).set(change).where(and(eq(records.key,key),eq(records.revision,item.rev))).returning({key:records.key}):await db.insert(records).values({key,...change}).onConflictDoNothing().returning({key:records.key});
 if(!updated.length)return conflict();
 return reply({entry:{...(saved||{}),rev:change.revision}});
}
