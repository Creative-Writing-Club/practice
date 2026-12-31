/**
 * How one editor's changes are merged into what the shared store holds.
 *
 * The store used to replace a whole key with whatever an editor sent. Every
 * custom article lives in ONE key (wl_articles_custom, a map of id -> article),
 * so two editors who each added a different article sent two different maps,
 * and the second one silently erased the first editor's story.
 *
 * The fix is a three-way merge. The editor sends, with each changed key, the
 * value it last agreed with the store (`base`). Comparing `mine` against `base`
 * says exactly which entries THIS editor touched; only those are applied on top
 * of what the store holds now (`theirs`). Entries the editor never touched keep
 * the store's value, so a co-editor's work survives.
 *
 * site/sync.js carries the same function for the pull side. A test compares the
 * two copies, so they cannot drift apart.
 */
function isMap(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function isList(v) {
  return Array.isArray(v) && v.every(function (x) { return x === null || typeof x !== "object"; });
}
function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

export function merge3(base, mine, theirs) {
  // Maps keyed by id: articles, videos, writers, and the like.
  if (isMap(mine) && isMap(theirs) && (base === undefined || base === null || isMap(base))) {
    var b = base || {};
    var out = {};
    Object.keys(theirs).forEach(function (id) { out[id] = theirs[id]; });
    var ids = {};
    Object.keys(b).forEach(function (id) { ids[id] = 1; });
    Object.keys(mine).forEach(function (id) { ids[id] = 1; });
    Object.keys(ids).forEach(function (id) {
      var inMine = has(mine, id), inBase = has(b, id);
      if (inMine && (!inBase || !same(mine[id], b[id]))) out[id] = mine[id];   // I added or edited it
      else if (!inMine && inBase) delete out[id];                              // I deleted it
    });
    return out;
  }
  // Plain lists of ids: the deleted-articles list, for one.
  if (isList(mine) && isList(theirs) && (base === undefined || base === null || isList(base))) {
    var bl = base || [];
    var added = mine.filter(function (x) { return bl.indexOf(x) === -1; });
    var removed = bl.filter(function (x) { return mine.indexOf(x) === -1; });
    if (!added.length && !removed.length) return same(mine, bl) ? theirs : mine;   // untouched, or a pure reorder
    return theirs
      .filter(function (x) { return removed.indexOf(x) === -1; })
      .concat(added.filter(function (x) { return theirs.indexOf(x) === -1; }));
  }
  // Anything else (a string, a number, a list of objects) is one value: last write wins.
  return mine;
}

/**
 * Apply an editor's `changes` to the store's `data`, in place.
 * `base` is what that editor last agreed with the store, per key. An older
 * client sends no `base`; its keys are replaced whole, as before.
 */
export function applyChanges(data, changes, base) {
  Object.keys(changes || {}).forEach(function (k) {
    if (!/^wl_/.test(k)) return;                 // content keys only
    var v = changes[k];
    if (v === null) { delete data[k]; return; }
    if (base && typeof base === "object" && has(data, k)) data[k] = merge3(base[k], v, data[k]);
    else data[k] = v;
  });
  return data;
}
