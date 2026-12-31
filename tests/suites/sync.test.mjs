// Shared editing: two editors, one paper.
//
// Every edit lived in one browser's localStorage, so a co-editor saw nothing
// until somebody downloaded a file and handed it over. This is the layer that
// keeps browsers in step through a shared store, so work — including what is
// scheduled — shows up for everyone without anyone exporting anything.
//
// The dangerous part is the merge. A naive "send everything I have" lets one
// editor's save flatten another's work, which is the exact class of silent loss
// this codebase keeps having to fix. So these lean hard on: only push what THIS
// browser changed, and never let an incoming change overwrite an edit that
// hasn't been sent yet.
import { loadPage, Check } from "../harness.mjs";
import { applyChanges, merge3 } from "../../setup/worker/merge.js";

const opened = [];

/**
 * An editor's browser wired to a fake shared store. `server.data` is what the
 * backend holds; every request is recorded so the tests can assert what was
 * actually sent, not merely what ended up on screen.
 */
async function editorWith(server, storage = {}) {
  const ctx = await loadPage("editor-content.html", {
    storage,
    beforeParse(w) {
      w.WL_SYNC_TEST = server;
      w.fetch = (url, opts = {}) => {
        const method = (opts.method || "GET").toUpperCase();
        server.calls.push({ url: String(url), method, body: opts.body ? JSON.parse(opts.body) : null });
        if (server.offline) return Promise.reject(new Error("offline"));
        if (method === "GET") {
          return Promise.resolve({
            ok: true, status: 200,
            json: () => Promise.resolve({ version: server.version, data: server.data }),
          });
        }
        // The fake store runs the Worker's own merge (setup/worker/merge.js),
        // so these tests exercise what a deployed Worker would do.
        const sent = opts.body ? JSON.parse(opts.body) : {};
        applyChanges(server.data, sent.changes || {}, server.legacy ? undefined : sent.base);
        server.version++;
        return Promise.resolve({
          ok: true, status: 200,
          json: () => Promise.resolve({ version: server.version }),
        });
      };
    },
  });
  opened.push(ctx);
  ctx.window.WL_CONFIG.sync = { endpoint: "https://paper.example.workers.dev", key: "test-key" };
  return ctx;
}

const newServer = (data = {}) => ({ data, version: 1, calls: [], offline: false });
const settle = () => new Promise(r => setTimeout(r, 30));

