// The Third-Party Atlas's import (web/js/10-import.js), in React: a sibling atlas's
// export (Data Flow Atlas or Application Atlas JSON) or a CSV, planned by the atlas's
// own planSibling and planImport and applied only on request.
import { useRef, useState } from 'react';
import { Fld, Modal, Sel } from '../app/Forms';
import { useAA, type Any } from './ui';

function SiblingSummary({ P }: { P: Any }) {
  const { A } = useAA();
  const L = P.log, c = (x: Any, w: string) => A.plural(x[0], 'new ' + w) + (x[1] ? ', ' + x[1] + ' refreshed' : '');
  return (
    <div className="iprev"><b>{A.SIB_NAME[P.kind]}</b>. {A.plural(L.vNew.length, 'new vendor') + ', ' + A.plural(L.vMatch.length, 'matched by name') + (L.vSame ? ', ' + L.vSame + ' already linked' : '') + '; ' + c(L.svc, 'service') + '; ' + c(L.ct, 'contract') + '; ' + c(L.as, 'assessment') + '; ' + c(L.fp, 'fourth party') + '; ' + c(L.sc, 'subcontracting link') + '.'}
      {L.vMatch.length ? <><br />Matched: {L.vMatch.slice(0, 10).join(', ') + (L.vMatch.length > 10 ? '…' : '')}</> : null}
      {L.vNew.length ? <><br />New: {L.vNew.slice(0, 10).join(', ') + (L.vNew.length > 10 ? '…' : '')}</> : null}
      {P.made.length ? <><br />Also created: {P.made.join(', ')}</> : null}
      {L.changes.length ? <details open><summary>{A.plural(L.changes.length, 'field')} updated from the sibling</summary><ul className="iw">{L.changes.slice(0, 40).map((x: string, i: number) => <li key={i}>{x}</li>)}{L.changes.length > 40 ? <li>…</li> : null}</ul></details> : null}
      {L.kept.length ? <details open><summary>{A.plural(L.kept.length, 'edit')} of yours kept</summary><ul className="iw">{L.kept.slice(0, 40).map((x: string, i: number) => <li key={i} className="warnc">{x}</li>)}</ul></details> : null}
      {P.warn.length ? <ul className="iw">{P.warn.slice(0, 30).map((w: string, i: number) => <li key={i} className="bad">{w}</li>)}</ul> : null}
      <p className="rule-note">Records that came from the sibling carry its reference, so importing again refreshes them instead of adding copies. Vendor fields you have filled in are kept, and so is any field you changed since the last import unless you tick the box below; tiering answers, diligence results and contract terms stay yours to record.</p>
    </div>);
}

