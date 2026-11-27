// Sheet 01, the Third-Party Atlas map (web/js/03-map.js), in React. Services grouped
// by business function, the vendors that run them grouped by tier, and the fourth
// parties those vendors rely on; strings run service to vendor to fourth party.
import { Fragment, useRef } from 'react';
import { useAA, type Any } from './ui';

const MCOLS = [['A', 'SERVICES BY BUSINESS FUNCTION'], ['B', 'VENDORS BY TIER'], ['C', 'FOURTH PARTIES']];
const MAPAUTO = 80;

export function mapLayout(A: Any, hostW: number) {
  const { st, DB } = A;
  const M = A.mapModel();
  const W = Math.max(1180, hostW || 1180);
  const P = 26, top = 104, cw = [260, 268, 250], nh = 44, gap = 10, ggap = 14, gh = 20;
  const inner = W - 2 * P - 40, gx = (inner - A.sum(cw)) / 2;
  const xs = [P + 20]; for (let c = 1; c < 3; c++) xs.push(Math.round(xs[c - 1] + cw[c - 1] + gx));
  const total = Object.keys(M.V).length + Object.keys(M.S).length + Object.keys(M.P).length;
  const isShut = (gk: string, n: number) => st.shut[gk] === 1 ? true : st.shut[gk] === 0 ? false : total > MAPAUTO && n > 10;
  const svcs = DB.services.filter((s: Any) => M.S[s.id]);
  const fnRank = (fn: string) => { let r = 9; svcs.forEach((s: Any) => { if ((s.function || 'Unassigned') === fn) r = Math.min(r, A.TIER_ORDER.indexOf(A.tierFor(s.vendor)) * 10 + A.CRIT_RANK[A.critOf(s)]); }); return r; };
  const fnList = A.uniq(A.functions().concat(svcs.map((s: Any) => s.function || 'Unassigned'))).sort((a: string, b: string) => fnRank(a) - fnRank(b) || a.localeCompare(b));
  const gA = fnList.map((fn: string) => ({ key: fn, label: fn.toUpperCase(), ids: svcs.filter((s: Any) => (s.function || 'Unassigned') === fn).sort((a: Any, b: Any) => (A.CRIT_RANK[A.critOf(a)] - A.CRIT_RANK[A.critOf(b)]) || a.name.localeCompare(b.name)).map((s: Any) => s.id) })).filter((g: Any) => g.ids.length);
  const gB = A.TIER_ORDER.map((t: string) => ({ key: t, label: (t + ' · ' + A.tierOf(t).name).toUpperCase(), ids: DB.vendors.filter((v: Any) => M.V[v.id] && A.tierFor(v.id) === t).map((v: Any) => v.id) })).filter((g: Any) => g.ids.length);
  const cats = A.uniq(A.PARTY_CATS.concat(DB.parties.map((p: Any) => p.category || 'Other')));
  const gC = cats.map((c: string) => ({ key: c, label: c.toUpperCase(), ids: DB.parties.filter((p: Any) => M.P[p.id] && (p.category || 'Other') === c).map((p: Any) => p.id) })).filter((g: Any) => g.ids.length);
  const groups: Any[][] = [gA, gB, gC];
  const rep: Record<string, string> = {}, grpInfo: Record<string, Any> = {};
  groups.forEach((gs, c) => gs.forEach(g => {
    g.gk = c + ':' + g.key; g.n = g.ids.length; g.shut = isShut(g.gk, g.n);
    if (g.shut) { const pid = 'grp:' + g.gk; g.members = g.ids; g.ids = [pid]; g.members.forEach((id: string) => { rep[id] = pid; }); grpInfo[pid] = g; }
  }));
  A.MAPREP = rep; const R = (id: string) => rep[id] || id;
  const pos: Record<string, Any> = {};
  function place(c: number, weight?: (id: string) => number | null) {
    let y = top;
    groups[c].forEach(g => {
      if (weight && !g.shut) g.ids.sort((a: string, b: string) => { const wa = weight(a), wb = weight(b); return (wa == null ? 1e9 : wa) - (wb == null ? 1e9 : wb) || String(a).localeCompare(String(b)); });
      g.y = y; y += gh;
      g.ids.forEach((id: string) => { pos[id] = { x: xs[c], y, w: cw[c], h: nh, c }; y += nh + gap; });
      g.y2 = y; y += ggap;
    });
    return y;
  }
  const mean = (ys: (number | null)[]) => { const v = ys.filter((x): x is number => x != null); return v.length ? A.sum(v) / v.length : null; };
  const vW = (vid: string) => mean(A.liveServices(vid).filter((s: Any) => M.S[s.id]).map((s: Any) => { const p = pos[R(s.id)]; return p ? p.y : null; }));
  let hA = place(0);
  let hB = place(1, vW);
  hA = place(0, sid => { const s = A.svc(sid), p = pos[R(s.vendor)]; return p ? p.y : null; });
  hB = place(1, vW);
  const hC = place(2, pid => mean(A.usersOf(pid).filter((s: Any) => M.L[s.id]).map((s: Any) => { const p = pos[R(s.vendor)]; return p ? p.y : null; })));
  const H = Math.max(hA, hB, hC, top + 120) + 40;
  const byPair: Record<string, Any> = {}, edges: Any[] = [];
  const edge = (a: string, b: string, id: string, cls: string) => {
    a = R(a); b = R(b); if (!pos[a] || !pos[b]) return; const k = a + '>' + b; let e = byPair[k];
    if (!e) { e = byPair[k] = { a, b, ids: [], cls, agg: !!(grpInfo[a] || grpInfo[b]) }; edges.push(e); } e.ids.push(id);
  };
  svcs.forEach((s: Any) => { const t = A.tierFor(s.vendor); edge(s.id, s.vendor, s.id, 'e-' + t + (s.status === 'Planned' ? ' plan' : '')); });
  DB.subs.forEach((s: Any) => {
    if (!M.L[s.id]) return; const t = A.tierFor(s.vendor), risk = A.findingsFor(s.id).length > 0;
    edge(s.vendor, s.party, s.id, (s.critical ? 'e-' + t : 'e-T4') + (s.approved !== 'Yes' ? ' xb' : '') + (risk ? ' risk' : ''));
  });
  return { W, H, P, xs, cw, groups, pos, edges, grpInfo, rep };
}

