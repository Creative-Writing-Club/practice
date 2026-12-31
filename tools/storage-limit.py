import json,sys,subprocess,time,threading,http.server,socketserver,functools,os
from playwright.sync_api import sync_playwright
def serve(d,port):
    H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=d)
    class Q(H.func):
        def log_message(self,*a): pass
    H=functools.partial(Q,directory=d)
    s=socketserver.ThreadingTCPServer(("127.0.0.1",port),H); threading.Thread(target=s.serve_forever,daemon=True).start(); return s
socketserver.ThreadingTCPServer.allow_reuse_address=True
SITES={"main-04dfaba":"site","v1.1.1":"../v111/site"}
INIT="""(()=>{window.__sp={seen:null,gone:null};const t=()=>{const e=document.querySelector('.wl-splash');const n=performance.now();
 if(e&&window.__sp.seen===null)window.__sp.seen=n; if(!e&&window.__sp.seen!==null&&window.__sp.gone===null){window.__sp.gone=n;return;} requestAnimationFrame(t)};requestAnimationFrame(t)})()"""
PROBE="""()=>{const L={};let tot=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);const n=k.length+localStorage.getItem(k).length;L[k]=n;tot+=n}
 let arts=null;try{arts=Object.keys(WLArticles.getAll()).length}catch(e){arts='err '+e.message}
 return {total:tot,marker:!!localStorage.getItem('wl_published_hash'),custom:L['wl_articles_custom']||0,baseline:L['wl_sync_baseline']||0,articles:arts,sp:window.__sp}}"""
out=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox"])
    ver=b.version
    port=8700
    for name,d in SITES.items():
        port+=1; s=serve(d,port)
        for N in [0,500,1000,1500,2000,2500,3000,4000]:
            ctx=b.new_context(); pg=ctx.new_page(); errs=[]
            pg.on("pageerror",lambda e:errs.append(str(e)[:160])); pg.on("console",lambda m: errs.append(m.text[:160]) if m.type=="error" else None)
            if N: pg.route("**/published-content.js",lambda r,_q=None,N=N: r.fulfill(path=f"pub{N}.js",content_type="application/javascript"))
            pg.add_init_script(INIT)
            pg.goto(f"http://127.0.0.1:{port}/index.html",wait_until="load"); pg.wait_for_timeout(6000)
            r=pg.evaluate(PROBE); r.update(site=name,N=N,errors=errs[:3])
            # second navigation: does a reload rewrite / survive?
            pg.goto(f"http://127.0.0.1:{port}/news.html",wait_until="load"); pg.wait_for_timeout(1500)
            r2=pg.evaluate(PROBE); r["second_page_articles"]=r2["articles"]; r["second_marker"]=r2["marker"]
            out.append(r); ctx.close(); print(json.dumps(r),flush=True)
        s.shutdown()
    b.close()
json.dump({"chrome":ver,"date":time.strftime("%Y-%m-%d"),"results":out},open("storage-limit.json","w"),indent=1)
