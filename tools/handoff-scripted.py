"""Scripted handoff (standalone mode): can a successor with only the repository
and a clean browser keep publishing?  No people are involved; this shows what
the workflow permits, not how hard a person finds it.
Usage: python3 tools/handoff-scripted.py <path-to-checkout>   (needs Playwright + Chrome, Node, git)"""
import json,sys,subprocess,shutil,tempfile,os,re,glob,time,threading,http.server,socketserver,functools
from playwright.sync_api import sync_playwright
SRC=os.path.abspath(sys.argv[1]); W=tempfile.mkdtemp(prefix="handoff-")
shutil.copytree(SRC,W+"/repo",ignore=shutil.ignore_patterns(".git","node_modules")); R=W+"/repo"
def sh(*a): return subprocess.run(a,cwd=R,capture_output=True,text=True)
sh("git","init","-q"); sh("git","add","-A"); sh("git","-c","user.name=t","-c","user.email=t@example.org","commit","-q","-m","inherited repository")
socketserver.ThreadingTCPServer.allow_reuse_address=True
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def end_headers(self): self.send_header("Cache-Control","no-store"); super().end_headers()
srv=socketserver.ThreadingTCPServer(("127.0.0.1",8765),functools.partial(Q,directory=R+"/site")); threading.Thread(target=srv.serve_forever,daemon=True).start()
U="http://127.0.0.1:8765/"
out={"commit":subprocess.run(["git","rev-parse","--short","HEAD"],cwd=SRC,capture_output=True,text=True).stdout.strip(),"date":time.strftime("%Y-%m-%d"),"checks":[]}
def check(name,ok,detail=""): out["checks"].append({"check":name,"pass":bool(ok),"detail":str(detail)[:160]})
def publish(page,msg):
    js=page.evaluate("WLBundle.toPublishedJS()"); open(R+"/site/published-content.js","w").write(js)
    b=sh("node","setup/build-stories.mjs"); sh("git","add","-A"); sh("git","-c","user.name=t","-c","user.email=t@example.org","commit","-q","-m",msg); return b.returncode
def story_page(title):
    for f in glob.glob(R+"/site/stories/*.html"):
        h=open(f).read()
        m=re.search(r'<meta property="og:title" content="([^"]*)"',h)
        if m and m.group(1)==title: return os.path.basename(f)
    return None
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox"]); out["chrome"]=b.version
    def fresh(path):
        c=b.new_context(); g=c.new_page(); g.add_init_script("try{sessionStorage.setItem('wl_splash_seen','1')}catch(e){}"); g.goto(U+path,wait_until="load"); g.wait_for_timeout(400); return c,g
    # --- the outgoing editor, on a machine the successor never sees ---
    c0,old=fresh("editor-content.html")
    old.evaluate("""WLArticles.save('budget-vote',{title:'Board aproves budget',section:'News',dek:'A typo to correct later.',body:['The vote was unanimous.'],date:'2026-12-01'})""")
    publish(old,"issue 1 (outgoing editor)")
    old.evaluate("""WLArticles.save('unsent-draft',{title:'Draft that was never exported',section:'News',body:['Only on the old laptop.']})""")
    c0.close()   # the old browser profile, with its unexported draft, is gone
    # --- C1: reading continuity, clean reader ---
    c,r=fresh("index.html"); check("C1 a clean reader sees the inherited story in the list",r.evaluate("!!WLArticles.getById('budget-vote')"))
    check("C1 its story page carries the headline in the initial markup",story_page("Board aproves budget")); c.close()
    # --- C2: the successor, clean browser, repository only ---
    c1,ed=fresh("editor-content.html")
    check("C2 the successor's editor shows the inherited story",ed.evaluate("!!WLArticles.getById('budget-vote')"))
    un=ed.evaluate("WLBundle.unpublished?WLBundle.unpublished():null"); check("C2 and reports nothing unpublished on first open",un==[],un)
    check("C3-abrupt the outgoing editor's unexported draft is NOT recoverable (expected loss)",not ed.evaluate("!!WLArticles.getById('unsent-draft')"),"1 of 1 unexported drafts lost")
    ed.evaluate("""WLArticles.save('new-gym',{title:'New gym opens Monday',section:'News',dek:'First story by the successor.',body:['Doors open at 8.'],date:'2026-12-29'})""")
    rc=publish(ed,"issue 2 (successor)"); check("C2 story generation succeeds on the successor's publish",rc==0)
    c,r=fresh("index.html"); check("C2 a clean reader sees the successor's story",r.evaluate("!!WLArticles.getById('new-gym')"))
    check("C2 and still sees the inherited story",r.evaluate("!!WLArticles.getById('budget-vote')"))
    check("C2 the new story has its own page with the headline in the markup",story_page("New gym opens Monday")); c.close()
    # --- C4: correction ---
    ed.evaluate("""(function(){var a=WLArticles.getById('budget-vote');a.title='Board approves budget';WLArticles.save('budget-vote',a)})()""")
    publish(ed,"correction (successor)")
    c,r=fresh("index.html"); check("C4 the corrected headline reaches a clean reader",r.evaluate("WLArticles.getById('budget-vote').title")=="Board approves budget")
    check("C4 the story page carries the corrected headline",story_page("Board approves budget")); check("C4 no page still carries the misspelled headline",story_page("Board aproves budget") is None); c.close()
    # --- C5: rollback of the correction ---
    rv=sh("git","-c","user.name=t","-c","user.email=t@example.org","revert","--no-edit","HEAD"); check("C5 the last publish can be reverted with one git command",rv.returncode==0,rv.stderr)
    c,r=fresh("index.html"); check("C5 after the revert a clean reader sees the earlier headline",r.evaluate("WLArticles.getById('budget-vote').title")=="Board aproves budget")
    check("C5 and the successor's story is still published",r.evaluate("!!WLArticles.getById('new-gym')")); c.close()
    # --- C6: a second successor, another clean browser, repository only ---
    c2,ed2=fresh("editor-content.html"); check("C6 a second clean editor sees both stories",ed2.evaluate("!!WLArticles.getById('new-gym')&&!!WLArticles.getById('budget-vote')"))
    check("C6 and nothing unpublished",ed2.evaluate("WLBundle.unpublished?WLBundle.unpublished():null")==[]); c2.close(); c1.close(); b.close()
out["passed"]=sum(c["pass"] for c in out["checks"]); out["total"]=len(out["checks"])
print(json.dumps(out,indent=1)); srv.shutdown(); shutil.rmtree(W,ignore_errors=True)