/** applyFocus */
function focus(A: Any, rep: Record<string, string>) {
  const id = A.st.sel, k = A.kindOf(id), R = (x: string) => rep[x] || x;
  const litN: Record<string, 1> = {}, litE: Record<string, 1> = {}; let me = id ? R(id) : null;
  const lightVendor = (vid: string, withParties: boolean) => {
    litN[R(vid)] = 1; A.servicesOf(vid).forEach((s: Any) => { litN[R(s.id)] = 1; litE[s.id] = 1; });
    if (withParties) A.subsOf(vid).forEach((s: Any) => { litN[R(s.party)] = 1; litE[s.id] = 1; });
  };
  if (!id || !k) { /* nothing */ }
  else if (k === 'svc') { const o = A.svc(id); litN[R(id)] = 1; litE[id] = 1; if (A.vendor(o.vendor)) { litN[R(o.vendor)] = 1; A.subsOf(o.vendor).forEach((s: Any) => { litN[R(s.party)] = 1; litE[s.id] = 1; }); } }
  else if (k === 'party') { litN[R(id)] = 1; A.usersOf(id).forEach((s: Any) => { litE[s.id] = 1; lightVendor(s.vendor, false); }); }
  else if (k === 'sub') { const b = A.sub(id); litE[id] = 1; litN[R(b.vendor)] = 1; litN[R(b.party)] = 1; }
  else { const vid = A.vendorOf(id); if (A.vendor(vid)) { lightVendor(vid, true); me = R(vid); } }
  if (!Object.keys(litN).length && !Object.keys(litE).length) return null;
  return { litN, litE, me, id };
}

