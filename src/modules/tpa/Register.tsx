// Sheet 02, the register (web/js/06-register.js), in React.
import type { ReactNode } from 'react';
import { Btn, ResidTag, SevTag, SheetHead, SortTable, StateTag, TierChip, TierLabel, useAA, type Any, type Col } from './ui';

export const REG_TABS: [string, string, string][] = [['vendors', 'Vendors', 'vendor'], ['services', 'Services', 'svc'], ['contracts', 'Contracts', 'contract'], ['assessments', 'Assessments', 'assess'],
  ['issues', 'Issues', 'issue'], ['events', 'Monitoring', 'event'], ['parties', 'Fourth parties', 'party'], ['subs', 'Subcontracting', 'sub'], ['exits', 'Exit plans', 'exit']];
const muted = (t: ReactNode) => <span className="mono-muted">{t}</span>;
const bad = (t: ReactNode) => <span className="bad">{t}</span>;
const sub = (t: ReactNode) => <div className="mono-muted">{t}</div>;

export function useRegCols() {
  const { A } = useAA();
  const F = (id: string) => A.kindOf(id) === 'vendor' ? A.findingsOfVendor(id) : A.findingsFor(id);
  const worstCell = (id: string) => { const f = F(id); return f.length ? <><SevTag s={f[0].sev} /> {muted(f.length)}</> : muted('None'); };
  const sevVal = (id: string) => { const f = F(id); return f.length ? A.SEV_RANK[f[0].sev] * 100 - f.length : 999; };
  const tierVal = (t: string) => { const i = A.TIER_ORDER.indexOf(t); return i < 0 ? 9 : i; };
  const vcol: Col = ['vendor', 'Vendor', '', o => (A.vendor(o.vendor) || {}).name || '~', o => { const V = A.vendor(o.vendor); return V ? <><TierChip t={A.tierFor(o.vendor)} /> {V.name}</> : bad(o.vendor || 'None'); }];
  const idcol: Col = ['id', 'ID', 'nw', o => o.id, o => o.id];
  const fcol: Col = ['f', 'Findings', 'nw', o => sevVal(o.id), o => worstCell(o.id)];
  const dcol = (k: string, l: string): Col => [k, l, 'nw', o => o[k] || '~', o => o[k] ? A.fmtD(o[k]) : muted('None')];
  const cols: Record<string, () => Col[]> = {
    vendors: () => [idcol,
      ['name', 'Vendor', '', v => v.name, v => <><b>{v.name}</b>{sub([v.type, v.country].filter(Boolean).join(' · '))}</>],
      ['status', 'Status', 'nw', v => A.VENDOR_STATUS.indexOf(A.vstatus(v)), v => v.status || ''],
      ['tier', 'Tier', 'nw', v => tierVal(A.tierFor(v.id)), v => <><TierLabel t={A.tierFor(v.id)} />{v.tierOverride ? sub('override') : null}</>],
      ['res', 'Residual', 'nw', v => A.RESIDUAL.indexOf(A.residual(v.id).rating), v => <ResidTag r={A.residual(v.id).rating} />],
      ['owner', 'Owner', '', v => v.owner || '~', v => v.owner ? v.owner : bad('None')],
      ['svc', 'Services', 'r', v => A.liveServices(v.id).length, v => A.liveServices(v.id).length],
      ['spend', 'Spend', 'r nw', v => A.spend(v.id), v => A.usd(A.spend(v.id))],
      ['dd', 'Diligence', 'nw', v => ['Never assessed', 'Overdue', 'Due soon', 'Current', 'Not required'].indexOf(A.ddState(v.id).state), v => <StateTag s={A.ddState(v.id).state} />],
      fcol],
    services: () => [idcol,
      ['name', 'Service', '', s => s.name, s => <><b>{s.name}</b>{sub(s.function || 'No function')}</>], vcol,
      ['crit', 'Criticality', 'nw', s => A.CRIT_RANK[A.critOf(s)], s => s.criticality || ''],
      ['rto', 'RTO', 'r nw', s => s.rto == null ? 1e9 : s.rto, s => s.rto != null ? s.rto + ' h' : ''],
      ['data', 'Data', '', s => (s.dataClasses || []).join(', ') || '~', s => (s.dataClasses || []).join(', ')],
      ['status', 'Status', 'nw', s => s.status, s => s.status], fcol],
    contracts: () => [idcol,
      ['title', 'Contract', '', c => c.title || '', c => <><b>{c.title || ''}</b>{sub(c.type || '')}</>], vcol,
      ['status', 'Status', 'nw', c => c.status, c => <><StateTag s={c.status} />{A.inForce(c) ? null : sub('not in force')}</>],
      ['end', 'Term ends', 'nw', c => A.termEnd(c) || '~', c => A.termEnd(c) ? <>{A.fmtD(A.termEnd(c))}{c.autoRenew ? sub('auto-renews') : null}</> : muted('Open-ended')],
      ['notice', 'Notice by', 'nw', c => A.noticeBy(c) || '~', c => { const n = A.noticeBy(c); return n ? <span className={A.daysTo(n) >= 0 && A.daysTo(n) <= A.DB.meta.noticeWarnDays ? 'bad' : ''}>{A.fmtD(n)}</span> : ''; }],
      ['val', 'A year', 'r nw', c => c.annualValue || 0, c => c.annualValue != null ? A.usd(c.annualValue) : ''], fcol],
    assessments: () => [idcol, vcol, dcol('date', 'Date'),
      ['type', 'Type and method', '', a => a.type || '', a => <>{a.type || ''}{sub(a.method || '')}</>],
      ['status', 'Status', 'nw', a => a.status, a => a.status],
      ['score', 'Score', 'r', a => a.score == null ? -1 : a.score, a => a.score != null ? a.score : ''],
      ['rating', 'Rating', 'nw', a => a.rating || '~', a => a.rating ? <StateTag s={a.rating} /> : muted('None')],
      ['dom', 'Domains', '', a => (a.domains || []).length, a => (a.domains || []).join(', ')],
      ['ev', 'Evidence', 'r', a => (a.evidence || []).length, a => (a.evidence || []).length || bad('0')], fcol],
    issues: () => [idcol,
      ['title', 'Issue', '', i => i.title || '', i => <><b>{i.title || ''}</b>{i.assessment ? sub('from ' + i.assessment) : null}</>], vcol,
      ['sev', 'Severity', 'nw', i => A.SEV_RANK[i.severity], i => <SevTag s={i.severity} />],
      ['status', 'Status', 'nw', i => A.ISSUE_STATUS.indexOf(i.status), i => i.status],
      ['owner', 'Owner', '', i => i.owner || '~', i => i.owner ? i.owner : bad('None')],
      ['due', 'Due', 'nw', i => i.due || '~', i => i.due ? <span className={A.openIssue(i) && i.due < A.isoToday() ? 'bad' : ''}>{A.fmtD(i.due)}</span> : muted('None')], fcol],
    events: () => [idcol, vcol, dcol('date', 'Date'),
      ['type', 'Type', 'nw', e => e.type || '', e => e.type || ''],
      ['sum', 'Summary', '', e => e.summary || '', e => <>{A.trunc(e.summary || '', 90)}{e.action ? sub(A.trunc(e.action, 80)) : null}</>],
      ['sev', 'Severity', 'nw', e => A.SEV_RANK[e.severity], e => e.severity],
      ['status', 'Status', 'nw', e => e.status, e => e.status === 'Open' ? bad('Open') : e.status], fcol],
    parties: () => {
      const conc = (p: Any) => { const c = A.fourthConc().filter((x: Any) => x.id === p.id)[0]; return c ? c.critical.length : 0; };
      return [idcol,
        ['name', 'Fourth party', '', p => p.name, p => <><b>{p.name}</b>{sub(p.category || '')}</>],
        ['country', 'Country', 'nw', p => p.country || '~', p => p.country || ''],
        ['users', 'Vendors', 'r', p => A.usersOf(p.id).length, p => A.usersOf(p.id).length],
        ['crit', 'Critical under T1 or T2', 'r', conc, conc],
        ['dir', 'Direct vendor', 'nw', p => p.vendor || '~', p => A.partyVendor(p) ? p.vendor : ''], fcol];
    },
    subs: () => [idcol, vcol,
      ['party', 'Fourth party', '', s => (A.party(s.party) || {}).name || '~', s => { const p = A.party(s.party); return p ? p.name : bad(s.party || 'None'); }],
      ['role', 'Role', '', s => s.role || '', s => s.role || ''],
      ['crit', 'Critical', 'nw', s => s.critical ? 0 : 1, s => s.critical ? 'Yes' : 'No'],
      ['data', 'Data', 'nw', s => s.dataAccess ? 0 : 1, s => s.dataAccess ? 'Yes' : 'No'],
      ['ap', 'Approved', 'nw', s => A.YNU.indexOf(s.approved), s => <StateTag s={s.approved} />], fcol],
    exits: () => [idcol, vcol,
      ['strat', 'Strategy', '', x => x.strategy || '', x => <>{x.strategy || ''}{sub(A.trunc(x.alternative || '', 60))}</>],
      ['status', 'Status', 'nw', x => A.EXIT_STATUS.indexOf(x.status), x => <StateTag s={x.status} />],
      ['weeks', 'Weeks', 'r', x => x.weeks == null ? 1e9 : x.weeks, x => x.weeks != null ? x.weeks : ''],
      dcol('tested', 'Tested'), fcol]
  };
  return { cols, worstCell, sevVal, vcol, idcol, fcol, dcol, tierVal };
}

