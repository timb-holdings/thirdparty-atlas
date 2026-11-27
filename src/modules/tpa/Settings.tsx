// Sheet S, the Third-Party Atlas's settings (web/js/09-settings.js), in React.
import { useRef, useState } from 'react';
import { Fld, Sel } from '../app/Forms';
import { SheetHead, Tab, TierChip, useAA, type Any } from './ui';

let rowKey = 0;

export function SettingsSheet() {
  const { A, changed } = useAA();
  const { DB } = A, m = DB.meta;
  const form = useRef<HTMLFormElement>(null);
  const [jur, setJur] = useState<{ k: number; j: Any }[]>(() => DB.jurisdictions.map((j: Any) => ({ k: rowKey++, j })));
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const CV = A.customValues(), AL = DB.meta.aliases || {}, rows: Any[] = [];
  Object.keys(A.SEM).forEach(f => {
    const seen: Record<string, 1> = {};
    Object.keys(CV[f]).concat(Object.keys(AL[f] || {})).forEach(v => { if (seen[v] || A.SEM[f].list.indexOf(v) >= 0) return; seen[v] = 1; rows.push({ f, v, n: CV[f][v] || 0, m: (AL[f] || {})[v] || '' }); });
  });
  const uses = (id: string) => DB.vendors.filter((v: Any) => v.country === id).length + DB.parties.filter((p: Any) => p.country === id).length;

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const el = form.current!, v = A.formVals(el), err: string[] = [];
    const $$ = (s: string) => Array.from(el.querySelectorAll(s)) as HTMLInputElement[];
    const val = (r: Element, s: string) => (r.querySelector(s) as HTMLInputElement).value;
    ['title', 'org', 'preparedBy', 'note'].forEach(k => { m[k] = (v[k] || '').trim(); });
    A.THRESHOLDS.forEach((x: Any) => { const n = A.num(v[x[0]]); if (n == null || n < 0) err.push(x[1] + ' must be a number of zero or more.'); else m[x[0]] = n; });
    A.TIER_ORDER.forEach((t: string) => {
      const T = m.tiers[t];
      T.name = (v['t_' + t + '_name'] || t).trim();
      ['minScore', 'assessMonths', 'monitorMonths', 'exitTestMonths'].forEach(k => { const n = A.num(v['t_' + t + '_' + k]); if (n == null || n < 0) err.push(t + ' ' + k + ' must be a number of zero or more.'); else T[k] = n; });
      T.exit = A.EXIT_NEED.indexOf(v['t_' + t + '_exit']) >= 0 ? v['t_' + t + '_exit'] : 'Required';
      T.domains = $$('.pd[data-t="' + t + '"]').filter(c => c.checked).map(c => c.value);
      T.clauses = $$('.pc[data-t="' + t + '"]').filter(c => c.checked).map(c => c.value);
    });
    for (let i = 1; i < A.TIER_ORDER.length; i++) { const a = m.tiers[A.TIER_ORDER[i - 1]], b = m.tiers[A.TIER_ORDER[i]]; if (A.num(a.minScore) <= A.num(b.minScore)) err.push(A.TIER_ORDER[i - 1] + ' needs a higher minimum score than ' + A.TIER_ORDER[i] + '.'); }
    const js: Any[] = [], jRen: Record<string, string> = {}, jDel: Record<string, 1> = {}, seenJ: Record<string, 1> = {};
    Array.from(el.querySelectorAll('#jtab .jrow')).forEach(r => {
      const o = r.getAttribute('data-orig') || '', id = A.normId(val(r, '.jid')), del = (r.querySelector('.jdel') as HTMLInputElement).checked;
      if (del) { if (o) jDel[o] = 1; return; } if (!id) { if (o || val(r, '.jname').trim()) err.push('Every country needs an ID, or tick Remove.'); return; }
      if (!A.ID_RE.test(id)) { err.push('Country ID ' + id + ' uses characters IDs cannot use.'); return; }
      if (seenJ[id]) { err.push('Country ' + id + ' is listed twice.'); return; } seenJ[id] = 1;
      js.push({ id, name: val(r, '.jname').trim() || id, risk: (r.querySelector('.jrisk') as HTMLSelectElement).value, note: val(r, '.jnote').trim() }); if (o && o !== id) jRen[o] = id;
    });
    if (err.length) { setMsg({ ok: false, t: err.join(' ') }); return; }
    DB.vendors.concat(DB.parties).forEach((o: Any) => { if (jRen[o.country]) o.country = jRen[o.country]; else if (jDel[o.country]) o.country = ''; });
    DB.jurisdictions = js;
    const al: Record<string, Record<string, string>> = {};
    Array.from(el.querySelectorAll('#atab .arow')).forEach(r => { const f = r.getAttribute('data-f')!, x = r.getAttribute('data-v')!, mm = (r.querySelector('.amap') as HTMLSelectElement).value; if (mm) (al[f] = al[f] || {})[x] = mm; });
    DB.meta.aliases = al;
    setJur(js.map(j => ({ k: rowKey++, j })));
    changed();
    setMsg({ ok: true, t: 'Applied. Save from the bar to keep it.' });
  };
  const defaults = () => { A.THRESHOLDS.forEach((x: Any) => { DB.meta[x[0]] = A.DEF_META[x[0]]; }); DB.meta.tiers = A.clone(A.DEF_TIERS); changed(); };
  const num = (name: string, v: Any, step = 'any') => <input name={name} type="number" step={step} min="0" defaultValue={v == null ? '' : v} />;
  const stamp = JSON.stringify(m);

  return (
    <div className="page" style={{ maxWidth: 'none' }}>
      <SheetHead n="S" title="Settings" lede="Everything the analyses use that is a judgement rather than a fact: tier thresholds and what each tier requires, country risk and the thresholds behind each finding. Changes apply as unsaved edits; save from the bar to keep them." />
      <form id="setf" ref={form} onSubmit={apply} key={stamp}>
        <div className="fig"><Tab n="S.1" title="Title block" />
          <div className="fg sfg">
            <Fld label="Title" wide={2}><input name="title" type="text" defaultValue={m.title} /></Fld>
            <Fld label="Client" wide={2}><input name="org" type="text" defaultValue={m.org} /></Fld>
            <Fld label="Prepared by" wide={2}><input name="preparedBy" type="text" defaultValue={m.preparedBy} /></Fld>
            <Fld label="Note shown in the empty file panel" wide={2}><input name="note" type="text" defaultValue={m.note} /></Fld>
          </div></div>
        <div className="fig"><Tab n="S.2" title="Tier policy" cap="A vendor's inherent score sets its tier: the highest tier whose minimum it reaches. The tier then sets how often it is assessed and monitored, whether it needs an exit plan, which assessment domains each cycle covers and which contract terms must be in force. Zero months means not required." />
          <table className="t opol"><thead><tr><th>Tier</th><th>Name</th><th>Minimum score</th><th>Assess every, months</th><th>Monitor every, months</th><th>Exit plan</th><th>Test exit every, months</th></tr></thead>
            <tbody>{A.TIER_ORDER.map((t: string) => {
              const T = m.tiers[t];
              return <tr key={t}><td><TierChip t={t} /> {t}</td><td><input name={'t_' + t + '_name'} type="text" defaultValue={T.name} /></td>
                {['minScore', 'assessMonths', 'monitorMonths'].map(k => <td key={k}>{num('t_' + t + '_' + k, T[k], '1')}</td>)}
                <td><Sel name={'t_' + t + '_exit'} opts={A.EXIT_NEED} val={T.exit} /></td><td>{num('t_' + t + '_exitTestMonths', T.exitTestMonths, '1')}</td></tr>;
            })}</tbody></table>
          <div className="xmw"><table className="t xm cl"><thead><tr><th>Required in each cycle or contract</th>{A.TIER_ORDER.map((t: string) => <th key={t}><TierChip t={t} /> {t}</th>)}</tr></thead><tbody>
            {A.DOMAINS.map((d: string) => <tr key={'d' + d}><td>Domain: {d}</td>{A.TIER_ORDER.map((t: string) => <td key={t}><input type="checkbox" className="pd" data-t={t} value={d} defaultChecked={(m.tiers[t].domains || []).indexOf(d) >= 0} aria-label={t + ' ' + d} /></td>)}</tr>)}
            {A.CLAUSES.map((c: Any) => <tr key={'c' + c[0]}><td>Clause: {c[1]}</td>{A.TIER_ORDER.map((t: string) => <td key={t}><input type="checkbox" className="pc" data-t={t} value={c[0]} defaultChecked={(m.tiers[t].clauses || []).indexOf(c[0]) >= 0} aria-label={t + ' ' + c[1]} /></td>)}</tr>)}
          </tbody></table></div>
          <p className="rule-note">Data protection terms are also required for any vendor that handles personal data, whatever its tier. A BAA is required where a service touches health data.</p></div>
        <div className="fig"><Tab n="S.3" title="Thresholds" />
          <div className="fg sfg">{A.THRESHOLDS.map((x: Any) => <Fld key={x[0]} label={x[1]} hint={x[2]}>{num(x[0], m[x[0]])}</Fld>)}</div></div>
        <div className="fig"><Tab n="S.4" title="Countries" cap="Where vendors and fourth parties are based, and the risk your country risk policy gives each. High adds to the inherent score and flags data held there by fourth parties; Prohibited makes a vendor T1 and raises a critical finding. Changing an ID carries through to every record." />
          <table className="t units" id="jtab"><thead><tr><th>ID</th><th>Name</th><th>Risk</th><th>Note</th><th className="r">Used</th><th>Remove</th></tr></thead>
            <tbody>{jur.map(({ k, j }) => { const n = j.id ? uses(j.id) : 0; return (
              <tr key={k} className="jrow" data-orig={j.id}><td><input type="text" className="jid" defaultValue={j.id} aria-label="Country ID" style={{ maxWidth: 80 }} /></td>
                <td><input type="text" className="jname" defaultValue={j.name} aria-label="Name" /></td><td><Sel name="jr" className="jrisk" opts={A.JUR_RISK} val={j.risk} /></td>
                <td><input type="text" className="jnote" defaultValue={j.note || ''} aria-label="Note" /></td><td className="r">{n}</td>
                <td><label className="ck"><input type="checkbox" className="jdel" /> {n ? 'Remove, clear from ' + n : 'Remove'}</label></td></tr>); })}</tbody></table>
          <div className="acts"><button className="btn sm" type="button" id="jadd" onClick={() => setJur(l => l.concat({ k: rowKey++, j: { id: '', name: '', risk: 'Low', note: '' } }))}>+ Country</button></div></div>
        <div className="fig"><Tab n="S.5" title="Your own values" cap="Every list accepts values of your own. Where a value feeds a check, say which built-in value it behaves like; until you do, the cautious default in brackets applies." />
          {rows.length ? <table className="t units" id="atab"><thead><tr><th>Field</th><th>Your value</th><th className="r">Used on</th><th>Behaves like</th></tr></thead>
            <tbody>{rows.map(r => <tr key={r.f + ':' + r.v} className="arow" data-f={r.f} data-v={r.v}><td>{A.SEM[r.f].label}</td><td><b>{r.v}</b></td><td className="r">{r.n}</td>
              <td><Sel name="al" className="amap" opts={[['', 'Not set (' + A.SEM[r.f].def + ')']].concat(A.SEM[r.f].list.map((x: string) => [x, x]))} val={r.m} /></td></tr>)}</tbody></table>
            : <p className="mono-muted">None yet. Every value in use is a built-in one.</p>}</div>
        <div className="ferr" id="serr">{msg ? (msg.ok ? <span className="good">{msg.t}</span> : msg.t) : null}</div>
        <div className="acts"><button className="btn pri" type="submit">Apply settings</button><button className="btn" type="button" id="sdef" onClick={defaults}>Restore default policy and thresholds</button></div>
      </form>
    </div>);
}
