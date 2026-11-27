// The Third-Party Atlas's entry forms (web/js/05-forms.js), in React. The atlas's
// own FIELDS drive add, edit and validation; the accept-risk form is the kit's.
import { useRef, useState } from 'react';
import { Fld, Modal, Sel } from '../app/Forms';
import { Combo, Multi, RefSel } from '../kit/forms';
import { useAA, type Any } from './ui';
export { AcceptForm } from '../app/Forms';

export function RecordForm({ kind, id, pre, close }: { kind: string; id: string | null; pre?: string; close(): void }) {
  const { A, st, changed } = useAA();
  const form = useRef<HTMLFormElement>(null);
  const [err, setErr] = useState('');
  const [armed, setArmed] = useState(false);
  const { DB } = A;
  const list = DB[A.KIND_LIST[kind]], o = id ? A.byId(list, id) : null, isNew = !o;
  const [v] = useState(() => {
    const x = o ? A.clone(o) : Object.assign({ id: A.nextIdAll(kind) }, A.newDefaults(kind));
    if (isNew && pre) String(pre).split(';').forEach(p => { const i = p.indexOf(':'); if (i > 0) x[p.slice(0, i)] = p.slice(i + 1); });
    return x;
  });
  const del = () => {
    const refs = A.referencesTo(id);
    if (!armed) {
      setArmed(true);
      setErr(refs.length ? (kind === 'vendor' || kind === 'party' ? 'Also removes ' + A.plural(refs.length, 'record') + ': ' : 'Also clears it from ' + A.plural(refs.length, 'record') + ': ') + refs.slice(0, 8).join(', ') + (refs.length > 8 ? '…' : '') + '.' : 'Removes it from the register. You can discard before saving.');
      return;
    }
    A.removeRecord(kind, id); close(); if (st.sel === id) st.sel = null; changed();
  };
  const clall = (v0: string) => { A.CLAUSE_KEYS.forEach((k: string) => { const se = form.current?.querySelector('select[name="' + k + '"]') as HTMLSelectElement | null; if (se && se.value === 'Unknown') se.value = v0; }); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const fv = A.formVals(form.current), errs: string[] = [];
    const nid = o ? o.id : A.normId(fv.id);
    if (!nid) errs.push('ID is required.');
    else if (!o && !A.ID_RE.test(nid)) errs.push('IDs use letters, digits, dots, hyphens and underscores, for example VN-10.');
    if (!o && nid && A.kindOf(nid)) errs.push('ID ' + nid + ' is already in use.');
    const rec = o ? A.clone(o) : {};
    A.FIELDS[kind].forEach((f: Any) => {
      const k = f[0], lab = f[1], t = f[2], x = f[3] || {}; if (k === 'id') return;
      const val = fv[k];
      if (t === 'num') { if (val === '' || val == null) rec[k] = null; else if (isNaN(+val)) errs.push(lab + ' must be a number.'); else if (+val < 0) errs.push(lab + ' cannot be negative.'); else rec[k] = +val; }
      else if (t === 'bool') rec[k] = !!val;
      else if (t === 'multi') rec[k] = val || [];
      else if (t === 'combo') { const cv = (val == null ? '' : String(val)).trim(); rec[k] = cv ? A.canon(cv, x.opts.length ? x.opts : A.usedValues(kind, k)) : ((A.NEW_DEFAULTS[kind] || {})[k] || ''); }
      else if (t === 'area' && k === 'evidence') rec[k] = A.evidenceList(val);
      else rec[k] = (val == null ? '' : String(val)).trim();
      if (x.req && (rec[k] === '' || rec[k] == null)) errs.push(lab + ' is required.');
    });
    if (kind === 'assess') { if (rec.score != null && rec.score > 100) errs.push('Score runs from 0 to 100.'); if (rec.status === 'Complete' && !rec.date) errs.push('A completed assessment needs its date.'); }
    if (kind === 'contract' && rec.start && rec.end && rec.end < rec.start) errs.push('The contract ends before it starts.');
    if (kind === 'issue' && rec.status === 'Closed' && !rec.closed) rec.closed = A.isoToday();
    if (kind === 'issue' && rec.status === 'Risk accepted') {
      if (!(rec.acceptedBy || '').trim()) errs.push('Say who accepts the risk.');
      if (!rec.reviewBy) errs.push('Set a date to review the acceptance.'); else if (rec.reviewBy < A.isoToday()) errs.push('The review date is in the past.'); else if (A.daysTo(rec.reviewBy) > 731) errs.push('Review it within two years.');
      if (!(rec.notes || '').trim()) errs.push('Give the reason in Notes.');
    }
    if (kind === 'contract' && rec.renewMonths != null && rec.renewMonths < 1) errs.push('A renewal term is at least one month.');
    if (kind === 'sub' && rec.vendor && rec.party && DB.subs.some((s: Any) => s.id !== nid && s.vendor === rec.vendor && s.party === rec.party)) errs.push('That vendor already has a link to this fourth party.');
    if (kind === 'vendor' && rec.tierOverride && !(rec.overrideReason || '').trim() && A.TIER_ORDER.indexOf(rec.tierOverride) > A.TIER_ORDER.indexOf(A.inherentOf(rec, o))) errs.push('Give a reason for working to a lower tier than the score gives.');
    if (errs.length) { setErr(errs.join(' ')); return; }
    rec.id = nid;
    if (o) { const i = list.indexOf(A.byId(list, o.id)); list[i] = rec; } else list.push(rec);
    close(); A.DB = A.normalise(A.DB); st.sel = nid; changed();
  };
  const firstKey = A.FIELDS[kind].map((f: Any) => f[0]).find((k: string) => k === 'name' || k === 'title' || k === 'summary');
  const fields = A.FIELDS[kind].map((f: Any) => {
    const k = f[0], lab = f[1], t = f[2], x = f[3] || {}, val = v[k];
    const af = k === firstKey;
    if (t === 'id') return <Fld key={k} label={lab} hint={isNew ? 'upper case; fixed once added' : ''}><input name="id" type="text" defaultValue={val == null ? '' : val} readOnly={!isNew} autoCapitalize={isNew ? 'characters' : undefined} spellCheck={isNew ? false : undefined} /></Fld>;
    if (t === 'text') return <Fld key={k} label={lab} wide={x.wide} hint={x.hint}><input name={k} type="text" defaultValue={val == null ? '' : val} required={!!x.req} autoFocus={af} /></Fld>;
    if (t === 'num') return <Fld key={k} label={lab} wide={x.wide} hint={x.hint}><input name={k} type="number" step="any" min="0" defaultValue={val == null ? '' : val} /></Fld>;
    if (t === 'date') return <Fld key={k} label={lab} wide={x.wide} hint={x.hint}><input name={k} type="date" defaultValue={val == null ? '' : val} required={!!x.req} /></Fld>;
    if (t === 'sel') return <Fld key={k} label={lab} wide={x.wide} hint={x.hint}><Sel name={k} opts={typeof x.opts === 'function' ? x.opts() : x.opts} val={val == null ? '' : val} /></Fld>;
    if (t === 'combo') return <Fld key={k} label={lab} wide={x.wide} hint={x.hint || (A.SEM_FIELD[kind + '.' + k] ? 'or type your own' : 'pick or type')}><Combo kind={kind} k={k} opts={x.opts} val={val} /></Fld>;
    if (t === 'ref') return <RefSel key={k} name={k} opts={x.opts()} val={val} label={lab} hint={x.hint} wide={x.wide} />;
    if (t === 'bool') return <label key={k} className="fl"><span>{lab}{x.hint ? <> <em>{x.hint}</em></> : null}</span><span className="ck"><input type="checkbox" data-bool="1" name={k} defaultChecked={!!val} /> Yes</span></label>;
    if (t === 'area') return <Fld key={k} label={lab} wide={x.wide} hint={x.hint}><textarea name={k} rows={2} defaultValue={Array.isArray(val) ? val.join('\n') : (val || '')} /></Fld>;
    if (t === 'multi') return <Multi key={k} name={k} label={lab} items={x.items()} cur={val || []} />;
    return null;
  });
  return (
    <Modal>
      <div className="mhd"><span className="sn">{(isNew ? 'NEW ' : 'EDIT ') + A.KIND_NAME[kind].toUpperCase()}</span><h3>{isNew ? 'Add ' + A.KIND_NAME[kind].toLowerCase() : v.id + ' ' + A.nameOf(v.id)}</h3></div>
      <form id="frm" autoComplete="off" ref={form} onSubmit={submit}>
        <div className="fg">{fields}
          {kind === 'contract' ? <div className="fl wide"><span>Clauses</span><span><button className="btn sm" type="button" onClick={() => clall('Yes')}>Every unknown clause is present</button> <button className="btn sm" type="button" onClick={() => clall('N/A')}>Every unknown clause is N/A</button> <em className="mono-muted">then change the exceptions</em></span></div> : null}
        </div>
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts">
          {isNew ? null : <button className="btn danger" type="button" id="fdel" onClick={del}>{armed ? 'Confirm delete' : 'Delete'}</button>}
          <span className="tabsp" /><button className="btn" type="button" id="fcan" onClick={close}>Cancel</button><button className="btn pri" type="submit">{isNew ? 'Add' : 'Apply'}</button>
        </div>
      </form>
    </Modal>);
}
