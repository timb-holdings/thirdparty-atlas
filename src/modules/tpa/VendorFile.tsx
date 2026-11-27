// The vendor file as a page section (web/js/11-report.js, vendorFileHTML), in React.
// Sheet 09 shows it; every vendor export carries the same content.
import type { ReactNode } from 'react';
import { termText } from './Dossier';
import { Kv, ResidTag, SevTag, StateTag, TierLabel, Tiles, useAA, type Any } from './ui';

function VfTable({ heads, rows }: { heads: string[]; rows: ReactNode[] }) {
  return rows.length ? <table className="t"><thead><tr>{heads.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows}</tbody></table> : <p className="mono-muted">None.</p>;
}
const yn = (b: boolean) => b ? 'Yes' : 'No';
const muted = (t: ReactNode) => <div className="mono-muted">{t}</div>;

export function VendorFile({ vid }: { vid: string }) {
  const { A, select, print } = useAA();
  const F = A.vendorFile(vid), V = F.vendor, R = F.risk, d = F.data, D = F.dueDiligence, M = F.monitoring, X = F.exit;
  const flag = (b: boolean, t: string) => b ? <><span className="pill warn">{t}</span> </> : null;
  const row = (id: string, cls: string, cells: ReactNode, k?: number) => <tr key={k ?? id + cls} className={'row' + cls} data-sel={print ? undefined : id} onClick={print ? undefined : () => select(id)}>{cells}</tr>;
  const oi = F.issues.filter((i: Any) => i.status === 'Open' || i.status === 'In remediation');
  return (
    <div className="vf">
      <div className="vfh">
        <div><div className="sn">VENDOR FILE · {V.id}</div><h1>{V.name}</h1><p className="mono-muted">{[V.legalName, V.type, V.status, V.country && (V.country + (V.countryName ? ' ' + V.countryName : ''))].filter(Boolean).join(' · ')}</p></div>
        <div className="vfs"><TierLabel t={R.tier} /><div>Residual <ResidTag r={R.residual} /></div>
          <div>{flag(d.health, 'PHI')}{flag(d.paymentCard, 'PCI')}{flag(d.specialCategory, 'Special category')}{flag(d.regulatedActivity, 'Regulated')}</div>
          <div className="mono-muted">{A.plural(F.summary.openFindings, 'open finding') + (F.summary.worstSeverity ? ', worst ' + F.summary.worstSeverity.toLowerCase() : '')}</div></div>
      </div>
      <Tiles list={[['Inherent score', R.inherentScore, false, 'of ' + R.inherentMax], ['Services', F.services.filter((s: Any) => s.status !== 'Retired').length, false, ''],
        ['Spend', A.usd(V.annualSpendUSD), false, V.spendSharePct + '% of total'], ['Diligence', D.state, D.state === 'Overdue' || D.state === 'Never assessed', D.nextDue ? 'next ' + A.fmtD(D.nextDue) : ''],
        ['Open issues', F.summary.openIssues, F.issues.some((i: Any) => (i.status === 'Open' || i.status === 'In remediation') && i.due && i.due < A.isoToday()), ''],
        ['Exit', X.state, X.need === 'Required' && (X.state === 'No plan' || X.state === 'Draft'), X.need.toLowerCase()]]} />
      <div className="pair">
        <div className="fig"><h2><b>1</b>Vendor</h2><Kv rows={[['Business owner', V.businessOwner || <span className="bad">None</span>], ['Relationship manager', V.relationshipManager], ['Contact', V.contact],
          ['Country', V.country ? V.country + ' ' + V.countryName + ', ' + V.countryRisk.toLowerCase() + ' risk' : ''],
          ['Certifications', V.certifications.length ? V.certifications.map((c: Any, i: number) => { const l = c.expires && c.expires < A.isoToday(); return <span key={i}>{i ? '; ' : ''}<span className={l ? 'bad' : ''}>{c.name + (c.expires ? (l ? ' lapsed ' : ' to ') + A.fmtD(c.expires) : '')}</span></span>; }) : ''],
          ['Notes', V.notes]]} /></div>
        <div className="fig"><h2><b>2</b>Risk</h2>
          <table className="t"><thead><tr><th>Factor</th><th>Answer</th><th className="r">Points × weight</th></tr></thead><tbody>
            {R.factors.map((f: Any) => <tr key={f.factor}><td>{f.factor}</td><td className={f.assumed ? 'mono-muted' : ''}>{f.assumed ? 'Unknown, assumed' : f.answer}</td><td className="r">{f.points} × {f.weight} = <b>{f.score}</b></td></tr>)}
            <tr><td colSpan={2}><b>Inherent score</b>{R.floors.length ? <> <span className="mono-muted">{R.floors.join('; ')}</span></> : null}</td><td className="r"><b>{R.inherentScore}</b> of {R.inherentMax}</td></tr>
          </tbody></table>
          <Kv rows={[['Tier', <><TierLabel t={R.tier} />{R.override ? <> <span className="warnc">override from {R.computedTier}: {R.override.reason || 'no reason recorded'}</span></> : null}</>],
            ['Controls', <><StateTag s={R.controlPosition} />{R.controlNotes.length ? <> <span className="mono-muted">{R.controlNotes.join('; ')}</span></> : null}</>], ['Residual', <ResidTag r={R.residual} />],
            ['Data', <>{d.level}{d.classes.length ? <> <span className="mono-muted">{d.classes.join(', ')}</span></> : null}</>], ['System access', d.systemAccess || 'Not recorded']]} /></div>
      </div>
      <div className="fig"><h2><b>3</b>Services it supplies</h2><VfTable heads={['Service', 'Function', 'Criticality', 'RTO', 'Data', 'Status']} rows={F.services.map((s: Any) => row(s.id, '',
        <><td>{s.id + ' ' + s.name}</td><td>{s.function}</td><td>{s.criticality}</td><td>{s.rtoHours != null ? s.rtoHours + ' h' : ''}</td><td>{s.dataClasses.join(', ')}</td><td>{s.status}</td></>))} /></div>
      <div className="fig"><h2><b>4</b>Contracts and required terms</h2><VfTable heads={['Contract', 'Type', 'Status', 'Term', 'Notice by', 'A year']} rows={F.contracts.map((c: Any) => row(c.id, '',
        <><td>{c.id + ' ' + c.title}{c.location ? muted(c.location) : null}</td><td>{c.type}</td><td><StateTag s={c.status} />{c.inForce ? null : muted('not in force')}</td>
          <td>{termText(A, { start: c.start, end: c.termEnd || c.end })}{c.autoRenew ? muted('auto-renews') : null}</td><td>{c.noticeBy ? A.fmtD(c.noticeBy) : ''}</td><td>{c.annualValueUSD != null ? A.usd(c.annualValueUSD) : ''}</td></>))} />
        {F.terms.required.length ? <p className="cap" style={{ marginTop: 6 }}><b>Required for {R.tier}:</b> {F.terms.required.map((t: Any, i: number) => <span key={i}>{i ? ' · ' : ''}<span className={t.met ? 'good' : 'bad'}>{t.name + ' ' + t.position.toLowerCase()}</span></span>)}{F.terms.breachNoticeHours != null ? ' · breach notice ' + F.terms.breachNoticeHours + ' hours' : ''}</p> : null}</div>
      <div className="fig"><h2><b>5</b>Due diligence</h2>
        <p className="cap"><StateTag s={D.state} />{D.cycleMonths ? ' · every ' + A.plural(D.cycleMonths, 'month') : ''}{D.nextDue ? ' · next due ' + A.fmtD(D.nextDue) : ''}{D.domainsMissing.length ? <> · <span className="bad">not covered this cycle: {D.domainsMissing.join(', ')}</span></> : null}</p>
        <VfTable heads={['Assessment', 'Date', 'Type and method', 'Result', 'Domains', 'Evidence']} rows={D.assessments.map((a: Any) => row(a.id, '',
          <><td>{a.id}{a.status !== 'Complete' ? muted(a.status) : null}</td><td className="nw">{A.fmtD(a.date)}</td><td>{a.type}{muted(a.method + (a.assessor ? ' · ' + a.assessor : ''))}</td>
            <td>{a.rating ? <StateTag s={a.rating} /> : <span className="mono-muted">None</span>}{a.score != null ? muted('score ' + a.score) : null}</td><td>{a.domains.join(', ')}</td>
            <td>{a.evidence.length ? a.evidence.map((e: string, i: number) => <span key={i}>{i ? <br /> : null}{e}</span>) : <span className="bad">None</span>}</td></>))} /></div>
      <div className="fig"><h2><b>6</b>Remediation</h2><VfTable heads={['Issue', 'Severity', 'Owner', 'Due', 'Status']} rows={F.issues.map((i: Any, n: number) => {
        const late = (i.status === 'Open' || i.status === 'In remediation') && i.due && i.due < A.isoToday();
        return row(i.id, oi.indexOf(i) < 0 ? ' off' : '', <><td>{i.id + ' ' + i.title}</td><td><SevTag s={i.severity} /></td><td>{i.owner}</td><td className={late ? 'bad' : ''}>{i.due ? A.fmtD(i.due) : 'None'}</td><td>{i.status}</td></>, n);
      })} /></div>
      <div className="fig"><h2><b>7</b>Monitoring</h2>
        <p className="cap"><StateTag s={M.state} />{M.cadenceMonths ? ' · every ' + A.plural(M.cadenceMonths, 'month') : ''}{M.nextDue ? ' · next ' + A.fmtD(M.nextDue) : ''}</p>
        <VfTable heads={['Date', 'Type', 'Summary', 'Status']} rows={M.entries.slice(0, 10).map((e: Any) => row(e.id, '',
          <><td className="nw">{A.fmtD(e.date)}</td><td>{e.type}</td><td>{e.summary}{e.action ? muted(e.action) : null}</td><td>{e.status === 'Open' ? <span className="bad">Open</span> : e.status}</td></>))} /></div>
      <div className="fig"><h2><b>8</b>Fourth parties</h2>{F.fourthParties.noneConfirmed && !F.fourthParties.links.length ? <p>Confirmed it uses none.</p> :
        <VfTable heads={['Fourth party', 'Role', 'Country', 'Critical', 'Data', 'Approved', 'Also under']} rows={F.fourthParties.links.map((l: Any) => row(l.partyId, '',
          <><td>{l.partyId + ' ' + l.name}</td><td>{l.role}</td><td>{l.country}</td><td>{yn(l.critical)}</td><td>{yn(l.dataAccess)}</td><td><StateTag s={l.approved} /></td><td>{l.sharedWith.join(', ')}</td></>))} />}</div>
      <div className="fig"><h2><b>9</b>Exit</h2><p className="cap"><StateTag s={X.state} /> · {X.need.toLowerCase()} for {R.tier}</p>
        <VfTable heads={['Plan', 'Strategy', 'Alternative', 'Weeks', 'Status', 'Tested', 'Data return']} rows={X.plans.map((x: Any) => row(x.id, '',
          <><td>{x.id}{x.service ? muted(x.service) : null}</td><td>{x.strategy}</td><td>{x.alternative}</td><td>{x.weeksToExit != null ? x.weeksToExit : ''}</td><td><StateTag s={x.status} /></td><td>{x.tested ? A.fmtD(x.tested) : 'Never'}</td><td>{x.dataReturn}</td></>))} /></div>
      {F.history.length ? <p className="cap"><b>Tier history:</b> {F.history.slice(0, 10).map((x: Any) => 'Rev. ' + x.revision + ' ' + x.tier + ', ' + String(x.residual).toLowerCase()).join(' · ')}</p> : null}
      <div className="fig"><h2><b>10</b>Findings</h2><VfTable heads={['Ref', 'Severity', 'Item', 'Finding', 'Status']} rows={F.findings.map((f: Any, n: number) => row(f.item || vid, f.status === 'Accepted' ? ' off' : '',
        <><td className="nw">{f.ref}</td><td><SevTag s={f.severity} /></td><td className="nw">{f.item}</td><td><b>{f.title}</b>{f.detail ? <div className="evl">{f.detail}</div> : null}</td>
          <td>{f.status}{f.acceptedBy ? muted(f.acceptedBy + ' to ' + A.fmtD(f.reviewBy)) : null}</td></>, n))} /></div>
      <p className="rule-note">Generated {A.fmtD(F.generated)} from {F.organisation}, register revision {F.revision}. Worked out from the register by fixed rules; the same register always gives the same file. Schema {F.schema}.</p>
    </div>);
}
