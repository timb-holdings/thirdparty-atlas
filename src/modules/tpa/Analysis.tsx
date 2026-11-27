// Sheets 03 to 10 of the Third-Party Atlas (web/js/07-analysis.js), in React.
import { Fragment, type ReactNode } from 'react';
import { RegTable, useRegCols } from './Register';
import { VendorFile } from './VendorFile';
import {
  AccLine, Bar, Btn, Fig, Go, Lnk, ResidTag, SevTag, SheetHead, SortTable, StateTag, Tab, TierChip, TierLabel, Tiles, useAA, type Any, type Col,
} from './ui';

const muted = (t: ReactNode) => <span className="mono-muted">{t}</span>;
const sub = (t: ReactNode) => <div className="mono-muted">{t}</div>;

/** chips: vendors carry their tier */
export function Chips({ ids, max = 8 }: { ids: string[]; max?: number }) {
  const { A, select } = useAA();
  return <span className="chips">{ids.slice(0, max).map(i => {
    const t = A.kindOf(i) === 'vendor' ? A.tierFor(i) : null;
    return <span className="chip" key={i} data-sel={i} data-tip={A.esc(A.label(i))} onClick={e => { e.stopPropagation(); select(i); }}>{t ? <TierChip t={t} /> : null}{i}</span>;
  })}{ids.length > max ? <span className="mono-muted">+{ids.length - max}</span> : null}</span>;
}
function useBits() {
  const { A } = useAA();
  const vcell = (v: Any) => <><b>{v.id + ' ' + v.name}</b>{sub([v.type, v.status !== 'Active' ? v.status : ''].filter(Boolean).join(' · '))}</>;
  const vrow = (v: Any) => ({ id: v.id });
  const liveShown = () => A.liveVendors().filter((v: Any) => A.vendorPass(v.id));
  const byTier = (a: Any, b: Any) => A.tierVal(A.tierFor(a.id)) - A.tierVal(A.tierFor(b.id)) || a.name.localeCompare(b.name);
  return { vcell, vrow, liveShown, byTier };
}
const Page = ({ n, title, lede, children }: { n: string; title: string; lede: string; children: ReactNode }) =>
  <div className="page" style={{ maxWidth: 'none' }}><SheetHead n={n} title={title} lede={lede} />{children}</div>;

