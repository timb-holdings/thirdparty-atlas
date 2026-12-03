// The Third-Party Atlas's file panel (web/js/04-dossier.js), in React.
import { Fragment, type ReactNode } from 'react';
import { AccLine, AddBtn, Btn, Go, Kv, Lnk, LnkL, Pill, ResidTag, Sec, SevTag, StateTag, TierChip, TierLabel, VFile, VLink, useAA, type Any } from './ui';

export function Dossier() {
  const { A, st } = useAA();
  if (!A.kindOf(st.sel)) return <EmptyDossier />;
  return <DossierBody id={st.sel} />;
}

function EmptyDossier() {
  const { A } = useAA();
  const K = A.kpiData();
  return (
    <div className="empty"><h3>Select anything on the sheet</h3>
      <p>Its file opens here: what the vendor supplies, how risky it is, what diligence and contracts show, and what is missing.</p>
      <ol><li><b>Select a fourth party</b> on the map to see every vendor that leans on it.</li>
        <li><Go view="tiering">Sheet 03</Go> shows how each tier was reached, factor by factor.</li>
        <li><Go view="vendors">Sheet 09</Go> holds a file for each vendor, ready to export into a GRC system.</li></ol>
      <p className="rule-note">{A.plural(K.F.length, 'open finding') + (K.acc ? ', ' + K.acc + ' accepted' : '') + ' on this register. ' + (A.DB.meta.note || '')}</p>
    </div>);
}

function Head({ id, kindText, pills }: { id: string; kindText: string; pills: ReactNode[] }) {
  const { A, openForm, print, spine, openSpine } = useAA();
  const sp = spine(id);
  return (
    <div className="hd">
      <div className="kind"><span>{kindText} · {id}</span><span>
        {print ? null : <>{sp ? <Btn cls="sm" tip="Open the record this maps to in the spine" onClick={() => openSpine(sp)}>Spine</Btn> : null}{' '}
          <Btn cls="sm" onClick={() => openForm(A.kindOf(id), id)}>Edit</Btn></>}</span></div>
      <h3>{A.nameOf(id)}</h3>
      <div className="pills">{pills.filter(Boolean).map((p, i) => <Fragment key={i}>{p}</Fragment>)}</div>
    </div>);
}

function RecList({ list, line, empty }: { list: Any[]; line(o: Any): ReactNode; empty?: string }) {
  if (!list.length) return <p className="mono-muted">{empty || 'None'}</p>;
  return <div className="lst">{list.map(o => <div className="li" key={o.id}><Lnk id={o.id} /> <span>{line(o)}</span></div>)}</div>;
}

export function FindingsBlock({ id, vid }: { id: string; vid?: string }) {
  const { A, print } = useAA();
  const f = A.findings().filter((x: Any) => vid ? (x.vid === vid || x.id === vid) : x.id === id);
  if (!f.length) return null;
  return <>{f.map((x: Any) => (
    <div key={x.key} className={'fnd' + (x.accLive ? ' accd' : '')}><SevTag s={x.sev} /> <b>{x.title}</b>{x.id && x.id !== id ? <> <span className="mono-muted"><Lnk id={x.id} /></span></> : null}
      {x.detail ? <div className="evl">{x.detail}</div> : null}{print ? null : <AccLine f={x} />}</div>))}</>;
}

