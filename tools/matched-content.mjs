// Export the sample newsroom's stories in the formats the comparators read, so
// First Edition, Hugo and WordPress can be measured on THE SAME content.
//
//   node tools/matched-content.mjs out/
//
// Writes  out/manifest.json          one record per story (the reference)
//         out/hugo/content/posts/*.md  Markdown with front matter, for Hugo
//         out/wordpress.xml          a WXR file for WordPress: Tools -> Import
//
// It reads the stories the way a reader's page does (through the test harness),
// so the export is whatever this checkout would actually show.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadPage } from "../tests/harness.mjs";

const out = process.argv[2] || "matched-content";
const page = await loadPage("index.html");
const all = page.window.WLArticles.getAll();
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const iso = (d) => { const t = new Date(d); return isNaN(t) ? "2026-01-01T12:00:00Z" : new Date(t.getTime() + 12 * 3600e3).toISOString().slice(0, 19) + "Z"; };

const stories = Object.keys(all).map((id) => {
  const a = all[id];
  return { id, slug: slug(id), title: a.title, deck: a.deck || "", section: a.section || "News",
    tags: a.tags || [], byline: a.byline || "", date: iso(a.date), dateShown: a.date || "",
    photo: a.photo || "", body: Array.isArray(a.body) ? a.body.filter((p) => typeof p === "string") : [] };
});

mkdirSync(join(out, "hugo", "content", "posts"), { recursive: true });
writeFileSync(join(out, "manifest.json"), JSON.stringify({ exported: new Date().toISOString(), count: stories.length, stories }, null, 1));

for (const s of stories) {
  const fm = ["---", `title: ${JSON.stringify(s.title)}`, `description: ${JSON.stringify(s.deck)}`,
    `date: ${s.date}`, `author: ${JSON.stringify(s.byline)}`, `categories: [${JSON.stringify(s.section)}]`,
    `tags: ${JSON.stringify(s.tags)}`, s.photo ? `image: ${JSON.stringify("/" + s.photo)}` : null, "---", ""].filter((l) => l !== null);
  writeFileSync(join(out, "hugo", "content", "posts", s.slug + ".md"), fm.join("\n") + s.body.join("\n\n") + "\n");
}

const items = stories.map((s, i) => `  <item>
    <title>${esc(s.title)}</title>
    <dc:creator><![CDATA[${s.byline}]]></dc:creator>
    <content:encoded><![CDATA[${s.body.map((p) => "<p>" + esc(p) + "</p>").join("\n")}]]></content:encoded>
    <excerpt:encoded><![CDATA[${s.deck}]]></excerpt:encoded>
    <wp:post_id>${1000 + i}</wp:post_id>
    <wp:post_date>${s.date.replace("T", " ").replace("Z", "")}</wp:post_date>
    <wp:post_name>${s.slug}</wp:post_name>
    <wp:status>publish</wp:status>
    <wp:post_type>post</wp:post_type>
    <category domain="category" nicename="${slug(s.section)}"><![CDATA[${s.section}]]></category>
${s.tags.map((t) => `    <category domain="post_tag" nicename="${slug(t)}"><![CDATA[${t}]]></category>`).join("\n")}
  </item>`).join("\n");
writeFileSync(join(out, "wordpress.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:excerpt="http://wordpress.org/export/1.2/excerpt/" xmlns:content="http://purl.org/rss/1.0/modules/content/"
 xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:wp="http://wordpress.org/export/1.2/">
<channel>
  <title>Matched content</title>
  <wp:wxr_version>1.2</wp:wxr_version>
${items}
</channel>
</rss>
`);
console.log(`${stories.length} stories -> ${out}/manifest.json, ${out}/hugo/content/posts/, ${out}/wordpress.xml`);
process.exit(0);