/* sheet 03: tiering */
export function TieringSheet() {
  const { A, changed, print } = useAA();
  const { DB } = A;
  const { vcell, vrow } = useBits();
  const V = DB.vendors.filter((v: Any) => A.vstatus(v) !== 'Exited' && A.vendorPass(v.id));
  const EDIT: Record<string, [string, Any[] | null]> = {
    impact: ['impact', [['', 'Not recorded']].concat(A.IMPACT)], data: ['dataAccess', [['', 'From services']].concat(A.DATA_ACCESS)], access: ['systemAccess', [['', 'Not recorded']].concat(A.SYS_ACCESS)],
    subst: ['substitutability', [['', 'Not recorded']].concat(A.SUBST)], reg: ['regulated', [['No', 'No'], ['Yes', 'Yes']]], jur: ['country', null]
  };
  const SHORT: Record<string, string> = { impact: 'Impact', data: 'Data', access: 'Access', subst: 'Replace', reg: 'Regulated', spend: 'Spend', jur: 'Country' };
  const cols: Col[] = [['id', 'Vendor', '', v => v.name, vcell]];
  A.FACTORS.forEach((f: Any) => {
    const rowOf = (v: Any) => A.inherent(v.id).rows.filter((r: Any) => r.k === f.k)[0];
    cols.push([f.k, SHORT[f.k] + ' ×' + f.w, 'nw', v => -rowOf(v).score, v => {
      const r = rowOf(v), E = EDIT[f.k];
      const s = <div className="mono-muted">{r.score + (r.assumed ? ' assumed' : '')}</div>;
      if (!E || print) return <><span className={r.assumed ? 'mono-muted' : ''}>{r.assumed ? 'Unknown' : r.answer}</span>{s}</>;
      const cur = E[0] === 'regulated' ? (v.regulated ? 'Yes' : 'No') : (v[E[0]] || ''), opts = E[1] || [['', 'None']].concat(DB.jurisdictions.map((j: Any) => [j.id, j.id + ' ' + j.risk.toLowerCase()]));
      const from = (f.k === 'impact' || f.k === 'data') && r.answer !== (cur || 'Unknown') && !r.assumed ? sub(r.answer + ' from services') : null;
      return <>
        <select className={'tq' + (r.assumed ? ' unk' : '')} data-tq={v.id + '|' + E[0]} aria-label={f.name + ' for ' + v.name} value={String(cur)}
          onClick={e => e.stopPropagation()} onChange={e => { const x = A.vendor(v.id); if (!x) return; x[E[0]] = E[0] === 'regulated' ? e.target.value === 'Yes' : e.target.value; changed(); }}>
          {opts.map((o: Any, i: number) => { const val = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[1] : o; return <option key={i} value={val}>{lab}</option>; })}
        </select>{from}{s}</>;
    }]);
  });
  cols.push(['sc', 'Score', 'r nw', v => -A.inherent(v.id).score, v => { const I = A.inherent(v.id); return <><b>{I.score}</b><div><Bar pct={I.score / I.max * 100} cls={A.TIER_ORDER.indexOf(I.tier) < 2 ? 'hi' : ''} /></div></>; }]);
  cols.push(['t', 'Tier', 'nw', v => A.tierVal(A.tierFor(v.id)), v => { const I = A.inherent(v.id); return <><TierLabel t={A.tierFor(v.id)} />{v.tierOverride ? <div className="warnc">scored {I.tier}</div> : I.floors.length ? <div className="mono-muted" data-tip={A.esc(I.floors.join('; '))}>floor applied</div> : null}</>; }]);
  cols.push(['r', 'Residual', 'nw', v => A.RESIDUAL.indexOf(A.residual(v.id).rating), v => { const R = A.residual(v.id); return <><ResidTag r={R.rating} /><div className="mono-muted" data-tip={A.esc(R.why.join('; ') || 'No gaps found')}>controls {R.pos.toLowerCase()}</div></>; }]);
  const spendLabel = (a: string) => ({ High: 'At or above ' + A.usd(DB.meta.spendHigh), Mid: 'At or above ' + A.usd(DB.meta.spendMid), Low: 'Below' } as Record<string, string>)[a];
  return (
    <Page n="03" title="Tiering" lede="Inherent risk is scored from what the vendor does for the organisation, before any control is counted. Answer the questions in Table 3.1 directly; the tier updates as you go. The tier sets the cycle for diligence, monitoring, contract terms and exit planning. Residual risk tempers the tier with what diligence, contracts and remediation show.">
      <Tiles list={A.TIER_ORDER.map((t: string) => [t + ' ' + A.tierOf(t).name, V.filter((v: Any) => A.tierFor(v.id) === t).length, false, 'score ' + A.tierOf(t).minScore + ' or more'])
        .concat([['High residual', V.filter((v: Any) => { const r = A.residual(v.id).rating; return r === 'Critical' || r === 'High'; }).length, V.some((v: Any) => A.residual(v.id).rating === 'Critical'), 'critical or high'],
          ['Assumed answers', V.filter((v: Any) => A.inherent(v.id).assumed.length).length, false, 'vendors']])} />
      <div className="fig"><Tab n="3.1" title="Inherent risk, factor by factor" cap="Each answer scores 0 to 4 and is multiplied by its weight (Replace is how hard the vendor is to replace). An unknown answer scores the middle and is marked assumed. Change an answer in place; impact and data access also take the highest value from the vendor's services." />
        <SortTable k="tr" cols={cols} rows={V} rowAttrs={vrow} def={{ k: 't', d: 1 }} /></div>
      <div className="fig"><Fig n="3.2" title="Inherent tier against residual risk" cap="Read along a row: the further left a vendor sits, the less its controls have brought the risk down." />
        <table className="t xm"><thead><tr><th>Tier</th>{A.RESIDUAL.map((r: string) => <th key={r}>Residual {r.toLowerCase()}</th>)}</tr></thead><tbody>
          {A.TIER_ORDER.map((t: string) => <tr key={t}><td><TierLabel t={t} /></td>{A.RESIDUAL.map((r: string) => {
            const ids = V.filter((v: Any) => A.tierFor(v.id) === t && A.residual(v.id).rating === r).map((v: Any) => v.id);
            return <td key={r} className={ids.length && (r === 'Critical' || r === 'High') ? 'xgap' : ''}>{ids.length ? <Chips ids={ids} max={6} /> : muted('·')}</td>;
          })}</tr>)}</tbody></table></div>
      <div className="fig"><Tab n="3.3" title="How the score is built" cap="The same weights apply to every vendor. Thresholds and the cycles each tier sets are in Settings." />
        <table className="t"><thead><tr><th>Factor</th><th className="r">Weight</th><th>Points for each answer</th></tr></thead><tbody>
          {A.FACTORS.map((f: Any) => <tr key={f.k}><td>{f.name}</td><td className="r">{f.w}</td><td>{Object.keys(f.pts).map(a => (f.k === 'spend' ? spendLabel(a) : a) + ' ' + f.pts[a]).join(' · ')}</td></tr>)}
          <tr><td colSpan={3} className="mono-muted">Highest possible score {A.MAX_SCORE}. {A.TIER_ORDER.map((t: string) => t + ' from ' + A.tierOf(t).minScore).join(', ')}. Floors: critical impact and hard or no substitute is T1; critical impact, restricted data or privileged access is at least T2; a prohibited jurisdiction is T1.</td></tr>
        </tbody></table></div>
    </Page>);
}