function nodeTip(A: Any, id: string) {
  const k = A.kindOf(id), o = A.anyObj(id), esc = A.esc; if (!o) return '';
  const lines = ['<b>' + esc(A.label(id)) + '</b>'];
  if (k === 'vendor') {
    const I = A.inherent(id), RS = A.residual(id), D = A.ddState(id);
    lines.push(esc(A.tierFor(id) + ' ' + A.tierOf(A.tierFor(id)).name + ', score ' + I.score + ' of ' + I.max + (o.tierOverride ? ' (override)' : '')));
    lines.push(esc('Residual ' + RS.rating.toLowerCase() + ': controls ' + RS.pos.toLowerCase()));
    lines.push(esc('Diligence ' + D.state.toLowerCase() + (D.due ? ', due ' + A.fmtD(D.due) : '')));
  } else if (k === 'svc') {
    lines.push(esc([o.function, o.criticality, o.rto != null ? 'RTO ' + o.rto + ' hours' : ''].filter(Boolean).join(' · ')));
    if ((o.dataClasses || []).length) lines.push(esc(o.dataClasses.join(', ')));
  } else if (k === 'party') {
    const U = A.uniq(A.usersOf(id).map((s: Any) => s.vendor));
    lines.push(esc([o.category, (A.jur(o.country) || {}).name || o.country].filter(Boolean).join(' · ')));
    lines.push('Under ' + esc(U.map((v: string) => (A.vendor(v) || {}).name || v).join(', ') || 'no vendor'));
  }
  const f = k === 'vendor' ? A.findingsOfVendor(id) : A.findingsFor(id); if (f.length) lines.push(A.plural(f.length, 'open finding') + ', worst ' + f[0].sev.toLowerCase());
  return lines.join('<br>');
}
function edgeTip(A: Any, ids: string) {
  const L = ids.split(' '), esc = A.esc;
  if (L.length > 1) return '<b>' + A.plural(L.length, 'link') + '</b><br>' + esc(L.slice(0, 6).map((x: string) => A.nameOf(x)).join(', ')) + (L.length > 6 ? '…' : '');
  const id = L[0], o = A.anyObj(id); if (!o) return '';
  if (A.kindOf(id) === 'svc') return '<b>' + esc(o.name) + '</b><br>Run by ' + esc((A.vendor(o.vendor) || {}).name || o.vendor) + (o.criticality ? '<br>' + esc(o.criticality) + ' to ' + esc(o.function || 'the business') : '');
  const p = A.party(o.party) || {};
  return '<b>' + esc(A.nameOf(id)) + '</b><br>' + esc([o.role, o.critical ? 'critical' : 'not critical', o.dataAccess ? 'handles data' : '', o.approved === 'Yes' ? 'approved' : 'approval ' + String(o.approved).toLowerCase()].filter(Boolean).join(' · ')) + (p.country ? '<br>' + esc((A.jur(p.country) || {}).name || p.country) : '');
}

export function MapSVG({ hostW, layout }: { hostW: number; layout?: ReturnType<typeof mapLayout> }) {
  const { A, st, select, redraw, print } = useAA();
  const L = layout ?? mapLayout(A, hostW);
  const { W, H, P, xs, cw, groups, pos, edges, grpInfo, rep } = L;
  const F = print ? null : focus(A, rep);
  const z = st.zoom || 1;
  const toggle = (g: Any) => { st.shut[g.gk] = g.shut ? 0 : 1; redraw(); };
  const key = (f: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } };
  const tipN = (id: string) => (e: React.SyntheticEvent<Element>) => e.currentTarget.setAttribute('data-tip', nodeTip(A, id));
  const tipE = (ids: string) => (e: React.SyntheticEvent<Element>) => e.currentTarget.setAttribute('data-tip', edgeTip(A, ids));
  return (
    <svg id="sch" className={'sch' + (F ? ' focus' : '')} width={Math.round(W * z)} height={Math.round(H * z)} viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Map of services, vendors and fourth parties">
      <rect className="bg" x={0} y={0} width={W} height={H} fill="transparent" />
      <rect className="sheet-border" x={P - 12} y={14} width={W - 2 * P + 24} height={H - 28} />
      {MCOLS.map((cl, c) => <Fragment key={c}><text className="colhead" x={xs[c]} y={58}><tspan className="k">{cl[0]}</tspan>  {cl[1]}</text><line className="colrule" x1={xs[c]} y1={66} x2={xs[c] + cw[c]} y2={66} /></Fragment>)}
      <text className="figcap t" x={P + 8} y={34}>FIG. 1  Who the organisation depends on, and who they depend on</text>
      {groups.map((gs, c) => gs.map((g: Any) => (
        <g className="grp" key={g.gk}><text x={xs[c]} y={g.y + 12} data-grp={g.gk} tabIndex={print ? undefined : 0} role="button" aria-label={(g.shut ? 'Open ' : 'Fold ') + g.label}
          onClick={e => { e.stopPropagation(); toggle(g); }} onKeyDown={key(() => toggle(g))}>{(g.shut ? '▸ ' : '▾ ') + g.label + ' · ' + g.n}</text>
          <line x1={xs[c]} y1={g.y + 16} x2={xs[c] + cw[c]} y2={g.y + 16} /></g>)))}
      {edges.map((e: Any, i: number) => {
        const a = pos[e.a], b = pos[e.b], x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x, y2 = b.y + b.h / 2, mx = (x1 + x2) / 2;
        const d = `M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`, one = e.ids.length === 1 && !e.agg, ids = e.ids.join(' ');
        const fc = F ? (e.ids.some((x: string) => F.litE[x]) ? ' lit' : '') + (e.ids.indexOf(F.id) >= 0 ? ' sel' : '') : '';
        return (
          <g key={i} className={'fl' + fc} data-f={ids}>
            <path className={'hit' + (one ? '' : ' agg')} d={d} data-ftip={ids} onMouseOver={print ? undefined : tipE(ids)}
              {...(one ? { 'data-sel': e.ids[0], tabIndex: print ? undefined : 0, role: 'button', 'aria-label': A.label(e.ids[0]), onClick: (ev: React.MouseEvent) => { ev.stopPropagation(); select(e.ids[0]); }, onKeyDown: key(() => select(e.ids[0])) } : {})} />
            <path className={'edge ' + e.cls + (e.agg ? ' agg' : '')} d={d} />
          </g>);
      })}
      {Object.keys(pos).map(id => <Node key={id} id={id} p={pos[id]} g={grpInfo[id]} F={F} toggle={toggle} tip={tipN} onKey={key} />)}
    </svg>);
}

