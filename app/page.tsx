"use client";
import React,{useEffect,useRef,useState} from "react";
import {Layers,Star,CodeXml,Folder as FolderIcon,Plus,Settings,ChevronDown,Search,SlidersHorizontal,ArrowDownWideNarrow,LayoutGrid,List,BookOpen,GitFork,FileText,TriangleAlert,Check,X,Copy,ExternalLink,Trash2,Pencil,Menu,Link2,Download,Ellipsis,PanelLeft,ChevronRight,RotateCw,Hash} from "lucide-react";
import Wave from "./Wave";
import {kinds,colors,initial,type Workspace,type Folder,type Code,type Memory,type Kind,type Preferences} from "./data";

const icons={Decision:GitFork,Guide:BookOpen,Incident:TriangleAlert,Note:FileText};
const nav=[["all","All memories",Layers],["stars","Starred",Star],["code","Code references",CodeXml]] as const;
const orders=["Most recent","Oldest first","Title A–Z"];
const plural=(n:number,s:string,end="s")=>n+" "+s+(n===1?"":end);
const pathOnly=(s:string)=>s.replace(/(?:#L|:)\d+(?:[-:]L?\d+)?$/i,"").split("?")[0];
const lines=(s:string)=>s.match(/(?:#L|:)(\d+)(?:[-:]L?(\d+))?$/i);
const short=(s:string)=>{const m=lines(s);return (pathOnly(s).split("/").pop()||s)+(m?":"+m[1]+(m[2]?"–"+m[2]:""):"")};
const fileKey=(s:string)=>pathOnly(s);
const ago=(time:number,now:number)=>{
 const m=Math.floor((now-time)/60000);
 return m<1?"Just now":m<60?m+"m ago":m<1440?Math.floor(m/60)+"h ago":m<43200?Math.floor(m/1440)+"d ago":new Date(time).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
};
function Avatar({name}:{name:string}){
 const index=["Maya Chen","Alex Rivera","Sam Taylor","Nina Patel","Jordan Lee"].indexOf(name);
 return <span className={"avatar a"+index} aria-hidden>{name.split(/\s+/).slice(0,2).map(s=>s[0]).join("").toUpperCase()}</span>
}
function Type({kind}:{kind:Kind}){
 const Icon=icons[kind];return <span className={"kind "+kind}><Icon size={16}/>{kind}</span>
}
function Modal({close,children,wide=false}:{close:()=>void,children:React.ReactNode,wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=ref.current!; d.showModal();return ()=>d.close()},[]);
 return <dialog className={wide?"wide":""} aria-labelledby="heading" ref={ref} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}><div className="sheet">{children}</div></dialog>
}
function DHeader({children,close}:{children:React.ReactNode,close:()=>void}){
 return <header><h2 id="heading">{children}</h2><button className="icon" type="button" aria-label="Close" onClick={close}><X/></button></header>
}

function Source({source,copy}:{source:Code,copy:(s:string)=>void}){
 const {path,snippet}=source, from=+(lines(path)?.[1]||1);
 return <div className="source">
  <div className="row"><CodeXml size={18}/><span>{path}</span>
  <button type="button" className="icon" title="Copy reference" onClick={()=>copy(path)}><Copy size={16}/></button>
  {/^https:\/\//i.test(path)&&<a href={path} target="_blank" rel="noreferrer" className="icon" title="Open source"><ExternalLink size={17}/></a>}</div>
  {snippet&&<pre>{snippet.split("\n").map((line,i)=><div key={i}><span>{i+from}</span>{line}</div>)}</pre>}</div>
}
type Mode="view"|"edit"|"delete"|"folder"|"settings"|"source"|"";
export default function Brain(){
 const [data,setData]=useState<Workspace>(()=>initial(0,"You"));
 const [ready,setReady]=useState(false),[now,setNow]=useState(0);
 const [view,setView]=useState("all"),[query,setQuery]=useState(""),[types,setTypes]=useState<Kind[]>([]),[linked,setLinked]=useState(false),[sort,setSort]=useState(0),[list,setList]=useState(false);
 const [menu,setMenu]=useState(""),[mobile,setMobile]=useState(false),[compact,setCompact]=useState(false);
 const [mode,setMode]=useState<Mode>(""),[draft,setDraft]=useState<Memory>(),[folder,setFolder]=useState<Folder>(),[profile,setProfile]=useState<Preferences>(),[file,setFile]=useState("");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[loadError,setLoadError]=useState(""),[notice,setNotice]=useState("");
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const input=useRef<HTMLInputElement>(null);
 const {memories,folders,prefs}=data;
 const show=(s:string)=>{setNotice(s);clearTimeout(timer.current);timer.current=setTimeout(()=>setNotice(""),2200)};
 function open(m:Mode){setError("");setMode(m);setMenu("");setMobile(false)}
 function close(){if(busy)return;open("");if(location.hash)history.replaceState(null,"",location.pathname)}
 function byHash(d:Workspace){
  const key=location.hash.slice(1);if(!key)return;
  const m=d.memories.find(m=>m.id===key);
  if(m){setDraft(m);open("view")}else show("Memory no longer available");
 }
 async function load(first=false){
  if(first)setLoadError("");
  try{
   const res=await fetch("/api/brain",{cache:"no-store"});
   if(!res.ok)throw new Error(res.status===401?"Sign in to open this workspace.":"Couldn’t load the workspace.");
   const d:Workspace=await res.json();setData(d);setNow(Date.now());setReady(true);setLoadError("");
   if(first)byHash(d)
  }catch(e){setLoadError(e instanceof Error?e.message:"Workspace unavailable.")}
 }
 useEffect(()=>{
  load(true);setList(localStorage.getItem("brain-layout")==="list");
  const update=setInterval(()=>setNow(Date.now()),30000);
  function click(e:MouseEvent){if(!(e.target as Element).closest(".popwrap"))setMenu("")}
  document.addEventListener("click",click);
  return ()=>{clearInterval(update);document.removeEventListener("click",click)}
 },[]);
 useEffect(()=>{
  function key(e:KeyboardEvent){
   if(mode)return;
   if(e.key==="Escape"){setMenu("");setMobile(false);if(document.activeElement===input.current)setQuery("")}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();setMobile(false);input.current?.focus();input.current?.select()}
  }
  function refresh(){if(!busy&&!mode)load()}
  function hash(){byHash(data)}
  window.addEventListener("keydown",key);window.addEventListener("focus",refresh);window.addEventListener("hashchange",hash);
  return ()=>{window.removeEventListener("keydown",key);window.removeEventListener("focus",refresh);window.removeEventListener("hashchange",hash)}
 },[mode,busy,data]);
 async function write(type:string,item:Memory|Preferences|Folder){
  if(busy||!ready)return false;
  setBusy(true);setError("");setMenu("");
  try{
   const res=await fetch("/api/brain",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...item,type})});
   const result=await res.json() as {error?:string,entry:Memory & Folder & Preferences};
   if(!res.ok){if(res.status===409)await load();throw new Error(result.error||"Save failed.")}
   const v=result.entry;
   setData(d=>{
    if(type==="prefs")return {...d,prefs:v};
    if(type==="folder")return {...d,folders:[...d.folders.filter(f=>f.id!==v.id),v]};
    const remaining=d.memories.filter(m=>m.id!==(item as Memory).id);
    return {...d,memories:type==="delete"?remaining:[v,...remaining]};
   });
   setNow(Date.now());return true
  }catch(e){const msg=e instanceof Error?e.message:"Couldn’t save changes.";if(mode)setError(msg);else show(msg);return false}
  finally{setBusy(false)}
 }
 function clear(){setQuery("");setTypes([]);setLinked(false)}
 function visit(id:string){setView(id);clear();setMobile(false);setMenu("");window.scrollTo(0,0)}
 function pop(name:string){setMenu(menu===name?"":name)}
 function star(m:Memory){write("prefs",{...prefs,stars:prefs.stars.includes(m.id)?prefs.stars.filter(x=>x!==m.id):[...prefs.stars,m.id]})}
 function starButton(m:Memory){const yes=prefs.stars.includes(m.id);return <button className={"icon star "+(yes?"gold":"")} title={yes?"Remove star":"Star memory"} aria-pressed={yes} disabled={busy} onClick={()=>star(m)}><Star size={18} fill={yes?"currentColor":"none"}/></button>}
 function edit(m?:Memory){
  setDraft(m||{id:crypto.randomUUID(),title:"",body:"",collection:active?.id||folders[0].id,kind:types[0]||"Decision",author:"",tags:"",refs:view==="code"?[{path:"",snippet:""}]:[],time:0,rev:0});
  open("edit")
 }
 function inspect(m:Memory){setDraft(m);open("view")}
 function source(path:string){setFile(fileKey(path));open("source")}
 async function copy(s:string){try{await navigator.clipboard.writeText(s);show("Copied to clipboard")}catch{show("Clipboard unavailable. Select the text to copy.")}setMenu("")}
 function copyContext(m:Memory){
  const snippets=m.refs.map(r=>r.path+(r.snippet?"\n\n"+r.snippet.split("\n").map(line=>"    "+line).join("\n"):""));
  copy(["# "+m.title, [m.kind,folderName(m),m.author].filter(Boolean).join(" · "),m.body,...snippets,location.origin+location.pathname+"#"+m.id].join("\n\n"))
 }
 function share(m:Memory){copy(location.origin+location.pathname+"#"+m.id)}
 function newFolder(f?:Folder){setFolder(f||{id:crypto.randomUUID(),name:"",color:colors[folders.length%colors.length],rev:0});open("folder")}
 function settings(){setProfile(prefs);open("settings")}
 function exportData(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({...data,memories:visible},null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="team-brain.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
 }
 const visible=memories.filter(m=>!prefs.hide||!m.demo);
 const active=folders.find(f=>f.id===view),title=active?.name||nav.find(n=>n[0]===view)?.[1];
 const base=visible.filter(m=>view==="stars"?prefs.stars.includes(m.id):active?m.collection===view:view==="code"?m.refs.length:true);
 const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const matches=(s:string)=>words.every(w=>s.toLowerCase().includes(w));
 const mainText=(m:Memory)=>[m.title,m.body,m.author,m.kind,m.tags,folders.find(f=>f.id===m.collection)?.name].join(" ");
 const textRef=(r:Code)=>[r.path,short(r.path),r.snippet].join(" ");
 const filtered=base.filter(m=>(!types.length||types.includes(m.kind))&&(!linked||m.refs.length)&&matches(mainText(m)+" "+m.refs.map(textRef).join(" "))).sort((a,b)=>sort===2?a.title.localeCompare(b.title):sort===1?a.time-b.time:b.time-a.time);
 const files=new Map<string,Memory[]>();
 for(const m of filtered)for(const r of m.refs){
  if(!matches(mainText(m)+" "+textRef(r)))continue;
  const key=fileKey(r.path),group=files.get(key)||[];
  if(!group.includes(m))files.set(key,[...group,m])
 }
 const count=new Set(base.flatMap(m=>m.refs.map(r=>fileKey(r.path)))).size;
 const filters=types.length+Number(linked);
 const hasQuery=!!(words.length||filters);
 const msg=notice&&<div className="toast" role="status">{notice}</div>;
 const alert=error&&<p className="error" role="alert">{error}</p>;
 const fail=loadError&&<div className="failure">{loadError} <button onClick={()=>load(true)}><RotateCw size={15}/>Retry</button></div>;
 const detail=(m:Memory)=><div className="byline"><Avatar name={m.author}/><span>{m.author}</span><time title={new Date(m.time).toLocaleString()}>{ago(m.time,now)}</time></div>;
 const refChip=(r:Code)=><button title={r.path} className="chip" onClick={()=>source(r.path)}><CodeXml size={15}/><span>{short(r.path)}</span></button>;
 const setLayout=(l:boolean)=>{setList(l);localStorage.setItem("brain-layout",l?"list":"grid")};
 function patch(props:Partial<Memory>){setDraft(d=>d?{...d,...props}:d)}
 function patchRef(i:number,p:Partial<Code>){patch({refs:draft!.refs.map((r,j)=>i===j?{...r,...p}:r)})}
 function folderName(m:Memory){return folders.find(f=>f.id===m.collection)?.name}
 return <div className={"app"+(compact?" compact":"")+(mobile?" mobile":"")}>
 {mobile&&<button className="scrim" aria-label="Dismiss navigation" onClick={()=>setMobile(false)}/>}
 <aside>
  <div className="brand"><img src="/favicon.svg" alt="" width={38} height={38}/><strong>Team Brain</strong><button title="Collapse sidebar" className="icon collapse" onClick={()=>{setCompact(!compact);setMobile(false)}}><PanelLeft size={17}/></button></div>
  <nav aria-label="Workspace">
   <div className="section">Workspace</div>
   {nav.map(([id,name,Icon])=><button title={name} key={id} className={view===id?"selected":""} onClick={()=>visit(id)}><Icon size={19}/><span>{name}</span></button>)}
   <div className="section folders">Collections<button title="New collection" className="icon" disabled={!ready} onClick={()=>newFolder()}><Plus size={18}/></button></div>
   {folders.map(f=><button title={f.name} className={view===f.id?"selected":""} key={f.id} onClick={()=>visit(f.id)}><FolderIcon size={18} color={f.color} fill={f.color+"16"}/><span>{f.name}</span><small>{ready?visible.filter(m=>m.collection===f.id).length:""}</small></button>)}
  </nav>
  <div className="bottom"><button className="setting" title="Settings" disabled={!ready} onClick={settings}><Settings size={19}/><span>Settings</span></button>
   <button className="account" disabled={!ready} onClick={settings} title="Your profile"><Avatar name={prefs.name}/><span><b>{prefs.name}</b><small>Engineering</small></span><ChevronDown size={16}/></button>
  </div>
 </aside>
 <main>
  <div className="mobiletop"><button className="icon" aria-label="Open navigation" onClick={()=>setMobile(true)}><Menu/></button><img src="/favicon.svg" width={29} alt=""/>Team Brain</div>
  <div className="hero"><Wave/><div className="inner heroInner">
   <div className="intro"><div className="title"><h1>{title}</h1>{active&&<button className="icon" title="Rename collection" onClick={()=>newFolder(active)}><Pencil size={17}/></button>}</div>
   <div className="summary">{ready?<>{base.length} {base.length===1?"memory":"memories"}<span>·</span>{plural(count,"code reference")}</>:"Loading workspace…"}</div></div>
   <button className="primary new" onClick={()=>edit()} disabled={!ready}><Plus size={19}/>New memory</button>
  </div></div>
  <div className="inner content">
   <div className="toolbar">
    <div className="search"><Search size={19}/><input type="search" ref={input} placeholder="Search memories, code, or tags…" aria-label="Search memories, code, or tags" value={query} onChange={e=>setQuery(e.target.value)}/>{query?<button className="icon" aria-label="Clear search" onClick={()=>setQuery("")}><X size={17}/></button>:<kbd>⌘ K</kbd>}</div>
    <div className="popwrap"><button aria-expanded={menu==="filter"} className={"control "+(filters?"on":"")} onClick={()=>pop("filter")}><SlidersHorizontal size={17}/>Filters{filters?" ("+filters+")":""}</button>
     {menu==="filter"&&<div className="popup filters"><div className="cap">Memory type</div>{kinds.map(k=><button key={k} onClick={()=>setTypes(types.includes(k)?types.filter(i=>i!==k):[...types,k])}><Type kind={k}/>{types.includes(k)&&<Check/>}</button>)}
     {view!=="code"&&<><hr/><button onClick={()=>setLinked(!linked)}>Has code {linked&&<Check/>}</button></>}
     <hr/><button onClick={()=>{setTypes([]);setLinked(false);setMenu("")}}>Clear filters</button></div>}
    </div>
    <div className="popwrap"><button className="control" aria-expanded={menu==="sort"} onClick={()=>pop("sort")}><ArrowDownWideNarrow size={18}/>{orders[sort]}<ChevronDown size={15}/></button>
     {menu==="sort"&&<div className="popup">{orders.map((s,i)=><button key={s} onClick={()=>{setSort(i);setMenu("")}}>{s}{sort===i&&<Check/>}</button>)}</div>}
    </div>
    <div className="switch">{[LayoutGrid,List].map((Icon,i)=><button key={i} title={i?"List view":"Grid view"} aria-pressed={list===!!i} onClick={()=>setLayout(!!i)}><Icon size={18}/></button>)}</div>
   </div>
   {fail}
   {hasQuery&&<div className="resultLine">{plural(view==="code"?files.size:filtered.length,"result")}<button onClick={clear}>Clear all</button></div>}
   {ready&&<div className={list?"grid list":"grid"}>
   {view==="code"?[...files].sort(([a],[b])=>sort===2?short(a).localeCompare(short(b)):0).map(([path,group])=>
    <button key={path} className="filecard" onClick={()=>source(path)}><CodeXml/><b>{short(path)}</b><span>{path}</span><small>{group.length} linked {group.length===1?"memory":"memories"}</small></button>
   ):filtered.map(m=>
    <article className={"card"+(menu===m.id?" front":"")} key={m.id}>
     <div className="cardhead"><Type kind={m.kind}/><div className="tools">{starButton(m)}
      <div className="popwrap"><button className="icon" aria-label={"Options for "+m.title} onClick={()=>pop(m.id)}><Ellipsis size={19}/></button>
       {menu===m.id&&<div className="popup options"><button onClick={()=>edit(m)}><Pencil/>Edit memory</button><button onClick={()=>copyContext(m)}><Copy/>Copy context</button><button onClick={()=>share(m)}><Link2/>Copy link</button><button className="danger" onClick={()=>{setDraft(m);open("delete")}}><Trash2/>Delete</button></div>}</div>
     </div></div>
     <div className="description"><h3><button className="open" onClick={()=>inspect(m)}>{m.title}</button></h3><p>{m.body.split("\n\n")[0]}</p></div>
     <div className="refs">{!!m.refs.length&&<>{refChip(m.refs[0])}{m.refs.length>1&&<button className="extra" onClick={()=>inspect(m)}>+{m.refs.length-1}</button>}</>}</div>
     {detail(m)}
    </article>)}
   </div>}
   {ready&&!(view==="code"?files.size:filtered.length)&&<div className="empty"><Layers size={32}/><h2>{hasQuery?"No matching results":view==="stars"?"No starred memories":view==="code"?"No code references":"No memories yet"}</h2><p>{hasQuery?"Try a different search or remove some filters.":view==="stars"?"Star a memory to keep it here.":view==="code"?"Add a file path or code link to a memory to see it here.":"Add a decision, guide, incident, or note to get started."}</p><button className="control" onClick={()=>hasQuery?clear():view==="stars"?visit("all"):edit()}>{hasQuery?"Clear search and filters":view==="stars"?"Browse memories":"New memory"}</button></div>}
  </div>
 </main>
 {!mode&&msg}
 {mode&&<Modal key={mode} close={close} wide={["edit","view","source"].includes(mode)}>{msg}
  {mode==="edit"&&draft&&<form onSubmit={async e=>{
   e.preventDefault();
   if(!draft.title.trim()||!draft.body.trim()){setError("Add a title and memory.");return}
   const refs=draft.refs.filter(r=>r.path.trim()||r.snippet.trim());
   if(refs.some(r=>!r.path.trim())){setError("Add a file path or link for each snippet.");return}
   if(await write("memory",{...draft,refs})){close();if(!draft.time){visit(active?draft.collection:"all");setSort(0)}show("Memory saved")}
  }}>
   <DHeader close={close}>{draft.time?"Edit memory":"New memory"}</DHeader>
   <section>
    <label>Title<input required maxLength={160} placeholder="What should the team remember?" value={draft.title} onChange={e=>patch({title:e.target.value})}/></label>
    <div className="pair">
     <label>Type<div className="select"><select value={draft.kind} onChange={e=>patch({kind:e.target.value as Kind})}>{kinds.map(k=><option key={k}>{k}</option>)}</select><ChevronDown/></div></label>
     <label>Collection<div className="select"><select value={draft.collection} onChange={e=>patch({collection:e.target.value})}>{folders.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select><ChevronDown/></div></label>
    </div>
    <label>Memory<textarea required rows={5} maxLength={30000} placeholder="Capture the context, reasoning, and next steps…" value={draft.body} onChange={e=>patch({body:e.target.value})}/></label>
    <label>Tags<input maxLength={400} value={draft.tags} placeholder="Comma-separated, e.g. api, caching" onChange={e=>patch({tags:e.target.value})}/></label>
    <div className="labelrow">Code references<button className="text" disabled={draft.refs.length>=8} type="button" onClick={()=>patch({refs:[...draft.refs,{path:"",snippet:""}]})}><Plus size={16}/>Add code</button></div>
    {draft.refs.map((r,i)=><div className="attachment" key={i}>
     <div className="row"><CodeXml size={19}/><input aria-label="File path or URL" maxLength={1500} value={r.path} placeholder="HTTPS link or repo/src/file.ts#L10-L18" onChange={e=>patchRef(i,{path:e.target.value})}/><button type="button" className="icon" aria-label="Remove reference" onClick={()=>patch({refs:draft.refs.filter((_,j)=>j!==i)})}><X size={17}/></button></div>
     <textarea aria-label="Code snippet" rows={3} maxLength={12000} placeholder="Paste a code snippet (optional)" spellCheck={false} value={r.snippet} onChange={e=>patchRef(i,{snippet:e.target.value})}/>
    </div>)}
    {draft.refs.length>0&&<small>Use a commit permalink to pin a version. Snippets are saved as pasted.</small>}
    {alert}
   </section>
   <footer><button type="button" className="plain" onClick={close}>Cancel</button><button className="primary" disabled={busy}>Save memory</button></footer>
  </form>}
  {mode==="view"&&draft&&<>
   <DHeader close={close}><Type kind={draft.kind}/></DHeader>
   <section className="reading">
    <h2>{draft.title}</h2>{detail(draft)}
    <div className="tags"><FolderIcon size={15}/>{folderName(draft)}{draft.demo&&<small>Sample memory</small>}<button style={{marginLeft:"auto"}} onClick={()=>copyContext(draft)}><Copy size={14}/>Copy context</button></div>
    <p>{draft.body}</p>
    {!!draft.tags&&<div className="tags">{draft.tags.split(",").map(t=>t.trim()).filter(Boolean).map((t,i)=><button key={i} onClick={()=>{close();visit("all");setQuery(t)}}><Hash size={14}/>{t}</button>)}</div>}
    {!!draft.refs.length&&<><b>Code references</b>{draft.refs.map((r,i)=><div key={i}><Source source={r} copy={copy}/><button className="text related" onClick={()=>source(r.path)}>View memories for this file<ChevronRight size={16}/></button></div>)}</>}
    {alert}
   </section>
   <footer>{starButton(draft)}<button className="icon" title="Delete memory" onClick={()=>open("delete")}><Trash2 size={17}/></button><div className="spacer"/><button className="plain" onClick={()=>share(draft)}><Link2 size={17}/>Copy link</button><button className="primary" onClick={()=>edit(draft)}><Pencil size={15}/>Edit</button></footer>
  </>}
  {mode==="source"&&<>
   <DHeader close={close}>Code references</DHeader>
   <section className="reading">
    <div className="row filetitle"><CodeXml/><h2>{short(file)}</h2></div>
    {visible.filter(m=>m.refs.some(r=>fileKey(r.path)===file)).map(m=><div key={m.id} className="linked">
     <button className="memlink" onClick={()=>inspect(m)}><Type kind={m.kind}/><b>{m.title}</b><ChevronRight size={18}/></button>
     {m.refs.filter(r=>fileKey(r.path)===file).map((r,i)=><Source source={r} key={i} copy={copy}/>)}
    </div>)}
   </section>
  </>}
  {mode==="delete"&&draft&&<>
   <DHeader close={close}>Delete memory?</DHeader>
   <section><p>“{draft.title}” and its saved code references will be removed from this workspace. This can’t be undone.</p>{alert}</section>
   <footer><button className="plain" onClick={close}>Cancel</button><button className="red primary" disabled={busy} onClick={async()=>{if(await write("delete",draft)){close();show("Memory deleted")}}}>Delete memory</button></footer>
  </>}
  {mode==="folder"&&folder&&<form onSubmit={async e=>{
   e.preventDefault();if(folders.some(f=>f.id!==folder.id&&f.name.toLowerCase()===folder.name.trim().toLowerCase())){setError("Choose a unique collection name.");return}
   if(await write("folder",folder)){close();visit(folder.id)}
  }}>
   <DHeader close={close}>{folders.find(f=>f.id===folder.id)?"Edit collection":"New collection"}</DHeader>
   <section><label>Name<input required maxLength={64} value={folder.name} placeholder="Collection name" onChange={e=>setFolder({...folder,name:e.target.value})}/></label>
   <div className="row colors">{colors.map(c=><button key={c} type="button" aria-label={"Color "+c} aria-pressed={c===folder.color} style={{background:c}} onClick={()=>setFolder({...folder,color:c})}>{c===folder.color&&<Check size={17}/>}</button>)}</div>{alert}</section>
   <footer><button type="button" className="plain" onClick={close}>Cancel</button><button disabled={busy} className="primary">Save collection</button></footer>
  </form>}
  {mode==="settings"&&profile&&<form onSubmit={async e=>{e.preventDefault();if(await write("prefs",profile)){close();show("Settings saved")}}}>
   <DHeader close={close}>Settings</DHeader>
   <section>
    <label>Display name<input required maxLength={64} value={profile.name} onChange={e=>setProfile({...profile,name:e.target.value})}/></label>
    <small>This name appears on new memories you create.</small>
    <label className="check"><input type="checkbox" checked={!profile.hide} onChange={e=>setProfile({...profile,hide:!e.target.checked})}/>Show sample memories</label>
    <small>Edited examples stay in your library. Stars and this setting are personal.</small>
    <hr/>
    <button type="button" className="control" onClick={exportData}><Download size={17}/>Export workspace</button>
    <small>Download visible memories, code snippets, and collections as JSON.</small>
    {alert}
   </section>
   <footer><button type="button" className="plain" onClick={close}>Cancel</button><button className="primary" disabled={busy}>Save changes</button></footer>
  </form>}
 </Modal>}
 </div>
}