/* sheet 04: due diligence */
const DD_ORDER = ['Never assessed', 'Overdue', 'Due soon', 'Current', 'Not required'];
export function DiligenceSheet() {
  const { A } = useAA();
  const { DB } = A;
  const { vcell, vrow, liveShown } = useBits();
  const { vcol } = useRegCols();
  const V = liveShown(), D = V.map((v: Any) => A.ddState(v.id));
  const I = DB.issues.filter((i: Any) => A.openIssue(i) && A.recPass(i) && A.vendor(i.vendor) && A.live(A.vendor(i.vendor)));
  return (
    <Page n="04" title="Due diligence" lede="When each vendor was last assessed, what the result was, what evidence backs it and when the next one is due. Questionnaires stay in your GRC tool; this records the outcome and where the evidence is kept.">
      <Tiles list={[['Never assessed', D.filter((d: Any) => d.state === 'Never assessed').length, D.some((d: Any) => d.state === 'Never assessed'), 'live vendors'],
        ['Overdue', D.filter((d: Any) => d.state === 'Overdue').length, D.some((d: Any) => d.state === 'Overdue'), ''], ['Due soon', D.filter((d: Any) => d.state === 'Due soon').length, false, 'within ' + DB.meta.assessWarnDays + ' days'],
        ['Unsatisfactory', D.filter((d: Any) => A.sem('rating', d.rating) === 'Unsatisfactory' && d.rating).length, false, 'last result'],
        ['Open issues', I.length, false, I.filter((i: Any) => i.due && i.due < A.isoToday()).length + ' overdue']]} />
      <div className="fig"><Tab n="4.1" title="Assessment schedule" cap="The cycle comes from the tier. Domains count when a completed assessment inside the cycle covered them." />
        <SortTable k="dd" rows={V} rowAttrs={vrow} def={{ k: 's', d: 1 }} cols={[
          ['v', 'Vendor', '', v => v.name, vcell],
          ['t', 'Tier', 'nw', v => A.tierVal(A.tierFor(v.id)), v => <><TierLabel t={A.tierFor(v.id)} />{sub('every ' + A.plural(A.tierOf(A.tierFor(v.id)).assessMonths, 'month'))}</>],
          ['l', 'Last', 'nw', v => { const d = A.ddState(v.id); return d.last ? d.last.date : '~'; }, v => { const d = A.ddState(v.id); return d.last ? <><Lnk id={d.last.id} text={A.fmtD(d.last.date)} />{sub(d.last.method || '')}</> : muted('Never'); }],
          ['r', 'Result', 'nw', v => { const d = A.ddState(v.id); return d.rating ? A.RATINGS.indexOf(A.sem('rating', d.rating)) : 9; }, v => { const d = A.ddState(v.id); return d.rating ? <><StateTag s={d.rating} />{d.score != null ? sub('score ' + d.score) : null}</> : muted('None'); }],
          ['e', 'Evidence', 'r', v => { const d = A.ddState(v.id); return d.last ? (d.last.evidence || []).length : -1; }, v => { const d = A.ddState(v.id); return d.last ? ((d.last.evidence || []).length || <span className="bad">0</span>) : ''; }],
          ['n', 'Next due', 'nw', v => A.ddState(v.id).due || '~', v => { const d = A.ddState(v.id); return d.due ? <>{A.fmtD(d.due)}{sub(d.days < 0 ? A.plural(-d.days, 'day') + ' late' : 'in ' + A.plural(d.days, 'day'))}</> : ''; }],
          ['s', 'State', 'nw', v => DD_ORDER.indexOf(A.ddState(v.id).state), v => { const d = A.ddState(v.id); return <><StateTag s={d.state} />{d.planned.length ? sub(d.planned[0].id + ' ' + d.planned[0].status.toLowerCase() + (d.planned[0].date ? ' ' + A.fmtD(d.planned[0].date) : '')) : null}</>; }],
          ['c', 'Domains', '', v => A.ddState(v.id).missing.length, v => { const d = A.ddState(v.id), T = A.tierOf(A.tierFor(v.id)); return (T.domains || []).length ? (T.domains || []).map((x: string, i: number) => <Fragment key={x}>{i ? ' ' : ''}<span className={d.missing.indexOf(x) >= 0 ? 'bad' : 'good'}>{x}</span></Fragment>) : muted('None required'); }]]} /></div>
      <div className="fig"><Tab n="4.2" title="Open remediation" cap="Issues raised in diligence and not yet closed, oldest commitment first." />
        <SortTable k="oi" rows={I} rowAttrs={i => ({ id: i.id })} def={{ k: 'd', d: 1 }} cols={[
          ['d', 'Due', 'nw', i => i.due || '9999', i => { const d = i.due ? A.daysTo(i.due) : null; return i.due ? <><span className={d < 0 ? 'bad' : ''}>{A.fmtD(i.due)}</span>{sub(d < 0 ? A.plural(-d, 'day') + ' late' : 'in ' + A.plural(d, 'day'))}</> : <span className="bad">None</span>; }],
          ['s', 'Severity', 'nw', i => A.SEV_RANK[i.severity], i => <SevTag s={i.severity} />],
          ['t', 'Issue', '', i => i.title, i => <><b>{i.id}</b> {i.title || ''}{i.assessment ? sub('from ' + i.assessment) : null}</>],
          vcol,
          ['o', 'Owner', '', i => i.owner || '~', i => i.owner ? i.owner : <span className="bad">None</span>],
          ['a', 'Age', 'r nw', i => i.raised ? -A.daysTo(i.raised) : 0, i => i.raised ? A.plural(-A.daysTo(i.raised), 'day') : ''],
          ['st', 'Status', 'nw', i => i.status, i => i.status]]} /></div>
    </Page>);
}

