export const kinds = ["Decision","Guide","Incident","Note"] as const;
export type Kind = typeof kinds[number];
export type Code = { path:string, snippet:string };
export type Memory = { id:string, title:string, body:string, kind:Kind, collection:string, tags:string, refs:Code[], author:string, time:number, rev:number, demo?:boolean };
export type Folder = {id:string,name:string,color:string,rev:number};
export type Preferences = {name:string,stars:string[],hide:boolean,rev:number};
export type Workspace = {memories:Memory[],folders:Folder[],prefs:Preferences};
export const colors = ["#ac91ff","#60b8ff","#46d2b3","#f6b45e","#ee8cba","#9fc95b"];
export const initialFolders:Folder[]=["Backend","Frontend","Infrastructure","Data & AI","Product"].map((name,i)=>({name,id:"f"+i,color:colors[i],rev:0}));
export function samples(now:number):Memory[] {
 const result:Memory[]=[];
 const ref=(path:string,snippet:string)=>({path,snippet});
 function put(hours:number,author:string,kind:Kind,index:number,title:string,body:string,tags:string,...refs:Code[]){
  result.push({id:"s"+result.length,title,kind,body,collection:"f"+index,tags,refs,author,time:now-hours*3600000,rev:0,demo:true});
 }
 put(2,"Maya Chen","Decision",0,"Redis for session storage","Redis reduced Postgres writes and gave sessions a built-in expiration time.\n\nA sliding 24-hour TTL keeps active sessions alive without a cleanup job. The API refreshes the TTL after each successful session lookup. Keep account and billing data in Postgres.","redis, sessions, auth",ref("core-api/src/auth/session.ts#L42-L45",`export async function saveSession(id, data) {
  const key = 'session:' + id;
  await redis.set(key, JSON.stringify(data), { EX: 86400 });
}`),ref("core-api/src/auth/lookup.ts#L12-L15",`export async function readSession(id) {
  const key = 'session:' + id;
  return redis.getEx(key, { EX: 86400 });
}`));
 put(5,"Alex Rivera","Guide",2,"Local dev environment","Set up the API, database, and worker services with Docker Compose.\n\n1. Copy .env.example to .env.local and set your local credentials.\n2. Run docker compose up -d db redis.\n3. Run npm run migrate, then docker compose up api worker.\n4. Visit /health and confirm that all dependencies report ready.","onboarding, docker",ref("platform/docker-compose.yml#L1-L5",`services:
  db:
    image: postgres:16
  redis:
    image: redis:7`));
 put(23,"Sam Taylor","Incident",0,"Webhook retry storm","Retries flooded the queue when a partner service went offline.\n\nWe capped retries at five attempts and added exponential backoff with jitter. If the queue starts growing again, check partner latency and the age of the oldest message before increasing worker count.","webhooks, queue, retries",ref("core-api/jobs/webhooks.ts#L88-L91",`const delay = Math.min(60000, 1000 * 2 ** attempt);
if (attempt < 5) {
  await queue.retry(job, delay + Math.random() * 500);
}`));
 put(26,"Nina Patel","Note",1,"Design token conventions","Use semantic colors so components adapt to light and dark themes.\n\nReserve palette values for the theme definitions. Reference the surface, text, and border roles in components. Include a screenshot of both modes in the review.","design system, css",ref("web/styles/tokens.css#L12-L15",`:root {
  --surface: var(--slate-50);
  --text: var(--slate-950);
}`));
 put(48,"Jordan Lee","Decision",3,"Embedding model choice","A smaller model cut retrieval time and indexing costs.\n\nThe larger model improved recall slightly on long queries but doubled median latency. Revisit this choice when we add multilingual documents. Reindex the corpus when changing dimensions.","embeddings, search",ref("search/pipeline/embeddings.py#L21-L23",`def embed(texts):
    vectors = encoder.encode(texts, normalize_embeddings=True)
    return vectors.tolist()`));
 put(73,"Maya Chen","Guide",2,"Deploying to production","Promote a staging build, verify its health, and roll back a release.\n\nConfirm the staged image digest with the reviewer. Trigger the release workflow for that digest. Watch error rate and p95 latency for ten minutes. If either exceeds its target, redeploy the previous digest.","deployment, release",ref("platform/.github/workflows/deploy.yml#L32-L34",`- name: Verify rollout
  run: |
    kubectl rollout status deployment/api --timeout=5m`),ref("platform/scripts/rollback.sh#L1-L3",`#!/bin/sh
set -eu
kubectl rollout undo deployment/api`));
 put(96,"Alex Rivera","Decision",1,"Server state in React","TanStack Query owns server data. Keep component state for transient interactions such as an open drawer.\n\nInvalidate only the affected query keys on mutation, so unrelated data stays warm.","react, cache",ref("web/src/queries.ts#L5-L7",`export const teamKey = (id: string) => ['teams', id];
export const invalidate = (id: string) =>
  client.invalidateQueries({ queryKey: teamKey(id) });`));
 put(120,"Nina Patel","Note",4,"Beta feedback checklist","Collect the workflow, expected outcome, and actual result in each beta report.\n\nAdd a reproducible example where possible. Confirm consent before sharing a recording with the team.","beta, research");
 put(146,"Sam Taylor","Guide",0,"Debugging expired sessions","Check the remaining TTL before tracing a sign-in failure through the API.\n\nAn absent key indicates an expired session or an eviction. Compare the eviction count with the normal rate before changing any timeouts.","auth, redis",result[0].refs[1]);
 put(168,"Jordan Lee","Incident",3,"Stale search index","A stalled event consumer left recent documents out of the search results.\n\nWe resumed the consumer from the last checkpoint and added a freshness alert.","search, indexing",ref("search/pipeline/indexer.py#L31-L33",`for event in stream:
    index.upsert(event.document)
    stream.commit(event.offset)`));
 put(195,"Maya Chen","Decision",4,"Feature flag lifecycle","Every temporary flag needs an owner and a removal date before launch.\n\nReview stale flags during sprint planning and remove both code paths and configuration when retiring a flag.","feature flags, launch");
 put(220,"Alex Rivera","Note",1,"Keyboard navigation","Restore focus to the trigger when a dialog closes, including when dismissed with Escape.","accessibility, keyboard",ref("web/src/dialog.tsx#L10-L12",`function restoreFocus() {
  trigger.current?.focus();
}`));
 return result;
}
export function initial(now:number,name:string):Workspace {
 return {memories:samples(now),folders:initialFolders,prefs:{name,stars:["s0","s4"],hide:false,rev:0}}
}