function Node({ id, p, g, F, toggle, tip, onKey }: { id: string; p: Any; g: Any; F: Any; toggle(g: Any): void; tip(id: string): Any; onKey(f: () => void): Any }) {
  const { A, select, print } = useAA();
  let x = p.x, w = p.w; const y = p.y, h = p.h;
  const fc = F ? (F.litN[id] ? ' lit' : '') + (id === F.me ? ' sel' : '') : '';
  if (g) return (
    <g className={'node grpbox' + fc} data-node={id} data-grp={g.gk} tabIndex={print ? undefined : 0} role="button" aria-label={'Open ' + g.label}
      onClick={e => { e.stopPropagation(); toggle(g); }} onKeyDown={onKey(() => toggle(g))}>
      <rect className="nb" x={x} y={y} width={w} height={h} /><rect className="nb2" x={x + 3} y={y + 3} width={w - 6} height={h - 6} />
      <text className="nname" x={x + 12} y={y + 19}>{A.plural(g.n, g.gk.charAt(0) === '0' ? 'service' : g.gk.charAt(0) === '1' ? 'vendor' : 'fourth party', 'fourth parties')}</text>
      <text className="nsub" x={x + 12} y={y + 34}>Folded · click to open</text>
    </g>);
  const k = A.kindOf(id), o = A.anyObj(id), sev = A.topSev(id);
  let top = '', name = '', sub = '', tb = null;
  if (k === 'svc') {
    const cr = A.critOf(o) || 'none';
    top = id + ' · ' + (o.criticality || 'criticality?').toUpperCase(); name = o.name;
    sub = [o.rto != null ? 'RTO ' + o.rto + ' h' : '', (A.vendor(o.vendor) || {}).name || '', o.status === 'Planned' ? 'planned' : ''].filter(Boolean).join(' · ');
    tb = <rect className={'cbar c-' + cr} x={x} y={y} width={4} height={h} />;
  } else if (k === 'vendor') {
    const t = A.tierFor(id), RS = A.residual(id);
    top = id + ' · ' + String(o.status || '').toUpperCase() + (o.country ? ' · ' + o.country : ''); name = o.name;
    sub = 'Residual ' + RS.rating.toLowerCase() + ' · ' + A.plural(A.findingsOfVendor(id).length, 'finding');
    tb = <><rect className={'tb-' + t} x={x} y={y} width={22} height={h} /><text className="tierL" x={x + 11} y={y + h / 2 + 4} textAnchor="middle">{t}</text></>;
    x += 22; w -= 22;
  } else if (k === 'party') {
    const U = A.uniq(A.usersOf(id).map((s: Any) => s.vendor)), pv = A.partyVendor(o);
    top = id + ' · ' + String(o.category || 'Other').toUpperCase() + (o.country ? ' · ' + o.country : ''); name = o.name;
    sub = 'Used by ' + A.plural(U.length, 'vendor') + (pv ? ' · also ' + pv : '');
  }
  const lim = Math.floor((w - 24) / 6.1);
  return (
    <g className={'node' + fc} data-node={id} data-sel={id} tabIndex={print ? undefined : 0} role="button" aria-label={A.label(id)}
      onMouseOver={print ? undefined : tip(id)} onFocus={print ? undefined : tip(id)} onClick={e => { e.stopPropagation(); select(id); }} onKeyDown={onKey(() => select(id))}>
      <rect className="nb" x={p.x} y={y} width={p.w} height={h} />{tb}
      <text className="nid" x={x + 10} y={y + 13}>{A.trunc(top, lim + 4)}</text><text className="nname" x={x + 10} y={y + 26}>{A.trunc(name, lim)}</text><text className="nsub" x={x + 10} y={y + 38}>{A.trunc(sub, lim + 4)}</text>
      {sev && A.SEV_RANK[sev] <= 1 ? <text className="gap" x={p.x + p.w - 8} y={y + 13} textAnchor="end">{sev === 'Critical' ? '!!' : '!'}</text> : null}
    </g>);
}