/* sheet 05: contracts */
const CL_SHORT: Record<string, string> = { rightToAudit: 'Audit', breachNotice: 'Breach', dataProtection: 'DPA', securityReqs: 'Security', subcontracting: 'Subcon.', dataReturn: 'Return', termination: 'Exit aid', sla: 'SLA', bcp: 'BCP', insurance: 'Insur.', confidentiality: 'Conf.', liability: 'Liability' };
export function ContractsSheet() {
  const { A, st, select, print } = useAA();
  const { DB } = A;
  const { liveShown, byTier } = useBits();
  const { vcol } = useRegCols();
  const V = liveShown().sort(byTier), look = A.num(DB.meta.renewalLookaheadDays) || 120;
  const none = V.filter((v: Any) => !A.terms(v.id).contracts.length), gaps = V.filter((v: Any) => A.terms(v.id).contracts.length && A.clauseGaps(v.id).length);
  const C = DB.contracts.filter((c: Any) => A.inForce(c) && A.recPass(c));
  const cal = C.filter((c: Any) => { const e = A.termEnd(c); return e && A.daysTo(e) <= 365; });
  const soon = C.filter((c: Any) => { const n = A.noticeBy(c); return c.autoRenew && n && A.daysTo(n) >= 0 && A.daysTo(n) <= look; });
  return (
    <Page n="05" title="Contracts" lede="What each vendor works under, whether the terms policy asks for are in a contract in force, and the dates that matter: when notice has to be given and when terms end. Clause positions are the best across every contract in force with the vendor.">
      <Tiles list={[['No contract in force', none.length, none.length > 0, 'live vendors'], ['Clause gaps', gaps.length, gaps.length > 0, 'vendors'], ['Notice due', soon.length, soon.length > 0, 'next ' + look + ' days'],
        ['In force', C.length, false, A.usd(A.sum(C.map((c: Any) => c.annualValue || 0))) + ' a year']]} />
      <div className="fig"><Fig n="5.1" title="Required terms by vendor" cap="A framed cell is required for the vendor's tier, or because it handles personal data. Red is a required term that is missing, partial or unknown." />
        <div className="xmw"><table className="t xm cl"><thead><tr><th>Vendor</th>{A.CLAUSES.map((c: Any) => <th key={c[0]} data-tip={c[1]}>{CL_SHORT[c[0]]}</th>)}<th>Breach hrs</th></tr></thead><tbody>
          {V.map((v: Any) => {
            const T = A.terms(v.id), req = A.requiredClauses(v.id);
            return <tr key={v.id} className={'row' + (st.sel === v.id ? ' sel' : '')} data-sel={v.id} tabIndex={print ? undefined : 0} onClick={() => select(v.id)}>
              <td><TierChip t={A.tierFor(v.id)} /> {v.id + ' ' + A.trunc(v.name, 26)}</td>
              {T.contracts.length ? <>{A.CLAUSES.map((c: Any) => {
                const x = T.clauses[c[0]].val, r = req.indexOf(c[0]) >= 0, bad = r && !A.clauseOK(x);
                return <td key={c[0]} className={(r ? 'req ' : '') + (bad ? 'xgap' : '')} data-tip={A.esc(c[1] + ': ' + x + (T.clauses[c[0]].from ? ' (' + T.clauses[c[0]].from + ')' : '') + (r ? ', required' : ''))}>
                  <span className={A.clauseOK(x) ? 'good' : bad ? 'bad' : 'mono-muted'}>{x === 'Unknown' ? '?' : x === 'Partial' ? 'Part' : x}</span></td>;
              })}<td>{T.breachHours != null ? T.breachHours : muted('?')}</td></> : <td colSpan={A.CLAUSES.length + 1} className="xgap"><span className="bad">No contract in force</span></td>}
            </tr>;
          })}</tbody></table></div></div>
      <div className="fig"><Tab n="5.2" title="Renewal calendar" cap="Contracts in force whose current term ends within a year. Auto-renewing terms roll forward a year at a time once their end passes." />
        <SortTable k="rc" rows={cal} rowAttrs={c => ({ id: c.id })} def={{ k: 'n', d: 1 }} cols={[
          ['n', 'Notice by', 'nw', c => A.noticeBy(c) || '~', c => { const n = A.noticeBy(c), d = n ? A.daysTo(n) : null; return n ? <><span className={d != null && d >= 0 && d <= DB.meta.noticeWarnDays ? 'bad' : d < 0 ? 'mono-muted' : ''}>{A.fmtD(n)}</span>{sub(d < 0 ? 'passed' : 'in ' + A.plural(d, 'day'))}</> : muted('No notice term'); }],
          ['e', 'Term ends', 'nw', c => A.termEnd(c), c => <>{A.fmtD(A.termEnd(c))}{sub(c.autoRenew ? 'auto-renews' : 'ends')}</>],
          ['c', 'Contract', '', c => c.title || '', c => <><b>{c.id + ' ' + (c.title || '')}</b>{sub(c.type || '')}</>],
          vcol,
          ['v2', 'A year', 'r nw', c => c.annualValue || 0, c => c.annualValue != null ? A.usd(c.annualValue) : ''],
          ['o', 'Owner', '', c => c.owner || '~', c => c.owner || '']]} /></div>
    </Page>);
}