export function ImportDialog({ close }: { close(): void }) {
  const { A, changed, flash, desktop, saveFile, openText } = useAA();
  const form = useRef<HTMLFormElement>(null);
  const [plan, setPlan] = useState<Any>(null);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [opened, setOpened] = useState<string | null>(null);
  const kinds = Object.keys(A.CSV_KIND_NAME);
  const template = async (k: string) => {
    try { const p = await saveFile('template-' + A.CSV_KIND_NAME[k].replace(/\s+/g, '-') + '.csv', A.templateCSV(k)); setErr(''); if (p) setNote((desktop ? 'Saved ' : 'Exported ') + p + '.'); }
    catch (e) { setErr(String(e)); }
  };
  const readText = (): Promise<string> => {
    const el = form.current!, f = (el.querySelector('input[name=file]') as HTMLInputElement | null)?.files?.[0], t = (el.querySelector('textarea[name=text]') as HTMLTextAreaElement).value;
    if (f) return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsText(f); });
    if (opened) return Promise.resolve(opened);
    return Promise.resolve(t);
  };
  const preview = (e?: React.FormEvent) => {
    e?.preventDefault(); setErr(''); setNote('');
    readText().then(raw => {
      const text = String(raw || '').replace(/^\uFEFF/, '');
      if (!text.trim()) { setErr('Choose a file or paste something.'); return; }
      const el = form.current!, want = (el.querySelector('select[name=kind]') as HTMLSelectElement).value, prefer = (el.querySelector('input[name=prefer]') as HTMLInputElement).checked;
      let json = null;
      if (want === 'sib' || (want === 'auto' && /^\s*[[{]/.test(text))) { try { json = JSON.parse(text); } catch (x) { setErr('Not valid JSON: ' + (x as Error).message); setPlan(null); return; } }
      if (json) { const p = A.planSibling(json, { prefer }); p.sib = true; if (p.error) { setErr(p.error); setPlan(null); return; } setPlan(p); return; }
      const p = A.planImport(text, want);
      if (p.error) { setErr(p.error); setPlan(null); return; }
      setPlan(p);
    }, er => setErr('Could not read the file: ' + er));
  };
  const go = () => {
    if (!plan || plan.error || plan.blocked) return;
    const n = plan.sib ? plan.log.vNew.length + plan.log.vMatch.length + plan.log.vSame : plan.add + plan.upd;
    plan.db.history = A.DB.history; A.DB = plan.db;
    close(); changed(); flash('Imported ' + (plan.sib ? A.plural(n, 'vendor') + ' from the ' + A.SIB_NAME[plan.kind] : A.plural(n, 'row')) + ' as unsaved changes.');
  };
  const choose = async () => { const t = await openText('Choose a JSON or CSV file', '*.json;*.csv'); if (t) setOpened(t); };
  return (
    <Modal>
      <div className="mhd"><span className="sn">IMPORT</span><h3>Import vendors and their records</h3></div>
      <form id="imf" ref={form} onSubmit={preview}>
        <div className="fg">
          <Fld label="File" wide={2}>{desktop ? <button type="button" className="btn" onClick={choose}>{opened ? 'File loaded' : 'Choose a JSON or CSV file'}</button> : <input type="file" name="file" accept=".json,.csv,application/json,text/csv" />}</Fld>
          <Fld label="The file holds" wide={2}><Sel name="kind" opts={[['auto', 'Work it out'], ['sib', 'A sibling atlas export (JSON)']].concat(kinds.map(k => [k, 'CSV of ' + A.CSV_KIND_NAME[k]]))} val="auto" /></Fld>
          <Fld label="Or paste it here" wide={4}><textarea name="text" rows={5} placeholder="JSON from the Data Flow Atlas or Application Atlas, or CSV with a header row" /></Fld>
        </div>
        <p className="rule-note">From the Data Flow Atlas: export its register (Sheet A) or a vendor file. Vendors arrive with the systems they run as services, the data classes those hold, DPA and BAA status and sub-processors as fourth parties. From the Application Atlas: export its register (Sheet A). Vendors arrive with the applications and infrastructure services they support, their criticality and RTO, and their contracts. CSV rows match existing records by ID, then by name. Nothing changes until you apply.</p>
        <div className="macts" style={{ paddingTop: 0 }}><span className="mono-muted">CSV templates:</span>{kinds.map(k => <button key={k} className="btn sm" type="button" onClick={() => template(k)}>{A.CSV_KIND_NAME[k]}</button>)}</div>
        <label className="ck" style={{ margin: '0 14px' }}><input type="checkbox" name="prefer" onChange={() => { if (plan && plan.sib) preview(); }} /> On a repeat import, take the sibling's values over fields I have changed</label>
        <div id="iprev">
          {note ? <div className="iprev good">{note}</div> : null}
          {plan && plan.sib ? <><SiblingSummary P={plan} />{plan.blocked ? <p className="bad">The register would not validate after this import, so it cannot be applied.</p> : null}</> : null}
          {plan && !plan.sib ? <div className="iprev"><b>{A.CSV_KIND_NAME[plan.kind]}</b>: {A.plural(plan.rows, 'row')}, {A.plural(plan.cols, 'column')} recognised. {A.plural(plan.add, 'new record')}, {A.plural(plan.upd, 'update')}.
            {plan.stubs.length ? <><br />{A.plural(plan.stubs.length, 'stub')} for names not in the register: {plan.stubs.slice(0, 8).join(', ') + (plan.stubs.length > 8 ? '…' : '')}</> : null}
            {plan.made.length ? <><br />Also created: {plan.made.slice(0, 8).join(', ') + (plan.made.length > 8 ? '…' : '')}</> : null}
            {plan.warn.length ? <ul className="iw">{plan.warn.slice(0, 40).map((w: string, i: number) => <li key={i} className="bad">{w}</li>)}</ul> : null}
            {plan.blocked ? <p className="bad">The register would not validate after this import, so it cannot be applied. Fix the rows above and try again.</p> : null}</div> : null}
        </div>
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" onClick={close}>Cancel</button><button className="btn" type="submit">Preview</button>
          <button className="btn pri" type="button" disabled={!plan || plan.blocked} onClick={go}>Apply import</button></div>
      </form>
    </Modal>);
}
