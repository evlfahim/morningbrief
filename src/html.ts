import type { Briefing, ScoredItem } from './engine.js';
import type { PlanAction } from './plan.js';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fmtTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function severityBadge(sev: ScoredItem['severity']): string {
  return `<span class="badge badge-${sev}">${sev}</span>`;
}

function itemRow(item: ScoredItem): string {
  return `<li class="item" data-search="${esc((item.title + ' ' + item.detail + ' ' + item.kind).toLowerCase())}">
    <div class="item-head">${severityBadge(item.severity)}<span class="kind">${esc(item.kind)}</span><strong>${esc(item.title)}</strong></div>
    <div class="item-detail">${esc(item.detail)}</div>
    <div class="item-action">→ ${esc(item.action)}</div>
  </li>`;
}

function planBlock(plan: PlanAction[]): string {
  if (plan.length === 0) {
    return '<p class="empty">Nothing urgent — enjoy the quiet morning.</p>';
  }
  const rows = plan.map((p) => `<li class="plan-item">
    <span class="rank">${p.rank}</span>
    <div><strong>${esc(p.title)}</strong>
      <div class="plan-reason">${esc(p.reason)}</div>
      <div class="plan-action">→ ${esc(p.action)}</div>
    </div>
  </li>`).join('\n');
  return `<ol class="plan">${rows}</ol>`;
}

function eventsBlock(briefing: Briefing): string {
  if (briefing.todayEvents.length === 0) return '<p class="empty">No events today.</p>';
  const rows = briefing.todayEvents.map((e) =>
    `<li><span class="time">${esc(fmtTime(e.start))}–${esc(fmtTime(e.end))}</span> ${esc(e.title)}</li>`
  ).join('\n');
  return `<ul class="events">${rows}</ul>`;
}

/** Render a single-file HTML briefing with search, theme toggle and plan section. */
export function renderHtml(briefing: Briefing, plan: PlanAction[]): string {
  const items = briefing.items.map(itemRow).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MorningBrief — ${esc(briefing.date)}</title>
<style>
:root { --bg:#f6f7f9; --card:#ffffff; --text:#1c2430; --muted:#5b6675; --border:#e2e6ec; --accent:#2563eb; --high:#dc2626; --medium:#d97706; --low:#16a34a; }
[data-theme="dark"] { --bg:#0f141b; --card:#1a2230; --text:#e6ebf2; --muted:#93a1b3; --border:#2a3547; --accent:#60a5fa; --high:#f87171; --medium:#fbbf24; --low:#4ade80; }
* { box-sizing: border-box; }
body { margin:0; font-family: -apple-system, "Segoe UI", Roboto, sans-serif; background:var(--bg); color:var(--text); }
header { display:flex; justify-content:space-between; align-items:center; padding:1.25rem 1.5rem; border-bottom:1px solid var(--border); position:sticky; top:0; background:var(--bg); z-index:10; }
h1 { font-size:1.25rem; margin:0; }
h1 small { display:block; font-size:.75rem; color:var(--muted); font-weight:normal; }
button.theme { background:var(--card); color:var(--text); border:1px solid var(--border); border-radius:.5rem; padding:.45rem .8rem; cursor:pointer; font-size:.85rem; }
main { max-width:880px; margin:0 auto; padding:1.25rem 1.5rem 3rem; }
.search { width:100%; padding:.6rem .8rem; border-radius:.5rem; border:1px solid var(--border); background:var(--card); color:var(--text); font-size:.95rem; margin-bottom:1.25rem; }
section { background:var(--card); border:1px solid var(--border); border-radius:.75rem; padding:1rem 1.25rem; margin-bottom:1rem; }
h2 { font-size:.8rem; text-transform:uppercase; letter-spacing:.08em; color:var(--muted); margin:0 0 .75rem; }
.plan { list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:.75rem; }
.plan-item { display:flex; gap:.75rem; align-items:flex-start; }
.rank { flex:0 0 auto; width:1.75rem; height:1.75rem; border-radius:50%; background:var(--accent); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:.85rem; }
.plan-reason { color:var(--muted); font-size:.85rem; margin:.15rem 0; }
.plan-action { color:var(--accent); font-size:.85rem; }
.items { list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:.6rem; }
.item { border:1px solid var(--border); border-radius:.5rem; padding:.6rem .75rem; }
.item-head { display:flex; align-items:center; gap:.5rem; flex-wrap:wrap; }
.kind { font-size:.65rem; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); }
.item-detail { color:var(--muted); font-size:.85rem; margin-top:.25rem; }
.item-action { color:var(--accent); font-size:.85rem; margin-top:.25rem; }
.badge { font-size:.65rem; text-transform:uppercase; letter-spacing:.05em; padding:.15rem .45rem; border-radius:1rem; color:#fff; }
.badge-high { background:var(--high); } .badge-medium { background:var(--medium); } .badge-low { background:var(--low); }
.events { list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:.35rem; }
.time { color:var(--muted); font-variant-numeric:tabular-nums; margin-right:.5rem; }
.empty { color:var(--muted); font-style:italic; }
.hidden { display:none; }
</style>
</head>
<body>
<header>
  <h1>MorningBrief<small>${esc(briefing.date)}</small></h1>
  <button class="theme" id="themeBtn" type="button">Toggle theme</button>
</header>
<main>
  <input class="search" id="search" type="search" placeholder="Search items…" aria-label="Search items">
  <section id="plan-section"><h2>Today's plan</h2>${planBlock(plan)}</section>
  <section><h2>Today's schedule</h2>${eventsBlock(briefing)}</section>
  <section><h2>All items</h2><ul class="items" id="items">${items}</ul></section>
</main>
<script>
(function () {
  var root = document.documentElement;
  var btn = document.getElementById('themeBtn');
  var saved = null;
  try { saved = localStorage.getItem('morningbrief-theme'); } catch (e) {}
  if (saved) root.setAttribute('data-theme', saved);
  else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) root.setAttribute('data-theme', 'dark');
  btn.addEventListener('click', function () {
    var cur = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    if (cur === 'light') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', 'dark');
    try { localStorage.setItem('morningbrief-theme', cur); } catch (e) {}
    btn.textContent = cur === 'dark' ? 'Light theme' : 'Dark theme';
  });
  var input = document.getElementById('search');
  var items = Array.prototype.slice.call(document.querySelectorAll('#items .item'));
  input.addEventListener('input', function () {
    var q = input.value.trim().toLowerCase();
    items.forEach(function (el) {
      el.classList.toggle('hidden', q.length > 0 && el.getAttribute('data-search').indexOf(q) === -1);
    });
  });
})();
</script>
</body>
</html>`;
}