/* sheet 06: monitoring */
export function MonitoringSheet() {
  const { A } = useAA();
  const { DB } = A;
  const { vcell, vrow, liveShown } = useBits();
  const { vcol } = useRegCols();
  const V = liveShown(), M = V.map((v: Any) => A.monState(v.id));
  const CR: Any[] = []; V.forEach((v: Any) => A.certs(v).forEach((c: Any) => CR.push({ v, c })));
  const E = DB.events.filter((e: Any) => A.recPass(e) && (e.status === 'Open' || (e.date && A.daysTo(e.date) >= -120)));
  const today = A.isoToday();
  return (
    <Page n="06" title="Monitoring" lede="Between assessments the programme watches each vendor at the cadence its tier sets: service reviews, incidents, screening, certificates and news. Any logged entry counts as a check.">
      <Tiles list={[['No monitoring', M.filter((m: Any) => m.state === 'No monitoring').length, M.some((m: Any) => m.state === 'No monitoring'), 'vendors that need it'],
        ['Overdue', M.filter((m: Any) => m.state === 'Overdue').length, M.some((m: Any) => m.state === 'Overdue'), ''], ['Open entries', DB.events.filter((e: Any) => e.status === 'Open').length, false, ''],
        ['Certificates lapsed', CR.filter(x => x.c.expires && x.c.expires < today).length, CR.some(x => x.c.expires && x.c.expires < today), A.plural(CR.filter(x => x.c.expires && x.c.expires >= today && A.daysTo(x.c.expires) <= DB.meta.certWarnDays).length, 'expiring soon', 'expiring soon')]]} />
      <div className="fig"><Tab n="6.1" title="Monitoring cadence" />
        <SortTable k="mc" rows={V} rowAttrs={vrow} def={{ k: 's', d: 1 }} cols={[
          ['v', 'Vendor', '', v => v.name, vcell],
          ['t', 'Tier', 'nw', v => A.tierVal(A.tierFor(v.id)), v => { const m = A.tierOf(A.tierFor(v.id)).monitorMonths; return <><TierLabel t={A.tierFor(v.id)} />{sub(m ? 'every ' + A.plural(m, 'month') : 'not required')}</>; }],
          ['l', 'Last entry', 'nw', v => { const m = A.monState(v.id); return m.last ? m.last.date : '~'; }, v => { const m = A.monState(v.id); return m.last ? <><Lnk id={m.last.id} text={A.fmtD(m.last.date)} />{sub(m.last.type || '')}</> : muted('None'); }],
          ['n', 'Next due', 'nw', v => A.monState(v.id).due || '~', v => { const m = A.monState(v.id); return m.due ? A.fmtD(m.due) : ''; }],
          ['s', 'State', 'nw', v => ['No monitoring', 'Overdue', 'Due soon', 'Current', 'Not required'].indexOf(A.monState(v.id).state), v => <StateTag s={A.monState(v.id).state} />],
          ['o', 'Open', 'r', v => A.monState(v.id).open.length, v => { const o = A.monState(v.id).open; return o.length ? <span className="bad">{o.length}</span> : '0'; }]]} /></div>
      <div className="fig"><Tab n="6.2" title="Certificates and reports" cap="From each vendor's certifications. Add an expiry in brackets to have it tracked." />
        <SortTable k="cr" rows={CR} rowAttrs={x => ({ id: x.v.id })} def={{ k: 'e', d: 1 }} cols={[
          ['e', 'Expires', 'nw', x => x.c.expires || '9999', x => { const d = x.c.expires ? A.daysTo(x.c.expires) : null; return x.c.expires ? <span className={d < 0 ? 'bad' : d <= DB.meta.certWarnDays ? 'warnc' : ''}>{A.fmtD(x.c.expires)}</span> : muted('No date'); }],
          ['c', 'Certificate', '', x => x.c.name, x => x.c.name],
          ['v', 'Vendor', '', x => x.v.name, x => <><TierChip t={A.tierFor(x.v.id)} /> {x.v.name}</>]]} /></div>
      <div className="fig"><Tab n="6.3" title="Recent and open entries" cap="Open entries and anything logged in the last 120 days." />
        <SortTable k="re" rows={E} rowAttrs={e => ({ id: e.id })} def={{ k: 'd', d: -1 }} cols={[
          ['d', 'Date', 'nw', e => e.date || '', e => A.fmtD(e.date)], vcol,
          ['t', 'Type', 'nw', e => e.type || '', e => e.type || ''],
          ['s', 'Summary', '', e => e.summary || '', e => <>{e.summary || ''}{e.action ? sub(e.action) : null}</>],
          ['v2', 'Severity', 'nw', e => A.SEV_RANK[e.severity], e => e.severity],
          ['st', 'Status', 'nw', e => e.status, e => e.status === 'Open' ? <span className="bad">Open</span> : e.status]]} /></div>
    </Page>);
}

/* sheet 07: fourth parties */
export function FourthSheet() {
  const { A } = useAA();
  const { DB } = A;
  const { liveShown } = useBits();
  const C = A.fourthConc().filter((c: Any) => A.recPass(A.party(c.id))), fmin = A.num(DB.meta.fourthPartyMin) || 0;
  const L = DB.subs.filter(A.recPass), un = L.filter((s: Any) => { const t = A.tierFor(s.vendor); return (s.critical || s.dataAccess) && s.approved !== 'Yes' && (t === 'T1' || t === 'T2'); });
  const gap = liveShown().filter((v: Any) => { const t = A.tierFor(v.id); return (t === 'T1' || t === 'T2') && !A.subsOf(v.id).length && !v.noSubs; });
  const mx = Math.max(1, ...C.map((c: Any) => c.users.length));
  return (
    <Page n="07" title="Fourth parties" lede="The firms your vendors rely on. Two vendors that look independent can sit on the same host, network or support desk; this sheet shows where they converge.">
      <Tiles list={[['Fourth parties', DB.parties.length, false, A.plural(DB.subs.length, 'link')], ['Concentrated', C.filter((c: Any) => fmin && c.critical.length >= fmin).length, C.some((c: Any) => fmin && c.critical.length >= fmin), 'under ' + fmin + ' or more T1 or T2 vendors'],
        ['Not approved', un.length, un.length > 0, 'critical or data links'], ['Not recorded', gap.length, gap.length > 0, 'T1 and T2 vendors']]} />
      <div className="fig"><Fig n="7.1" title="Where vendors converge" cap="Bars count the live vendors that rely on each fourth party; the count after them is critical links under T1 and T2 vendors." />
        <div className="cov wide">{C.map((c: Any) => {
          const p = A.party(c.id), u = A.uniq(c.users);
          return <Fragment key={c.id}><div className="lab"><Lnk id={c.id} text={c.id + ' ' + A.trunc(p.name, 26)} /></div><div><Bar pct={u.length / mx * 100} cls={c.critical.length >= fmin && fmin ? 'hi' : ''} />{u.length ? <Chips ids={u} max={8} /> : null}</div><div className="val">{u.length} · {c.critical.length} crit.</div></Fragment>;
        })}</div></div>
      <div className="fig"><Tab n="7.2" title="Subcontracting links" /><RegTable which="subs" /></div>
      {gap.length ? <div className="fig"><Tab n="7.3" title="Critical and high vendors with no subcontractors recorded" cap="Record the firms they rely on, or tick Confirmed no subcontractors on the vendor." /><p><Chips ids={gap.map((v: Any) => v.id)} max={40} /></p></div> : null}
    </Page>);
}