export function MapSheet({ view }: { view: React.RefObject<HTMLDivElement> }) {
  const { A, st, redraw } = useAA();
  const wrap = useRef<HTMLDivElement>(null);
  const hostW = view.current?.clientWidth || 1180;
  const L = mapLayout(A, hostW);
  const z = st.zoom || 1;
  const zoom = (k: string) => {
    let n = st.zoom || 1;
    n = k === 'in' ? n * 1.25 : k === 'out' ? n / 1.25 : k === 'fit' ? Math.min(1, ((wrap.current || view.current)!.clientWidth - 8) / L.W) : 1;
    st.zoom = Math.max(0.25, Math.min(2.5, n)); redraw();
  };
  const all = (open: boolean) => { st.shut = {}; L.groups.forEach(gs => gs.forEach((g: Any) => { st.shut[g.gk] = open ? 0 : 1; })); redraw(); };
  const shutN = Object.keys(L.grpInfo).length;
  const down = (e: React.MouseEvent) => {
    const t = e.target as Element, w = wrap.current, host = view.current;
    if (e.button !== 0 || t.closest('.node,.hit') || !t.closest('svg') || !w || !host) return;
    const d = { x: e.clientX, y: e.clientY, l: w.scrollLeft, t: host.scrollTop }, svg = t.closest('svg');
    svg?.classList.add('panning'); e.preventDefault();
    const move = (m: MouseEvent) => { w.scrollLeft = d.l - (m.clientX - d.x); host.scrollTop = d.t - (m.clientY - d.y); };
    const up = () => { svg?.classList.remove('panning'); window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
  };
  return (
    <>
      <div className="bar mapbar">
        <label className="chk"><input type="checkbox" id="miso" checked={!!st.iso} onChange={e => { st.iso = e.target.checked; redraw(); }} /> Show only what the selection touches</label>
        <span className="seg" role="group" aria-label="Zoom">
          <button type="button" aria-label="Zoom out" onClick={() => zoom('out')}>−</button><button type="button" onClick={() => zoom('fit')}>Fit</button>
          <button type="button" onClick={() => zoom('1')}>{Math.round(z * 100)}%</button><button type="button" aria-label="Zoom in" onClick={() => zoom('in')}>+</button></span>
        <span className="seg"><button type="button" onClick={() => all(true)}>Open all groups</button><button type="button" onClick={() => all(false)}>Fold all</button></span>
        <span className="lgd"><i className="ln e-T1" />T1 <i className="ln e-T2" />T2 <i className="ln e-T3" />T3 <i className="ln e-T4" />T4 or not critical <i className="ln xb" />not approved</span>
        <span className="mono-muted">{(shutN ? A.plural(shutN, 'group') + ' folded. ' : '') + 'Select a fourth party to see every vendor that leans on it. Esc clears.'}</span>
      </div>
      <div className="mapwrap" ref={wrap} onMouseDown={down}><MapSVG hostW={hostW} layout={L} /></div>
    </>);
}
