# Re-measuring the reader pages

Two jobs, both run on **one machine and one network, on one day**, with Node 20+
and Chrome installed. The Dec. 2026 paper's numbers were taken on Nov. 28 and
Dec. 13, 2026 for release 1.1.1.

## A. Repeat the published comparison on the current release

The comparison only means something if every system is measured the same day,
so re-run all five, not just First Edition. These are the pages used before:

    tools/measure-lighthouse.sh fe-live https://ariel-378.github.io/First-Edition/ \
        https://ariel-378.github.io/First-Edition/news.html \
        https://ariel-378.github.io/First-Edition/stories/science-wing-opens.html
    tools/measure-lighthouse.sh fe500 https://ariel-378.github.io/First-Edition-archive-500/ \
        https://ariel-378.github.io/First-Edition-archive-500/news.html \
        "https://ariel-378.github.io/First-Edition-archive-500/stories/story-308-spring-council-straight-voted-spring-opening-the-for-new-its-club-for-.html"
    tools/measure-lighthouse.sh wp https://themegrilldemos.com/colormag/ \
        https://themegrilldemos.com/colormag/category/politics/ \
        https://themegrilldemos.com/colormag/2025/05/13/new-artist-takes-the-music-scene-by-storm-with-unforgettable/
    tools/measure-lighthouse.sh sno https://thermtide.com/ https://thermtide.com/category/news/ \
        https://thermtide.com/30729/news/mcps-plans-amendments-to-high-school-course-placement-gpa-weighting/
    tools/measure-lighthouse.sh hugo https://rooms.netlify.app/ https://rooms.netlify.app/posts/ \
        https://rooms.netlify.app/posts/migrate-from-jekyll/
    node tools/lighthouse-table.mjs measurements/

Before you start: move the old `measurements/*.json` reports into a dated
folder so the two sets cannot mix; check each page still exists; and bring the
archive-500 site up to the same release as the main site, or say in the paper
that it was not. Record the date, the Chrome and Lighthouse versions, and the
commit each First Edition site was serving.

Two things changed since the first run that will show up: the opening animation
is shorter, and it is still the largest painted element on desktop. Report the
element Lighthouse names, not only the time.

## B. Compare on the same stories (the stronger test)

The published comparison measures different sites with different content. To
compare the software, give each one the same stories:

    node tools/matched-content.mjs matched/

That writes the sample newsroom's 11 stories as `matched/manifest.json` (the
reference), `matched/hugo/content/posts/*.md`, and `matched/wordpress.xml`.

1. **Hugo.** Create a Hugo site with the Newsroom theme, copy
   `matched/hugo/content` into it, copy the story images from `site/media`
   into its `static/media`, and build.
2. **WordPress.** On a fresh install with the ColorMag theme and no other
   plugins, use Tools → Import → WordPress and upload `matched/wordpress.xml`.
   Add the same images to the same stories.
3. **Same host for all three.** Serve each from the same kind of hosting with
   compression on (for the static ones, the same GitHub Pages account works).
4. **Check before timing.** For each system, confirm the same headline, the
   same lead image and the same number of stories are visible on the home page,
   and that no image is broken.
5. **Measure** home, one section and the same story on each, with
   `tools/measure-lighthouse.sh`, alternating systems rather than doing all of
   one first.
6. **Report** what each system does by default as well: a matched test strips
   out things a real install would carry, so say what was removed.

Report the result whichever system comes out ahead.