/* sheet 08: concentration and exit */
export function ConcentrationSheet() {
  const { A } = useAA();
  const { DB } = A;
  const { vcell, vrow, liveShown, byTier } = useBits();
  const V = liveShown(), tot = A.totalSpend(), pct = A.num(DB.meta.concentrationPct) || 0;
  const sp = V.map((v: Any) => ({ v, s: A.spend(v.id) })).filter((x: Any) => x.s > 0).sort((a: Any, b: Any) => b.s - a.s);
  const fns = A.functions().map((fn: string) => {
    const S = DB.services.filter((s: Any) => { const v = A.vendor(s.vendor); return s.status === 'Active' && (s.function || 'Unassigned') === fn && v && A.live(v) && A.vendorPass(v.id); });
    return { fn, S, V: A.uniq(S.map((s: Any) => s.vendor)), crit: S.filter((s: Any) => { const c = A.critOf(s); return c === 'Critical' || c === 'High'; }) };
  }).filter((x: Any) => x.S.length);
  const need = V.filter((v: Any) => A.exitState(v.id).need !== 'Not required'), X = need.map((v: Any) => A.exitState(v.id));
  const nv = (x: Any) => A.uniq(x.crit.map((s: Any) => s.vendor)).length;
  const js: string[] = A.uniq(V.map((v: Any) => v.country || ''));
  return (
    <Page n="08" title="Concentration and exit" lede="How much rides on any one vendor, country or business function, and whether there is a tested way out for the vendors policy says need one.">
      <Tiles list={[['Spend a year', A.usd(tot), false, A.plural(sp.length, 'vendor')], ['Largest share', sp.length && tot ? Math.round(sp[0].s / tot * 100) + '%' : '0%', !!(sp.length && tot && sp[0].s / tot * 100 >= pct), sp.length ? sp[0].v.name : ''],
        ['Single-vendor functions', fns.filter((f: Any) => f.crit.length && nv(f) === 1).length, false, 'critical or high services'],
        ['Exit plans missing', X.filter((x: Any) => x.state === 'No plan').length, X.some((x: Any) => x.need === 'Required' && x.state === 'No plan'), 'of ' + need.length + ' that need one']]} />
      <div className="fig"><Fig n="8.1" title="Share of third-party spend" cap={"Spend is the vendor's recorded annual figure, or the sum of its contracts in force. The flag in Settings is at " + pct + '%.'} />
        <div className="cov wide">{sp.slice(0, 15).map((x: Any) => {
          const p = tot ? x.s / tot * 100 : 0;
          return <Fragment key={x.v.id}><div className="lab"><Lnk id={x.v.id} text={x.v.id + ' ' + A.trunc(x.v.name, 24)} /></div><div><Bar pct={p} cls={p >= pct && pct ? 'hi' : ''} /></div><div className="val">{Math.round(p)}% · {A.usd(x.s)}</div></Fragment>;
        })}{sp.length > 15 ? <div className="mono-muted">{A.plural(sp.length - 15, 'more vendor')}</div> : null}</div></div>
      <div className="fig"><Tab n="8.2" title="Business functions and the vendors under them" cap="Where every critical or high service in a function runs on one vendor, the function stands or falls with it." />
        <SortTable k="fn" rows={fns} rowAttrs={null} def={{ k: 'd', d: 1 }} cols={[
          ['f', 'Function', '', x => x.fn, x => <b>{x.fn}</b>],
          ['s', 'Services', 'r', x => x.S.length, x => x.S.length],
          ['c', 'Critical or high', 'r', x => x.crit.length, x => x.crit.length],
          ['v', 'Vendors', '', x => x.V.length, x => <Chips ids={x.V} max={8} />],
          ['d', 'Dependence', 'nw', x => x.crit.length ? nv(x) : 99, x => !x.crit.length ? muted('None critical') : nv(x) === 1 ? <span className="bad">One vendor</span> : A.plural(nv(x), 'vendor')]]} /></div>
      <div className="fig"><Tab n="8.3" title="Where vendors are based" />
        <table className="t"><thead><tr><th>Country</th><th>Risk</th><th className="r">Vendors</th><th>By tier</th></tr></thead><tbody>{js.map(j => {
          const vs = V.filter((v: Any) => (v.country || '') === j), J = A.jur(j);
          return <tr key={j}><td>{j ? j + ' ' + (J ? J.name : '') : 'Not recorded'}</td><td>{J ? <span className={J.risk === 'Low' ? '' : 'bad'}>{J.risk}</span> : null}</td><td className="r">{vs.length}</td><td><Chips ids={vs.sort(byTier).map((v: Any) => v.id)} max={12} /></td></tr>;
        })}</tbody></table></div>
      <div className="fig"><Tab n="8.4" title="Exit plans" cap="Vendors whose tier asks for an exit plan, and the state of the best plan on record." />
        <SortTable k="ex" rows={need} rowAttrs={vrow} def={{ k: 's', d: 1 }} cols={[
          ['v', 'Vendor', '', v => v.name, vcell],
          ['t', 'Tier', 'nw', v => A.tierVal(A.tierFor(v.id)), v => <><TierLabel t={A.tierFor(v.id)} />{sub(A.exitState(v.id).need.toLowerCase())}</>],
          ['s', 'State', 'nw', v => ['No plan', 'Draft', 'Test due', 'Approved', 'Tested'].indexOf(A.exitState(v.id).state), v => <StateTag s={A.exitState(v.id).state} />],
          ['g', 'Strategy', '', v => { const p = A.exitState(v.id).plan; return p ? p.strategy : '~'; }, v => { const p = A.exitState(v.id).plan; return p ? <><Lnk id={p.id} text={p.strategy || p.id} />{sub(A.trunc(p.alternative || '', 50))}</> : ''; }],
          ['w', 'Weeks', 'r', v => { const p = A.exitState(v.id).plan; return p && p.weeks != null ? p.weeks : 1e9; }, v => { const p = A.exitState(v.id).plan; return p && p.weeks != null ? p.weeks : ''; }],
          ['d', 'Tested', 'nw', v => { const p = A.exitState(v.id).plan; return p && p.tested || '~'; }, v => { const p = A.exitState(v.id).plan; return p ? (p.tested ? A.fmtD(p.tested) : muted('Never')) : ''; }]]} /></div>
    </Page>);
}