export async function run() {
  const check = new Check();

  // ===== It only claims to be on when it has somewhere to go =====
  {
    const ctx = await loadPage("editor-content.html");
    opened.push(ctx);
    check.ok("there is a sync layer", !!ctx.window.WLSync);
    check.ok("with no endpoint configured it stays off",
      !ctx.window.WLSync.isConfigured());
    check.equal("and reports itself as off", ctx.window.WLSync.status().state, "off");
    check.clean("a site with no backend is unaffected", ctx);
  }

  // ===== Pulling another editor's work =====
  {
    const server = newServer({
      wl_articles_custom: { "from-a-co-editor": { title: "A co-editor's story", section: "News", body: ["Hers."] } },
    });
    const ctx = await editorWith(server);
    await ctx.window.WLSync.pullNow();
    await settle();

    check.ok("a co-editor's article arrives in this browser",
      !!ctx.window.WLArticles.getById("from-a-co-editor"),
      Object.keys(ctx.window.WLArticles.getAll()).join(", "));
    check.ok("and the dashboard is told to redraw",
      ctx.document.body.textContent.includes("A co-editor's story"),
      "the page did not re-render after a pull");
  }

  // ===== Pushing only what this browser changed =====
  {
    const server = newServer({
      wl_articles_custom: { "theirs": { title: "Someone else's", section: "News", body: ["Theirs."] } },
      wl_videos_custom: { "their-video": { title: "Their video" } },
    });
    const ctx = await editorWith(server);
    await ctx.window.WLSync.pullNow();
    await settle();

    ctx.window.WLStaff ? null : null;
    ctx.window.WLArticles.save("mine", { title: "My story", section: "News", body: ["Mine."] });
    await ctx.window.WLSync.pushNow();
    await settle();

    const push = server.calls.filter(c => c.method !== "GET").pop();
    check.ok("a push happened", !!push, server.calls.map(c => c.method).join(","));
    const sent = Object.keys((push && push.body && push.body.changes) || {});
    // Saving an article legitimately writes more than one articles key, so the
    // invariant is not a count — it is that untouched things never travel.
    check.ok("it sends the article keys this browser changed",
      sent.includes("wl_articles_custom"), sent.join(", "));
    check.ok("videos nobody here edited are not resent",
      !sent.includes("wl_videos_custom"), sent.join(", "));
    check.ok("and nothing outside articles is sent at all",
      sent.every(k => k.startsWith("wl_articles")), sent.join(", "));
  }

  // ===== Two editors, two different articles, one shared key =====
  //  Every custom article lives in wl_articles_custom. The store used to
  //  replace that key whole, so the second editor to push erased the first
  //  editor's new story, with no warning to either (found Dec. 28, 2026).
  for (const pullFirst of [false, true]) {
    const server = newServer({ wl_articles_custom: { base: { title: "Base", section: "News", body: ["b"] } } });
    const A = await editorWith(server), B = await editorWith(server);
    await A.window.WLSync.pullNow(); await B.window.WLSync.pullNow(); await settle();
    A.window.WLArticles.save("x", { title: "X by A", section: "News", body: ["x"] });
    B.window.WLArticles.save("y", { title: "Y by B", section: "News", body: ["y"] });
    await A.window.WLSync.pushNow(); await settle();
    if (pullFirst) { await B.window.WLSync.pullNow(); await settle(); }
    await B.window.WLSync.pushNow(); await settle();
    const held = Object.keys(server.data.wl_articles_custom).sort().join(",");
    const how = pullFirst ? " (second editor pulled first)" : " (second editor pushed without pulling)";
    check.equal("two editors adding different articles both keep their story" + how, held, "base,x,y");
    if (pullFirst) check.ok("and the second editor has received the first editor's story",
      !!B.window.WLArticles.getById("x"), Object.keys(B.window.WLArticles.getAll()).join(","));
    await A.window.WLSync.pullNow(); await settle();
    check.ok("and the first editor receives the second editor's story" + how,
      !!A.window.WLArticles.getById("y") && !!A.window.WLArticles.getById("x"));
    const C = await editorWith(server);
    await C.window.WLSync.pullNow(); await settle();
    check.ok("and a third browser sees both" + how,
      !!C.window.WLArticles.getById("x") && !!C.window.WLArticles.getById("y"));
  }

  // ===== The same article edited twice is still last-write-wins, and nothing else is touched =====
  {
    const server = newServer({ wl_articles_custom: {
      shared: { title: "Shared", section: "News", body: ["s"] },
      other: { title: "Other", section: "News", body: ["o"] } } });
    const A = await editorWith(server), B = await editorWith(server);
    await A.window.WLSync.pullNow(); await B.window.WLSync.pullNow(); await settle();
    A.window.WLArticles.save("shared", { title: "Shared, by A", section: "News", body: ["s"] });
    B.window.WLArticles.save("shared", { title: "Shared, by B", section: "News", body: ["s"] });
    await A.window.WLSync.pushNow(); await settle();
    await B.window.WLSync.pushNow(); await settle();
    check.equal("two edits to the same article: the later push wins",
      server.data.wl_articles_custom.shared.title, "Shared, by B");
    check.equal("and the article neither touched is unchanged",
      server.data.wl_articles_custom.other.title, "Other");
  }

  // ===== One editor removes an article while another adds one =====
  {
    const server = newServer({ wl_articles_custom: {
      doomed: { title: "Doomed", section: "News", body: ["d"] },
      keep: { title: "Keep", section: "News", body: ["k"] } } });
    const A = await editorWith(server), B = await editorWith(server);
    await A.window.WLSync.pullNow(); await B.window.WLSync.pullNow(); await settle();
    A.window.WLArticles.remove("doomed");
    B.window.WLArticles.save("fresh", { title: "Fresh", section: "News", body: ["f"] });
    await A.window.WLSync.pushNow(); await settle();
    await B.window.WLSync.pushNow(); await settle();
    const held = Object.keys(server.data.wl_articles_custom).sort().join(",");
    check.equal("a removal by one editor and an addition by another both hold", held, "fresh,keep");
  }

  // ===== The Worker's merge and the browser's are the same function =====
  {
    const ctx = await loadPage("editor-content.html"); opened.push(ctx);
    const browser = ctx.window.WLSync.merge3;
    const cases = [
      [{ a: 1 }, { a: 1, x: 2 }, { a: 1, y: 3 }],
      [{ a: 1, b: 2 }, { a: 1 }, { a: 1, b: 2, y: 3 }],
      [{ a: { t: 1 } }, { a: { t: 2 } }, { a: { t: 3 }, y: 1 }],
      [undefined, { x: 1 }, { y: 2 }],
      [["a"], ["a", "x"], ["a", "y"]],
      [["a", "b"], ["a"], ["a", "b", "y"]],
      [["a", "b"], ["b", "a"], ["a", "b"]],
      ["one", "two", "three"],
      [[{ n: 1 }], [{ n: 2 }], [{ n: 3 }]],
    ];
    const differ = cases.filter(([b, m, t]) =>
      JSON.stringify(browser(b, m, t)) !== JSON.stringify(merge3(b, m, t)));
    check.equal("the browser and the Worker merge every case identically", differ.length, 0);
    check.equal("an entry added on each side survives the merge",
      JSON.stringify(merge3({ a: 1 }, { a: 1, x: 2 }, { a: 1, y: 3 })), JSON.stringify({ a: 1, y: 3, x: 2 }));
    check.equal("two different ids added to a list both survive",
      JSON.stringify(merge3(["a"], ["a", "x"], ["a", "y"])), JSON.stringify(["a", "y", "x"]));
  }

  // ===== An older client that sends no base still works as it did =====
  {
    const data = { wl_articles_custom: { theirs: { title: "T" } } };
    applyChanges(data, { wl_articles_custom: { mine: { title: "M" } }, not_content: 1 }, undefined);
    check.equal("without a base the key is replaced whole, as before",
      Object.keys(data.wl_articles_custom).join(","), "mine");
    check.ok("and a non-content key is still refused", !("not_content" in data));
  }

  // ===== One editor's save must not flatten another's =====
  {
    const server = newServer({
      wl_articles_custom: { "theirs": { title: "Theirs", section: "News", body: ["T."] } },
    });
    const ctx = await editorWith(server);
    await ctx.window.WLSync.pullNow();
    await settle();

    // Meanwhile, on the other side of the newsroom.
    server.data.wl_videos_custom = { "late-video": { title: "Added by a co-editor" } };
    server.version++;

    ctx.window.WLArticles.save("mine", { title: "Mine", section: "News", body: ["M."] });
    await ctx.window.WLSync.pushNow();
    await settle();

    check.ok("the co-editor's video is still on the server",
      !!server.data.wl_videos_custom, JSON.stringify(Object.keys(server.data)));
    check.ok("and this editor's article is there too",
      !!(server.data.wl_articles_custom || {}).mine, JSON.stringify(server.data.wl_articles_custom || {}));
    check.ok("without losing the article that was already there",
      !!(server.data.wl_articles_custom || {}).theirs);
  }

  // ===== An incoming change never clobbers unsent local work =====
  {
    const server = newServer({});
    const ctx = await editorWith(server);
    await ctx.window.WLSync.pullNow();
    await settle();

    // This editor writes something and has NOT pushed yet.
    ctx.window.WLArticles.save("in-progress", { title: "Half written", section: "News", body: ["Draft."] });

    // The server meanwhile has a different version of the same key.
    server.data.wl_articles_custom = { "other": { title: "From elsewhere", section: "News", body: ["E."] } };
    server.version++;

    await ctx.window.WLSync.pullNow();
    await settle();

    check.ok("the unsent draft survives the pull",
      !!ctx.window.WLArticles.getById("in-progress"),
      "a pull overwrote work that had not been sent — the bug this guards");
  }

  // ===== Offline is survivable, and says so =====
  {
    const server = newServer({});
    const ctx = await editorWith(server);
    server.offline = true;

    ctx.window.WLArticles.save("written-offline", { title: "Written offline", section: "News", body: ["O."] });
    await ctx.window.WLSync.pushNow();
    await settle();

    check.ok("the edit is still here", !!ctx.window.WLArticles.getById("written-offline"));
    check.equal("and sync says it is offline", ctx.window.WLSync.status().state, "offline");

    server.offline = false;
    await ctx.window.WLSync.pushNow();
    await settle();
    check.ok("when the connection returns, the work goes up",
      !!(server.data.wl_articles_custom || {})["written-offline"],
      JSON.stringify(Object.keys(server.data)));
    check.equal("and it reports itself synced", ctx.window.WLSync.status().state, "synced");
  }

  // ===== Deleting something deletes it for everyone =====
  {
    const server = newServer({ wl_videos_custom: { "gone": { title: "To be deleted" } } });
    const ctx = await editorWith(server);
    await ctx.window.WLSync.pullNow();
    await settle();

    ctx.window.localStorage.removeItem("wl_videos_custom");
    await ctx.window.WLSync.pushNow();
    await settle();
    check.ok("a removed key is removed on the server too",
      !server.data.wl_videos_custom, JSON.stringify(Object.keys(server.data)));
  }

  // ===== Scheduled work is shared like anything else =====
  {
    const server = newServer({});
    const ctx = await editorWith(server);
    const soon = new Date(Date.now() + 36 * 3600 * 1000);
    const p = n => String(n).padStart(2, "0");
    const at = `${soon.getFullYear()}-${p(soon.getMonth() + 1)}-${p(soon.getDate())}T${p(soon.getHours())}:${p(soon.getMinutes())}`;

    ctx.window.WLArticles.save("planned", {
      title: "Planned for Friday", section: "News", body: ["Later."], publishAt: at,
    });
    await ctx.window.WLSync.pushNow();
    await settle();

    const other = await editorWith(server);
    await other.window.WLSync.pullNow();
    await settle();

    check.ok("a second editor receives the scheduled piece",
      !!other.window.WLArticles.getById("planned"));
    check.ok("and sees it on their own plan",
      other.window.WLSchedule.collect().some(x => x.title === "Planned for Friday"),
      other.window.WLSchedule.collect().map(x => x.title).join(", "));
  }

  // ===== The editor is told what is happening =====
  {
    const server = newServer({});
    const ctx = await editorWith(server);
    await ctx.window.WLSync.pullNow();
    await settle();
    const el = ctx.$("#wl-sync-status");
    check.ok("the publish panel shows a sync status", !!el);
    check.ok("naming the state in words, not jargon",
      el && /shared|sync|saved|up to date/i.test(el.textContent), el && el.textContent);
  }

  // ===== Sync failing must never stop someone editing =====
  //  `fetch` can be absent, or blocked by a policy. It throws synchronously, so
  //  it escapes the promise handlers and would take the whole dashboard with
  //  it — every editor page, not just the sync status line.
  {
    const ctx = await loadPage("editor-content.html", {
      beforeParse(w) { delete w.fetch; },
    });
    opened.push(ctx);
    ctx.window.WL_CONFIG.sync = { endpoint: "https://paper.example.workers.dev", key: "k" };
    await ctx.window.WLSync.pullNow();
    await settle();

    check.clean("a browser with no fetch still loads the dashboard", ctx);
    check.equal("and sync simply reports itself offline", ctx.window.WLSync.status().state, "offline");

    ctx.window.WLArticles.save("still-works", { title: "Written anyway", section: "News", body: ["Yes."] });
    check.ok("and editing carries on working",
      !!ctx.window.WLArticles.getById("still-works"));
  }

  // ===== It must not become a condition of using this code =====
  //  These repos are offered to a host platform to integrate. Shared editing is
  //  a standalone answer for a paper with no host integration yet — if the host
  //  becomes the system of record it is switched off, or two systems write the
  //  same content and one overwrites the other. So it has to be genuinely
  //  optional, and the shipped default has to be off.
  {
    const ctx = await loadPage("editor-content.html");
    opened.push(ctx);
    check.ok("sync is a plain config block a school can empty",
      typeof (ctx.window.WL_CONFIG.sync || {}) === "object");
    check.ok("and emptying it turns the whole layer off",
      !ctx.window.WLSync.isConfigured(),
      "the harness blanks the endpoint; sync still thought it was on");
  }

  {
    const ctx = await loadPage("index.html", { editor: false });
    opened.push(ctx);
    check.clean("a reader's page never touches the sync layer", ctx);
    check.ok("readers do not even load it",
      ![...ctx.document.querySelectorAll("script")].some(x => (x.src || "").includes("sync.js")),
      "sync.js was loaded on a reader page");
  }

  // ===== A committed snapshot is agreed content, not this browser's edits =====
  //  Applying published-content.js writes every published key, and the merge
  //  rule compares keys against the sync baseline. Left as it was, a browser
  //  that had just applied a new snapshot treated the whole snapshot as unsent
  //  local work: it refused co-editors' newer versions on pull and pushed the
  //  snapshot back over the shared store. Found by running the suite against a
  //  500-story published archive.
  {
    const author = await loadPage("editor-content.html");
    author.window.WLArticles.save("in-the-snapshot", {
      title: "In the published snapshot", section: "News", body: ["Published."],
    });
    const js = author.window.WLBundle.toPublishedJS();

    // The shared store has moved on since the snapshot: a co-editor added one.
    const server = newServer({
      wl_articles_custom: {
        "in-the-snapshot": { title: "In the published snapshot", section: "News", body: ["Published."] },
        "after-the-snapshot": { title: "Added after publishing", section: "News", body: ["Newer."] },
      },
    });
    const ctx = await loadPage("editor-content.html", {
      published: js,
      beforeParse(w) {
        w.WL_SYNC_TEST = server;
        w.fetch = (url, opts = {}) => {
          const method = (opts.method || "GET").toUpperCase();
          server.calls.push({ url: String(url), method, body: opts.body ? JSON.parse(opts.body) : null });
          if (method === "GET") {
            return Promise.resolve({ ok: true, status: 200,
              json: () => Promise.resolve({ version: server.version, data: server.data }) });
          }
          const changes = (opts.body ? JSON.parse(opts.body) : {}).changes || {};
          Object.keys(changes).forEach(k => { if (changes[k] === null) delete server.data[k]; else server.data[k] = changes[k]; });
          server.version++;
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ version: server.version }) });
        };
      },
    });
    opened.push(ctx);
    ctx.window.WL_CONFIG.sync = { endpoint: "https://paper.example.workers.dev", key: "test-key" };

    await ctx.window.WLSync.pushNow();
    check.ok("a freshly applied snapshot is not pushed back to the shared store",
      !server.calls.some(c => c.method === "PUT"),
      server.calls.filter(c => c.method === "PUT").map(c => Object.keys(c.body.changes || {}).join("+")).join(" | "));

    await ctx.window.WLSync.pullNow();
    await settle();
    check.ok("and the co-editor's newer article arrives over it",
      !!ctx.window.WLArticles.getById("after-the-snapshot"),
      Object.keys(ctx.window.WLArticles.getAll()).join(", "));
    check.ok("while the published one is still there",
      !!ctx.window.WLArticles.getById("in-the-snapshot"));
    check.ok("and the shared store still has both",
      !!(server.data.wl_articles_custom || {})["after-the-snapshot"]);
  }

  opened.forEach(c => c.close());
  return check;
}
