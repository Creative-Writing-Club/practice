import { loadPage } from "../tests/harness.mjs";
import { applyChanges } from "../setup/worker/merge.js";
async function editorWith(server){
  const ctx=await loadPage("editor-content.html",{beforeParse(w){w.WL_SYNC_TEST=server;w.fetch=(url,opts={})=>{const m=(opts.method||"GET").toUpperCase();
    if(m==="GET")return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve({version:server.version,data:JSON.parse(JSON.stringify(server.data))})});
    const sent=opts.body?JSON.parse(opts.body):{};applyChanges(server.data,sent.changes||{},sent.base);server.version++;
    return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve({version:server.version})});};}});
  ctx.window.WL_CONFIG.sync={endpoint:"https://paper.example.workers.dev",key:"k"};return ctx;}
const settle=()=>new Promise(r=>setTimeout(r,40));
const ids=s=>{let v=s.data.wl_articles_custom;v=typeof v==="string"?JSON.parse(v):v;return Object.keys(v||{}).sort();};
const out=[];
for(const variant of ["B pushes without pulling","B pulls, then pushes"]){
  const server={data:{wl_articles_custom:{base:{title:"Base",section:"News",body:["b"]}}},version:1};
  const A=await editorWith(server),B=await editorWith(server);
  await A.window.WLSync.pullNow();await B.window.WLSync.pullNow();await settle();
  A.window.WLArticles.save("x",{title:"X by A",section:"News",body:["x"]});
  B.window.WLArticles.save("y",{title:"Y by B",section:"News",body:["y"]});
  await A.window.WLSync.pushNow();await settle();
  if(variant.startsWith("B pulls")){await B.window.WLSync.pullNow();await settle();}
  await B.window.WLSync.pushNow();await settle();
  const C=await editorWith(server);await C.window.WLSync.pullNow();await settle();
  out.push({variant,server:ids(server),readerC:Object.keys(C.window.WLArticles.getAll()).filter(k=>["base","x","y"].includes(k)).sort(),B_status:B.window.WLSync.status().state});
  [A,B,C].forEach(c=>c.window.close&&c.window.close());
}
// control: different keys
{const server={data:{},version:1};const A=await editorWith(server),B=await editorWith(server);
 await A.window.WLSync.pullNow();await B.window.WLSync.pullNow();await settle();
 A.window.WLArticles.save("x",{title:"X by A",section:"News",body:["x"]});
 B.window.WLVideos.save("v",{title:"V by B"});
 await A.window.WLSync.pushNow();await settle();await B.window.WLSync.pushNow();await settle();
 out.push({variant:"control: article vs video (different keys)",keys:Object.keys(server.data).sort()});}
console.log(JSON.stringify({commit:process.env.C,node:process.version,results:out},null,1));process.exit(0);