/* sheet 09: vendor files */
export function VendorsSheet() {
  const { A, st, redraw, exportDialog, x, print } = useAA();
  const { vrow } = useBits();
  const { cols } = useRegCols();
  const V = A.DB.vendors.filter((v: Any) => A.vendorPass(v.id));
  const cur = A.vendor(st.vsel) ? st.vsel : (V[0] || A.DB.vendors[0] || {}).id;
  return (
    <Page n="09" title="Vendor files" lede="One file per vendor: tier and how it was reached, residual risk, services, contracts and terms, diligence with its evidence, issues, monitoring, fourth parties, exit and findings. Export one or all of them as a report, a flat CSV set or structured JSON for a GRC system that has no shape for this data yet.">
      <div className="fig"><Tab n="9.1" title="Vendors" cap="Click a row to open its file on the right, or File to open it below." />
        <SortTable k="vo" rows={V} rowAttrs={vrow} def={{ k: 'tier', d: 1 }} cols={cols.vendors().concat([['x', '', 'nw', () => 0, v => print ? null : <Btn cls="sm" onClick={() => x.vfile(v.id)}>File</Btn>]])} /></div>
      {cur ? <div className="fig" id="vfile"><Tab n="9.2" title="Vendor file" cap="The same content goes into every export of this vendor." />
        {print ? null : <div className="scn"><label>Vendor <select id="vsel" value={cur} onChange={e => { st.vsel = e.target.value; redraw(); setTimeout(() => document.getElementById('vfile')?.scrollIntoView(), 0); }}>
          {A.DB.vendors.map((v: Any) => <option key={v.id} value={v.id}>{v.id + ' ' + v.name}</option>)}</select></label>
          <Btn cls="pri" onClick={() => exportDialog(cur)}>Export this vendor</Btn></div>}
        <div className="vfile"><VendorFile vid={cur} /></div></div> : null}
    </Page>);
}