export function RegTable({ which }: { which: string }) {
  const { A } = useAA();
  const { cols } = useRegCols();
  return <SortTable k={'reg-' + which} cols={cols[which]()} rows={A.DB[which].filter(A.recPass)} rowAttrs={r => ({ id: r.id })} />;
}

export function RegisterSheet() {
  const { A, st, redraw, openForm, print } = useAA();
  const T = REG_TABS.filter(t => t[0] === st.reg)[0] || REG_TABS[0];
  return (
    <div className="page" style={{ maxWidth: 'none' }}>
      <SheetHead n="02" title="Register" lede="Every record behind the map. Click a row to open its file; Edit in the file changes it. Filters at the top apply here too, through each record's vendor." />
      {print ? null : <div className="subtabs">{REG_TABS.map(t => <button key={t[0]} className={'btn' + (t[0] === T[0] ? ' on' : '')} type="button" onClick={() => { st.reg = t[0]; redraw(); }}>{t[1]} <span className="mono-muted">{A.DB[t[0]].length}</span></button>)}
        <span className="tabsp" /><Btn cls="pri" onClick={() => openForm(T[2], null)}>+ {A.KIND_NAME[T[2]]}</Btn></div>}
      <div className="fig"><RegTable which={T[0]} /></div>
    </div>);
}