export function JurLabel({ j }: { j: string }) {
  const { A } = useAA();
  const J = A.jur(j);
  if (!j) return <span className="mono-muted">Not recorded</span>;
  return <>{j}{J ? <> {J.name} <span className={J.risk === 'Low' ? 'mono-muted' : 'bad'}>{J.risk.toLowerCase()} risk</span></> : <> <span className="bad">not in Settings</span></>}</>;
}
export function EvList({ list }: { list: string[] }) {
  return list && list.length ? <ul className="evd">{list.map((e, i) => <li key={i}>{/^https?:\/\//i.test(e) ? <a href={e} target="_blank" rel="noopener noreferrer">{e}</a> : e}</li>)}</ul> : <span className="bad">None linked</span>;
}
const em = (t: string) => <em className="mono-muted">{t}</em>;

/* the one-line descriptions under each list (svcLine, ctLine and the rest) */
export function useLines() {
  const { A } = useAA();
  const svc = (s: Any) => <>{s.name} {em([s.function, s.criticality, s.status !== 'Active' ? s.status.toLowerCase() : ''].filter(Boolean).join(' · '))}</>;
  const ct = (c: Any) => <>{c.title || c.type || 'Contract'} {em([c.type, c.status, A.termEnd(c) ? 'to ' + A.fmtD(A.termEnd(c)) : '', c.autoRenew ? 'auto-renews' : ''].filter(Boolean).join(' · '))}</>;
  const as = (a: Any) => <>{(a.type || 'Assessment') + ', ' + A.fmtD(a.date)} {em([a.status !== 'Complete' ? a.status.toLowerCase() : '', a.rating, a.score != null ? 'score ' + a.score : ''].filter(Boolean).join(' · '))}</>;
  const is = (i: Any) => <><SevTag s={i.severity} /> {A.trunc(i.title || '', 70)} {em([i.status, i.due ? 'due ' + A.fmtD(i.due) : ''].filter(Boolean).join(' · '))}</>;
  const ev = (e: Any) => <>{A.fmtD(e.date) + ' ' + (e.type || '')} {em(A.trunc(e.summary || '', 60) + (e.status === 'Open' ? ' · open' : ''))}</>;
  const sub = (s: Any) => { const p = A.party(s.party) || {}; return <>{(p.name || s.party) + (s.role ? ', ' + s.role : '')} {em([s.critical ? 'critical' : '', s.dataAccess ? 'data' : '', s.approved === 'Yes' ? 'approved' : 'approval ' + String(s.approved).toLowerCase()].filter(Boolean).join(' · '))}</>; };
  return { svc, ct, as, is, ev, sub };
}

/** a contract's term in words, whichever dates are known */
export function termText(A: Any, c: Any) {
  const e = c.end ? A.fmtD(c.end) : '', s = c.start ? A.fmtD(c.start) : '';
  return s && e ? s + ' to ' + e : s ? 'From ' + s + ', open-ended' : e ? 'Until ' + e + ', start not recorded' : 'Not recorded';
}

/** dossierHTML */
export function DossierBody({ id }: { id: string }) {
  const { A, exportDialog, print } = useAA();
  const k = A.kindOf(id), o = A.anyObj(id), L = useLines();
  const n = (x: number) => String(x);
  const body: ReactNode[] = [];
  // the findings section shows only when the record has findings, accepted ones included
  const F = (fid: string) => A.findings().some((x: Any) => x.id === fid) ? <Sec key="f" title="Findings" n={n(A.findingsFor(fid).length)}><FindingsBlock id={fid} /></Sec> : null;
  if (k === 'vendor') {
    const t = A.tierFor(id), I = A.inherent(id), RS = A.residual(id), D = A.ddState(id), M = A.monState(id), X = A.exitState(id), C = A.terms(id), DL = A.dataLevel(id), gaps = A.clauseGaps(id);
    body.push(<Head key="h" id={id} kindText="Vendor" pills={[<Pill><TierLabel t={t} /></Pill>, <Pill>Residual {RS.rating.toLowerCase()}</Pill>, <Pill>{o.status || ''}</Pill>, o.type ? <Pill>{o.type}</Pill> : null, o.country ? <Pill>{o.country}</Pill> : null]} />);
    if (!print) body.push(<section key="a"><div className="acts" style={{ margin: 0 }}><VFile vid={id}>Open vendor file</VFile><Btn cls="sm" onClick={() => exportDialog(id)}>Export</Btn></div></section>);
    const sp = A.spendInfo(id), tot = A.totalSpend();
    body.push(<Sec key="1" title="Details"><Kv rows={[['Business owner', o.owner ? o.owner : <span className="bad">None</span>], ['Relationship manager', o.manager || ''], ['Legal name', o.legalName || ''], ['Country', <JurLabel j={o.country} />],
      ['Contact', o.contact || ''], ['Annual spend', <>{A.usd(A.spend(id))} <span className="mono-muted">{sp.basis.toLowerCase() + (tot ? ', ' + Math.round(A.spend(id) / tot * 100) + '% of total' : '')}</span></>],
      ['Certifications', A.certs(o).length ? A.certs(o).map((c: Any, i: number) => { const lapsed = c.expires && c.expires < A.isoToday(); return <Fragment key={i}>{i ? '; ' : ''}<span className={lapsed ? 'bad' : ''}>{c.name + (c.expires ? ' ' + (lapsed ? 'lapsed ' : 'to ') + A.fmtD(c.expires) : '')}</span></Fragment>; }) : ''],
      ['Notes', o.notes || '']]} /></Sec>);
    body.push(<Sec key="2" title="Risk"><Kv rows={[['Inherent', <>{I.score + ' of ' + I.max} gives {I.tier}{o.tierOverride ? <> <b>overridden to {o.tierOverride}</b></> : null}{I.floors.length ? <> <span className="mono-muted">{I.floors.join('; ')}</span></> : null}</>],
      ['Data', <>{DL.level || 'Not recorded'}{DL.classes.length ? <> <span className="mono-muted">{DL.classes.join(', ')}</span></> : null}</>],
      ['Controls', <><StateTag s={RS.pos} />{RS.why.length ? <> <span className="mono-muted">{RS.why.join('; ')}</span></> : null}</>], ['Residual', <ResidTag r={RS.rating} />]]} /></Sec>);
    body.push(<Sec key="3" title="Programme"><Kv rows={[['Due diligence', <><StateTag s={D.state} />{D.due ? <> <span className="mono-muted">due {A.fmtD(D.due)}</span></> : null}</>],
      ['Contract terms', C.contracts.length ? (gaps.length ? <><span className="bad">{A.plural(gaps.length, 'gap')}</span> <span className="mono-muted">{gaps.map((g: string) => A.CLAUSE_NAME[g]).join(', ')}</span></> : <span className="good">All required terms in place</span>) : <span className="bad">No contract in force</span>],
      ['Monitoring', <><StateTag s={M.state} />{M.due ? <> <span className="mono-muted">next {A.fmtD(M.due)}</span></> : null}</>],
      ['Exit', <><StateTag s={X.state} /> <span className="mono-muted">{X.need.toLowerCase()} for {t}</span></>]]} /></Sec>);
    const add = (kind: string, text: string) => print ? null : <AddBtn kind={kind} pre={'vendor:' + id}>+ {text}</AddBtn>;
    body.push(<Sec key="4" title="Services" n={n(A.servicesOf(id).length)}><RecList list={A.servicesOf(id)} line={L.svc} empty="No services" />{add('svc', 'Service')}</Sec>);
    body.push(<Sec key="5" title="Contracts" n={n(A.contractsOf(id).length)}><RecList list={A.contractsOf(id)} line={L.ct} empty="No contracts" />{add('contract', 'Contract')}</Sec>);
    body.push(<Sec key="6" title="Assessments" n={n(A.assessmentsOf(id).length)}><RecList list={A.assessmentsOf(id)} line={L.as} empty="None" />{add('assess', 'Assessment')}</Sec>);
    const oi = A.issuesOf(id).filter(A.openIssue);
    body.push(<Sec key="7" title="Open issues" n={n(oi.length)}><RecList list={oi} line={L.is} empty="None open" />{add('issue', 'Issue')}</Sec>);
    body.push(<Sec key="8" title="Monitoring" n={n(A.eventsOf(id).length)}><RecList list={A.eventsOf(id).slice(0, 6)} line={L.ev} empty="Nothing logged" />{add('event', 'Monitoring entry')}</Sec>);
    body.push(<Sec key="9" title="Fourth parties" n={n(A.subsOf(id).length)}>{o.noSubs && !A.subsOf(id).length ? <p className="mono-muted">Confirmed it uses none.</p> : <RecList list={A.subsOf(id)} line={L.sub} empty="None recorded" />}{add('sub', 'Fourth party')}</Sec>);
    body.push(<Sec key="10" title="Exit plans" n={n(A.exitsOf(id).length)}><RecList list={A.exitsOf(id)} line={x => <>{x.strategy || 'Plan'} {em([x.status, x.weeks != null ? x.weeks + ' weeks' : '', x.tested ? 'tested ' + A.fmtD(x.tested) : ''].filter(Boolean).join(' · '))}</>} empty="None" />{add('exit', 'Exit plan')}</Sec>);
    const TH = A.tierHistory(id);
    if (TH.length) body.push(<Sec key="11" title="Tier history" n={n(TH.length)}><div className="lst">{TH.slice(0, 8).map((x: Any, i: number) => {
      const prev = TH[i + 1], moved = prev && (prev.tier !== x.tier || prev.residual !== x.residual);
      return <div className="li" key={i}><span className="mono-muted">Rev. {x.revision} · {A.fmtD(x.date)}</span> <span className={moved ? 'warnc' : ''}>{x.tier + ', residual ' + String(x.residual).toLowerCase() + (x.score != null ? ', score ' + x.score : '')}</span></div>;
    })}</div></Sec>);
    const nf = A.findings().filter((x: Any) => x.vid === id || x.id === id).length;
    body.push(<Sec key="f" title="Findings" n={n(nf)}>{nf ? <FindingsBlock id={id} vid={id} /> : <p className="good">None open.</p>}</Sec>);
  } else if (k === 'svc') {
    body.push(<Head key="h" id={id} kindText="Service" pills={[o.criticality ? <Pill>{o.criticality}</Pill> : null, <Pill>{o.status}</Pill>, o.function ? <Pill>{o.function}</Pill> : null]} />);
    body.push(<Sec key="1" title="Details"><Kv rows={[['Vendor', <VLink vid={o.vendor} />], ['Business function', o.function || ''], ['Owner', o.owner || ''], ['RTO', o.rto != null ? o.rto + ' hours' : ''],
      ['Data', (o.dataClasses || []).join(', ') || 'None recorded'], ['Source', o.src || ''], ['Description', o.description || ''], ['Notes', o.notes || '']]} /></Sec>);
    const ex = A.DB.exits.filter((x: Any) => x.service === id);
    if (ex.length) body.push(<Sec key="2" title="Exit plans" n={n(ex.length)}><RecList list={ex} line={x => x.strategy + ' · ' + x.status} /></Sec>);
    body.push(F(id));
  } else if (k === 'contract') {
    const nb = A.noticeBy(o), req = A.vendor(o.vendor) ? A.requiredClauses(o.vendor) : [];
    body.push(<Head key="h" id={id} kindText="Contract" pills={[<Pill>{o.type || ''}</Pill>, <Pill>{o.status || ''}</Pill>, A.inForce(o) ? <Pill><span className="good">in force</span></Pill> : <Pill><span className="bad">not in force</span></Pill>]} />);
    body.push(<Sec key="1" title="Details"><Kv rows={[['Vendor', <VLink vid={o.vendor} />], ['Term', termText(A, o)], ['Current term ends', A.termEnd(o) && A.termEnd(o) !== o.end ? A.fmtD(A.termEnd(o)) : ''],
      ['Auto-renews', o.autoRenew ? 'Yes, ' + A.plural(A.num(o.renewMonths) || 12, 'month') + ' at a time' : 'No'],
      ['Notice', o.noticeDays != null ? <>{A.plural(o.noticeDays, 'day')}{nb ? <> <span className="mono-muted">give by {A.fmtD(nb)}</span></> : null}</> : ''],
      ['Annual value', o.annualValue != null ? A.usd(o.annualValue) : ''], ['Breach notice', o.breachNoticeHours != null ? o.breachNoticeHours + ' hours' : ''], ['Owner', o.owner || ''], ['Where it is kept', o.link || ''], ['Notes', o.notes || '']]} /></Sec>);
    body.push(<Sec key="2" title="Clauses"><div className="lst">{A.CLAUSES.map((c: Any) => <div className="li" key={c[0]}><span>{c[1]}{req.indexOf(c[0]) >= 0 ? <> <em className="mono-muted">required</em></> : null}</span> <StateTag s={o[c[0]]} /></div>)}</div></Sec>);
    body.push(F(id));
  } else if (k === 'assess') {
    body.push(<Head key="h" id={id} kindText="Assessment" pills={[<Pill>{o.status}</Pill>, o.rating ? <Pill><StateTag s={o.rating} /></Pill> : null, o.score != null ? <Pill>Score {o.score}</Pill> : null]} />);
    body.push(<Sec key="1" title="Details"><Kv rows={[['Vendor', <VLink vid={o.vendor} />], ['Date', A.fmtD(o.date)], ['Type', o.type || ''], ['Method', o.method || ''], ['Assessor', o.assessor || ''], ['Domains', (o.domains || []).join(', ')], ['Summary', o.summary || '']]} /></Sec>);
    body.push(<Sec key="2" title="Evidence" n={n((o.evidence || []).length)}><EvList list={o.evidence} /></Sec>);
    const ri = A.DB.issues.filter((i: Any) => i.assessment === id);
    body.push(<Sec key="3" title="Issues raised" n={n(ri.length)}><RecList list={ri} line={L.is} />{print ? null : <AddBtn kind="issue" pre={'vendor:' + o.vendor + ';assessment:' + id}>+ Issue</AddBtn>}</Sec>);
    body.push(F(id));
  } else if (k === 'issue') {
    body.push(<Head key="h" id={id} kindText="Issue" pills={[<Pill><SevTag s={o.severity} /></Pill>, <Pill>{o.status}</Pill>]} />);
    body.push(<Sec key="1" title="Details"><Kv rows={[['Vendor', <VLink vid={o.vendor} />], ['From', o.assessment ? <LnkL id={o.assessment} /> : ''], ['Owner', o.owner ? o.owner : <span className="bad">None</span>], ['Raised', A.fmtD(o.raised)],
      ['Risk accepted by', o.status === 'Risk accepted' ? <>{o.acceptedBy ? o.acceptedBy : <span className="bad">No one</span>}{o.reviewBy ? <> <span className={o.reviewBy < A.isoToday() ? 'bad' : 'mono-muted'}>review by {A.fmtD(o.reviewBy)}</span></> : <> <span className="bad">no review date</span></>}</> : ''],
      ['Due', o.due ? <>{A.fmtD(o.due)}{A.openIssue(o) && o.due < A.isoToday() ? <> <span className="bad">overdue</span></> : null}</> : <span className="bad">None</span>], ['Closed', o.closed ? A.fmtD(o.closed) : ''], ['Notes', o.notes || '']]} /></Sec>);
    body.push(<Sec key="2" title="Evidence" n={n((o.evidence || []).length)}><EvList list={o.evidence} /></Sec>);
    body.push(F(id));
  } else if (k === 'event') {
    body.push(<Head key="h" id={id} kindText="Monitoring entry" pills={[<Pill>{o.type || ''}</Pill>, <Pill>{o.severity}</Pill>, <Pill>{o.status}</Pill>]} />);
    body.push(<Sec key="1" title="Details"><Kv rows={[['Vendor', <VLink vid={o.vendor} />], ['Date', A.fmtD(o.date)], ['Summary', o.summary || ''], ['Action', o.action || ''], ['Owner', o.owner || '']]} /></Sec>);
    body.push(<Sec key="2" title="Evidence" n={n((o.evidence || []).length)}><EvList list={o.evidence} /></Sec>);
    body.push(F(id));
  } else if (k === 'party') {
    const U = A.usersOf(id);
    body.push(<Head key="h" id={id} kindText="Fourth party" pills={[<Pill>{o.category || 'Other'}</Pill>, o.country ? <Pill>{o.country}</Pill> : null, A.partyVendor(o) ? <Pill>also a direct vendor</Pill> : null]} />);
    body.push(<Sec key="1" title="Details"><Kv rows={[['Country', <JurLabel j={o.country} />], ['Direct vendor record', A.partyVendor(o) ? <VLink vid={o.vendor} /> : ''], ['Notes', o.notes || '']]} /></Sec>);
    body.push(<Sec key="2" title="Vendors that rely on it" n={n(U.length)}><RecList list={U} line={s => { const v = A.vendor(s.vendor) || {}; return <><TierChip t={A.tierFor(s.vendor)} /> {v.name || s.vendor} {em([s.role, s.critical ? 'critical' : '', s.approved === 'Yes' ? 'approved' : 'approval ' + String(s.approved).toLowerCase()].filter(Boolean).join(' · '))}</>; }} empty="None" />{print ? null : <AddBtn kind="sub" pre={'party:' + id}>+ Vendor that relies on it</AddBtn>}</Sec>);
    body.push(F(id));
  } else if (k === 'sub') {
    body.push(<Head key="h" id={id} kindText="Subcontracting link" pills={[o.critical ? <Pill>critical</Pill> : null, o.dataAccess ? <Pill>handles data</Pill> : null, <Pill>approval {String(o.approved).toLowerCase()}</Pill>]} />);
    body.push(<Sec key="1" title="Details"><Kv rows={[['Vendor', <VLink vid={o.vendor} />], ['Fourth party', o.party ? <LnkL id={o.party} /> : ''], ['Role', o.role || ''], ['Notes', o.notes || '']]} /></Sec>);
    body.push(F(id));
  } else if (k === 'exit') {
    body.push(<Head key="h" id={id} kindText="Exit plan" pills={[<Pill>{o.status}</Pill>, o.strategy ? <Pill>{o.strategy}</Pill> : null]} />);
    body.push(<Sec key="1" title="Details"><Kv rows={[['Vendor', <VLink vid={o.vendor} />], ['Service', o.service ? <LnkL id={o.service} /> : 'All services'], ['Alternative', o.alternative || ''], ['Triggers', o.triggers || ''],
      ['Data return', o.dataReturn || ''], ['Time to exit', o.weeks != null ? A.plural(o.weeks, 'week') : ''], ['Owner', o.owner || ''], ['Approved', o.approved ? A.fmtD(o.approved) : ''], ['Tested', o.tested ? A.fmtD(o.tested) : 'Never'], ['Summary', o.summary || '']]} /></Sec>);
    body.push(F(id));
  }
  return <div className="dz">{body}</div>;
}