/* sheet 10: findings */
const SHEET_NO: Record<string, string> = { map: '01', register: '02', tiering: '03', diligence: '04', contracts: '05', monitoring: '06', fourth: '07', concentration: '08', vendors: '09', settings: 'S', data: 'A' };
export function FindingsSheet() {
  const { A, st, redraw, accept, revoke, print } = useAA();
  const all = A.findings(), open = A.activeFindings();
  const F = all.filter((f: Any) => (st.facc || !f.accLive) && (!st.fsev || f.sev === st.fsev) && (!st.fcat || f.cat === st.fcat) && (!A.filtersOn() || (f.vid ? A.vendorPass(f.vid) : f.id && A.anyObj(f.id) ? A.recPass(A.anyObj(f.id)) : false)));
  const acc = all.filter((f: Any) => f.accLive), lapsed = all.filter((f: Any) => f.acc && !f.accLive);
  const lim = st.flimit || 200, shown = st.fgroup ? [] : F.slice(0, lim);
  const G: Record<string, Any[]> = {}, order: string[] = [];
  if (st.fgroup) F.forEach((f: Any) => { const k = f.vid && A.vendor(f.vid) ? f.vid : '~'; if (!G[k]) { G[k] = []; order.push(k); } G[k].push(f); });
  const live: Record<string, Any> = {}; all.forEach((f: Any) => { live[f.key] = f; });
  const AR = (A.DB.acceptances || []).map((a: Any) => ({ a, f: live[a.key] || null }));
  return (
    <Page n="10" title="Findings" lede="Every check on the register in one list, ordered by severity. Each finding is worked out from the data on the other sheets; nothing here is entered by hand. Severity follows the vendor's tier. Accept a risk to take it out of the counts until its review date. Track findings elsewhere by their reference, which stays the same across revisions.">
      <Tiles list={A.SEV.map((s: string) => { const n = open.filter((f: Any) => f.sev === s).length; return [s, n, (s === 'Critical' || s === 'High') && n > 0, 'open']; })
        .concat([['Accepted', acc.length, false, lapsed.length ? lapsed.length + ' lapsed' : 'until review'], ['Total', all.length, false, '']])} />
      <div className="scn">
        {print ? null : <>
          <label>Severity <select id="fsev" className="sm" value={st.fsev} onChange={e => { st.fsev = e.target.value; redraw(); }}><option value="">All</option>{A.SEV.map((s: string) => <option key={s} value={s}>{s}</option>)}</select></label>
          <label>Area <select id="fcat" className="sm" value={st.fcat} onChange={e => { st.fcat = e.target.value; redraw(); }}><option value="">All</option>{A.CATS.map((c: string) => <option key={c} value={c}>{c}</option>)}</select></label>
          <label className="chk"><input type="checkbox" id="facc" checked={!!st.facc} onChange={e => { st.facc = e.target.checked; redraw(); }} /> Include accepted</label>
          <label className="chk"><input type="checkbox" id="fgrp" checked={!!st.fgroup} onChange={e => { st.fgroup = e.target.checked; redraw(); }} /> Group by vendor</label></>}
        <span className="mono-muted">{A.plural(F.length, 'finding')} shown</span>
      </div>
      {st.fgroup ?
        <div className="fig"><Tab n="10.1" title="Findings by vendor" cap="Worst first. Click a vendor to open its file; untick Group by vendor for the full list." />
          <SortTable k="fg" rows={order} rowAttrs={k => ({ id: k === '~' ? null : k })} def={{ k: 'w', d: 1 }} cols={[
            ['v', 'Vendor', '', k => k === '~' ? '~' : A.vendor(k).name, k => k === '~' ? muted('Register and fourth parties') : <><TierChip t={A.tierFor(k)} /> <b>{k + ' ' + A.vendor(k).name}</b></>],
            ['w', 'Worst', 'nw', k => A.SEV_RANK[G[k][0].sev] * 1000 - G[k].length, k => <SevTag s={G[k][0].sev} />],
            ['c', 'Critical', 'r', k => G[k].filter(f => f.sev === 'Critical').length, k => G[k].filter(f => f.sev === 'Critical').length || ''],
            ['h', 'High', 'r', k => G[k].filter(f => f.sev === 'High').length, k => G[k].filter(f => f.sev === 'High').length || ''],
            ['n', 'All', 'r', k => G[k].length, k => G[k].length],
            ['t', 'Most severe', '', k => G[k][0].title, k => <>{G[k].slice(0, 3).map((f, i) => <Fragment key={i}>{i ? <br /> : null}{f.title}</Fragment>)}{G[k].length > 3 ? sub('and ' + (G[k].length - 3) + ' more') : null}</>]]} /></div>
        : <div className="fig"><Tab n="10.1" title="Findings" cap={F.length > shown.length ? 'Showing the ' + shown.length + ' most severe of ' + F.length + '. Filter by vendor, severity or area to narrow the list, or show more below.' : ''} />
          <SortTable k="fd" rows={shown} rowAttrs={f => ({ id: f.id && A.kindOf(f.id) ? f.id : null, cls: f.accLive ? 'off' : '' })} cols={[
            ['n', 'No.', 'nw', f => f.n, f => <><span className="mono-muted">{f.n}</span><div className="mono-muted" data-tip="Stable reference: the same check on the same record keeps it across revisions. Use it in a GRC system.">{f.ref}</div></>],
            ['s', 'Severity', 'nw', f => A.SEV_RANK[f.sev], f => <SevTag s={f.sev} />],
            ['c', 'Area', 'nw', f => A.CATS.indexOf(f.cat), f => f.cat],
            ['v', 'Vendor', '', f => f.vid ? (A.vendor(f.vid) || {}).name || f.vid : '~', f => f.vid && A.vendor(f.vid) ? <><TierChip t={A.tierFor(f.vid)} /> {A.trunc(A.vendor(f.vid).name, 28)}</> : muted(f.id && A.kindOf(f.id) ? A.label(f.id) : 'Register')],
            ['i', 'Item', 'nw', f => f.id || '~', f => muted(f.id || '')],
            ['t', 'Finding', '', f => f.title, f => <><b>{f.title}</b>{f.detail ? <div className="evl">{f.detail}</div> : null}{f.acc && !print ? <AccLine f={f} /> : null}</>],
            ['st', 'Status', 'nw', f => f.accLive ? 2 : f.acc ? 1 : 0, f => f.accLive ? <span className="good">Accepted</span> : f.acc ? <span className="bad">Lapsed</span> : print ? 'Open' : <Btn cls="sm" onClick={() => accept(f.key)}>Accept risk</Btn>],
            ['sh', 'Sheet', 'nw', f => f.sheet, f => f.sheet ? <Go view={f.sheet}>{SHEET_NO[f.sheet] || f.sheet}</Go> : '']]} />
          {F.length > shown.length && !print ? <div className="acts"><button className="btn" type="button" id="fmore" onClick={() => { st.flimit = (st.flimit || 200) + 200; redraw(); }}>Show {Math.min(200, F.length - shown.length)} more</button> <button className="btn" type="button" id="fall" onClick={() => { st.flimit = 1e9; redraw(); }}>Show all {F.length}</button></div> : null}
        </div>}
      <div className="fig"><Tab n="10.2" title="Accepted risks" cap="Who accepted what, why, and when it comes back for review. An acceptance whose finding no longer appears can be removed." />
        <SortTable k="ar" rows={AR} rowAttrs={r => ({ id: r.a.id && A.kindOf(r.a.id) ? r.a.id : null })} def={{ k: 'e', d: 1 }} cols={[
          ['e', 'Review by', 'nw', r => r.a.expires || '', r => <span className={r.a.expires && r.a.expires < A.isoToday() ? 'bad' : ''}>{A.fmtD(r.a.expires)}</span>],
          ['s', 'Severity', 'nw', r => A.SEV_RANK[r.a.sev] == null ? 9 : A.SEV_RANK[r.a.sev], r => r.a.sev ? <SevTag s={r.a.sev} /> : ''],
          ['i', 'Item', '', r => r.a.id, r => <><span className="mono-muted">{r.a.id || 'Register'}</span> {r.a.title || (r.f ? r.f.title : '')}</>],
          ['o', 'Accepted by', '', r => r.a.owner, r => <>{r.a.owner}{sub(A.fmtD(r.a.date || r.a.accepted))}</>],
          ['r', 'Reason', '', r => r.a.reason, r => r.a.reason],
          ['x', 'Finding', 'nw', r => r.f ? 0 : 1, r => r.f ? muted('Still raised') : <><span className="good">Cleared</span>{print ? null : <> <Btn cls="sm" onClick={() => revoke(r.a.key)}>Remove</Btn></>}</>]]} /></div>
    </Page>);
}
