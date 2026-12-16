/* Minimal standalone runtime for the ANELEY site (renders the design template with Preact). */
(function () {
  var P = window.preact, h = P.h;
  var BOOL = { muted: 1, autoplay: 1, loop: 1, playsinline: 1, disabled: 1, controls: 1, checked: 1, readonly: 1, required: 1, hidden: 1, multiple: 1, selected: 1 };
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/, ANY = /\{\{\s*([^}]+?)\s*\}\}/g;
  function look(path, scope) {
    if (path === 'true') return true; if (path === 'false') return false; if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    var m = path.match(/^'(.*)'$|^"(.*)"$/); if (m) return m[1] != null ? m[1] : m[2];
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function interp(str, scope) {
    return str.replace(ANY, function (_, p) { var v = look(p, scope); return v == null ? '' : String(v); });
  }
  function attrVal(v, scope) { var m = v.match(WHOLE); if (m) return look(m[1], scope); return v.indexOf('{{') >= 0 ? interp(v, scope) : v; }
  function kids(nodes, scope, out) {
    for (var i = 0; i < nodes.length; i++) {
      var r = build(nodes[i], scope);
      if (r == null) continue;
      if (Array.isArray(r)) for (var j = 0; j < r.length; j++) out.push(r[j]); else out.push(r);
    }
    return out;
  }
  function build(n, scope) {
    if (n.nodeType === 3) { var t = n.nodeValue; return t.indexOf('{{') >= 0 ? interp(t, scope) : t; }
    if (n.nodeType !== 1) return null;
    var tag = n.localName;
    if (tag === 'sc-if') return look((n.getAttribute('value') || '').replace(/^\s*\{\{\s*|\s*\}\}\s*$/g, ''), scope) ? kids(n.childNodes, scope, []) : null;
    if (tag === 'sc-for') {
      var list = look((n.getAttribute('list') || '').replace(/^\s*\{\{\s*|\s*\}\}\s*$/g, ''), scope) || [];
      var as = n.getAttribute('as') || 'item', out = [];
      for (var k = 0; k < list.length; k++) { var s2 = Object.create(scope); s2[as] = list[k]; s2.$index = k; kids(n.childNodes, s2, out); }
      return out;
    }
    var props = {};
    for (var a = 0; a < n.attributes.length; a++) {
      var at = n.attributes[a], name = at.name;
      if (name.indexOf('hint-') === 0) continue;
      var v = attrVal(at.value, scope);
      if (name.slice(0, 2) === 'on') { if (typeof v === 'function') props[name] = v; continue; }
      if (name === 'ref') { if (typeof v === 'function') props.ref = v; continue; }
      if (BOOL[name] && v === '') v = true;
      if (name === 'playsinline') { props.playsInline = v; continue; }
      props[name] = v;
    }
    return h(tag, props, kids(n.childNodes, scope, []));
  }
  var tpl = document.getElementById('dc-tpl');
  var root = tpl.content;
  function DCLogic(props) { P.Component.call(this, props); this.state = undefined; }
  DCLogic.prototype = Object.create(P.Component.prototype);
  DCLogic.prototype.constructor = DCLogic;
  DCLogic.prototype.render = function () {
    var vals = (this.renderVals && this.renderVals()) || {};
    return h(P.Fragment, null, kids(root.childNodes, vals, []));
  };
  window.DCLogic = DCLogic;
  window.dcMount = function (C) { P.render(h(C, {}), document.getElementById('app')); };
})();
