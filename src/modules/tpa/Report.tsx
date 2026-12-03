// The Third-Party Atlas's exports (web/js/11-report.js), in React: the full report,
// vendor files in every format, the vendor pack, and the register CSVs and JSON.
import { useRef, useState, type ReactElement } from 'react';
import { api } from '../../api';
import { fonts, renderOff } from '../app/Report';
import { Fld, Modal, Sel } from '../app/Forms';
import { ATLAS_CSS } from './atlas.css.generated';
import { ConcentrationSheet, ContractsSheet, DiligenceSheet, FindingsSheet, FourthSheet, MonitoringSheet, TieringSheet } from './Analysis';
import { MapSVG } from './MapSheet';
import { RiskQuadrantSheet } from './RiskQuadrant';
import { REG_TABS, RegTable } from './Register';
import { VendorFile } from './VendorFile';
import { SevTag, Tab, TierChip, Tiles, useAA, type Any, type Ctx } from './ui';

export const REPORT_SECTIONS: [string, string, boolean][] = [
  ['summary', 'Executive summary', true], ['map', 'Fig. 1 Dependency map', true], ['tiering', 'Tiering', true], ['diligence', 'Due diligence', true], ['contracts', 'Contracts', true], ['monitoring', 'Monitoring', true],
  ['fourth', 'Fourth parties', true], ['concentration', 'Concentration and exit', true], ['findings', 'Findings', true], ['quadrant', 'Vendor risk quadrant', true], ['register', 'Register tables', false], ['vfiles', 'Vendor files', true], ['history', 'Revision history', true]];
const SHEETS: Record<string, () => ReactElement> = {
  tiering: () => <TieringSheet />, diligence: () => <DiligenceSheet />, contracts: () => <ContractsSheet />, monitoring: () => <MonitoringSheet />,
  fourth: () => <FourthSheet />, concentration: () => <ConcentrationSheet />, findings: () => <FindingsSheet />, quadrant: () => <RiskQuadrantSheet />
};

function Cover({ opts, scopeText, draft }: { opts: Any; scopeText: string; draft: boolean }) {
  const { A } = useAA();
  const m = A.DB.meta;
  return (
    <div className="rtb">
      <div className="rt"><div className="lbl">Report · {opts.forOrg || m.org}</div><div className="ttl">{m.title || A.APP_NAME} <i>who the organisation depends on</i></div><div>{scopeText}</div></div>
      <div><div className="lbl">Revision</div><div className="v">{m.revision}{draft ? ' draft' : ''}</div></div>
      <div><div className="lbl">Dated</div><div className="v">{A.fmtD(m.updated)}</div></div>
      <div><div className="lbl">Prepared by</div><div className="v">{m.preparedBy}</div></div>
      <div><div className="lbl">Marking</div><div className="v">{opts.mark || 'None'}</div></div>
    </div>);
}

function Summary({ opts, scopeText, draft }: { opts: Any; scopeText: string; draft: boolean }) {
  const { A } = useAA();
  const K = A.kpiData(), F = A.activeFindings(), nAcc = A.findings().length - F.length;
  const top = F.filter((f: Any) => f.sev === 'Critical' || f.sev === 'High').slice(0, 12);
  const byTier = (a: Any, b: Any) => A.tierVal(A.tierFor(a.id)) - A.tierVal(A.tierFor(b.id)) || a.name.localeCompare(b.name);
  const rc = K.LV.filter((v: Any) => { const r = A.residual(v.id).rating; return r === 'Critical' || r === 'High'; }).sort(byTier);
  const shared = A.fourthConc().filter((c: Any) => c.critical.length >= 2);
  return (
    <section className="rcover">
      <Cover opts={opts} scopeText={scopeText} draft={draft} />
      <Tiles list={[['Live vendors', K.LV.length, false, A.usd(A.totalSpend()) + ' a year'], ['T1 and T2', K.crit.length, false, 'critical or high'], ['High residual', K.rc.length, K.rc.length > 0, 'vendors'],
        ['Diligence gaps', K.dd.length, K.dd.length > 0, 'overdue or never'], ['Contract gaps', K.cg.length, K.cg.length > 0, 'vendors'], ['Open issues', K.oi.length, K.od.length > 0, K.od.length + ' overdue'],
        ['Findings', F.length, false, nAcc ? nAcc + ' accepted' : 'open']]} />
      <div className="rsum">
        <div><h2><b>1</b>Highest-severity findings</h2>
          <ol className="kf">{top.map((f: Any) => { const V = A.vendor(f.vid); return <li key={f.key}><SevTag s={f.sev} /> <b>{V ? V.id + ' ' + V.name : f.id ? A.label(f.id) : 'Register'}</b>: {f.title}. <span className="mono-muted">{f.detail}</span></li>; })}</ol>
          {F.length > top.length ? <p className="mono-muted">{A.plural(F.length - top.length, 'more open finding')} on Sheet 10.</p> : null}</div>
        <div><h2><b>2</b>Vendors carrying high residual risk</h2>
          {rc.length ? <ul className="kf">{rc.map((v: Any) => { const R = A.residual(v.id); return <li key={v.id}><TierChip t={R.tier} /> <b>{v.id + ' ' + v.name}</b>: residual {R.rating.toLowerCase()}{R.why.length ? ', ' + R.why.join('; ') : ''}</li>; })}</ul> : <p>None.</p>}
          <h2 style={{ marginTop: 12 }}><b>3</b>Shared dependencies</h2>
          {shared.length ? <ul className="kf">{shared.map((c: Any) => <li key={c.id}><b>{A.party(c.id).name}</b> sits under {c.critical.map((x: string) => A.vendor(x).name).join(', ')}</li>)}</ul> : <p>No fourth party sits under more than one critical or high vendor.</p>}
          <h2 style={{ marginTop: 12 }}><b>4</b>Method</h2>
          <p>Every figure is worked out from the register by fixed rules. Each vendor's inherent score weighs operational impact, data access, system access, substitutability, regulated activity, spend and country risk; the score sets the tier, and the tier sets the cycles for diligence, monitoring, contract terms and exit planning. Residual risk tempers the tier with the last assessment result, open issues, contract gaps and exit readiness. Severity follows the tier. The thresholds are on the Settings sheet.</p></div>
      </div>
    </section>);
}

async function shell(A: Any, title: string, mark: string, body: string[], gen: Date) {
  return '<!DOCTYPE html>\n<html lang="en-GB" data-plate="paper">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + title + '</title>\n' + (await fonts()) + '\n<style>' + ATLAS_CSS + A.REPORT_CSS + '</style>\n</head>\n<body class="report">\n' +
    '<div class="screen-note">Print or save as PDF from your browser (Cmd+P or Ctrl+P). Landscape and background graphics are set for you.</div>' +
    body.map(b => b.replace(/^<section class="(rsec|rcover[^"]*)">/, x => x + '<div class="rfoot"><span>' + title + '</span><span>' + mark + '</span><span>Generated ' + A.esc(A.fmtDate(gen)) + '</span></div>')).join('\n') + '\n</body>\n</html>\n';
}
const strip = (h: string) => h.replace(/ data-sel="[^"]*"/g, '');

export async function buildVendorReport(ctx: Ctx, vids: string[], opts: Any) {
  const { A } = ctx, gen = new Date(), draft = A.isDirty();
  const title = A.esc((opts.forOrg || A.DB.meta.org) + ' · vendor file' + (vids.length === 1 ? ' · ' + vids[0] + ' ' + A.vendor(vids[0]).name : 's') + ' · Rev. ' + A.DB.meta.revision + (draft ? ' draft' : ''));
  const body = vids.map((id, i) => '<section class="' + (i ? 'rsec' : 'rcover slim') + '">' + (i ? '' : renderOff(ctx, <Cover opts={opts} scopeText={vids.length === 1 ? 'Vendor file' : A.plural(vids.length, 'vendor file')} draft={draft} />)) + strip(renderOff(ctx, <VendorFile vid={id} />)) + '</section>');
  return shell(A, title, A.esc(opts.mark || ''), body, gen);
}

export async function buildReport(ctx: Ctx, opts: Any) {
  const { A, st } = ctx;
  const keep = { print: st.print, q: st.q, tier: st.tier, status: st.status, type: st.type, fn: st.fn, resid: st.resid, flag: st.flag, sel: st.sel, sort: st.sort, reg: st.reg, fsev: st.fsev, fcat: st.fcat, facc: st.facc, iso: st.iso, zoom: st.zoom, shut: st.shut };
  if (opts.scope !== 'filter') { st.q = ''; st.tier = ''; st.status = ''; st.type = ''; st.fn = ''; st.resid = ''; st.flag = false; }
  st.sel = null; st.sort = {}; st.fsev = ''; st.fcat = ''; st.facc = false; st.iso = false; st.zoom = 1; st.shut = {}; st.print = true;
  const body: string[] = [], draft = A.isDirty(), gen = new Date(), esc = A.esc;
  const off = (el: ReactElement) => renderOff(ctx, el);
  A.bust();
  try {
    const scopeText = opts.scope === 'filter' ? 'Filtered view: ' + [st.tier && ('tier ' + st.tier), st.resid && ('residual ' + st.resid.toLowerCase()), st.status && ('status ' + st.status), st.type && ('type ' + st.type), st.fn && ('function ' + st.fn), st.flag && 'critical and high findings only', st.q && ('search “' + st.q + '”')].filter(Boolean).join(', ') : 'Whole register';
    if (opts.sections.indexOf('summary') >= 0) body.push(off(<Summary opts={opts} scopeText={scopeText} draft={draft} />));
    else body.push(off(<section className="rcover slim"><Cover opts={opts} scopeText={scopeText} draft={draft} /></section>));
    REPORT_SECTIONS.forEach(s => {
      if (opts.sections.indexOf(s[0]) < 0) return;
      if (s[0] === 'map') body.push('<section class="rsec"><div class="page"><div class="sheethd"><div class="sn">SHEET 01</div><h1>Dependency map</h1><p>Services grouped by business function on the left, the vendors that run them grouped by tier, and the fourth parties those vendors rely on. Lines that converge on one fourth party are shared dependencies.</p></div>' + off(<MapSVG hostW={1300} />) + '</div></section>');
      else if (SHEETS[s[0]]) body.push('<section class="rsec">' + off(SHEETS[s[0]]()) + '</section>');
      else if (s[0] === 'register') body.push('<section class="rsec"><div class="page"><div class="sheethd"><div class="sn">SHEET 02</div><h1>Register</h1></div>' + REG_TABS.map((r, i) => '<div class="fig">' + off(<><Tab n={'2.' + (i + 1)} title={r[1]} /><RegTable which={r[0]} /></>) + '</div>').join('') + '</div></section>');
      else if (s[0] === 'vfiles') {
        const vs = A.DB.vendors.filter((v: Any) => A.live(v) && A.vendorPass(v.id)).sort((a: Any, b: Any) => A.tierVal(A.tierFor(a.id)) - A.tierVal(A.tierFor(b.id)) || a.id.localeCompare(b.id));
        vs.forEach((v: Any, i: number) => body.push('<section class="rsec">' + (i ? '' : '<div class="sheethd"><div class="sn">APPENDIX A</div><h1>Vendor files</h1><p>One file per live vendor, highest tier first.</p></div>') + strip(off(<VendorFile vid={v.id} />)) + '</section>'));
      } else if (s[0] === 'history') {
        const H = (ctx.history || []).slice(0, 25);
        body.push('<section class="rsec"><div class="page"><div class="sheethd"><div class="sn">APPENDIX B</div><h1>Revision history</h1><p>The ' + A.plural(H.length, 'most recent revision') + ' of this client, newest first.</p></div>' +
          (H.length ? H.map((r: Any) => '<div class="rev"><div class="revh"><b>Rev. ' + esc(r.rev) + '</b> · ' + esc(A.fmtD(String(r.date).slice(0, 10))) + (r.by ? ' · ' + esc(r.by) : '') + (r.note ? ' · <i>' + esc(r.note) + '</i>' : '') + ' <span class="mono-muted">' + A.plural(r.total || 0, 'change') + '</span></div>' +
            ((r.changes || []).length ? '<ul class="chg">' + r.changes.slice(0, 30).map((c: string) => '<li>' + esc(c) + '</li>').join('') + '</ul>' : '') + '</div>').join('') : '<p class="mono-muted">No revisions recorded.</p>') +
          (draft ? '<h2 style="margin-top:14px"><b>DRAFT</b>Changes not yet saved</h2><ul class="chg">' + A.diffLines(A.BASE, A.DB).map((l: Any) => '<li class="c-' + l.t + '">' + esc(l.text) + '</li>').join('') + '</ul>' : '') + '</div></section>');
      }
    });
  } finally { Object.assign(st, keep); A.bust(); }
  const title = esc((opts.forOrg || A.DB.meta.org) + ' · ' + A.APP_NAME + ' · Rev. ' + A.DB.meta.revision + (draft ? ' draft' : ''));
  return shell(A, title, esc(opts.mark || ''), body, gen);
}

export function ExportDialog({ close, vendor }: { close(): void; vendor?: string }) {
  const ctx = useAA();
  const { A, st, desktop, saveFile, flash } = ctx;
  const form = useRef<HTMLFormElement>(null);
  const first = vendor ? (desktop ? (vendor === '*' ? 'vpack' : 'vf-pdf') : 'vf-html') : (desktop ? 'pdf' : 'html');
  const [fmt, setFmt] = useState(first);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const EXPORTS: [string, [string, string, string?][]][] = [
    ['Report', [['pdf', 'Full report: PDF', 'desk'], ['html', 'Full report: print-ready HTML']]],
    ['Vendor files (for a GRC system)', [['vf-pdf', 'Vendor file: PDF', 'desk'], ['vf-html', 'Vendor file: print-ready HTML'], ['vf-fields', 'Vendor file: field and value CSV'], ['vf-json', 'Vendor file: JSON'],
      ['vendors', 'Vendor register: one row per vendor, CSV'], ['vendor-findings', 'Vendor findings: CSV'], ['vpack', 'Vendor pack: every vendor file and CSV into a folder', 'desk']]],
    ['Registers', ([['findings', 'Findings: CSV']] as [string, string][]).concat(Object.keys(A.CSV_KIND_NAME).map(k => [k, A.KIND_NAME[k] + ' records, as entered: CSV'] as [string, string])).concat([['json', 'Whole register: JSON']])]];
  const NOTES: Record<string, string> = {
    'vf-fields': 'Five columns (Vendor ID, Vendor, Section, Field, Value): import it into any GRC record, or attach it as evidence. Every vendor gives one long sheet.',
    'vf-json': 'Schema ' + A.VENDOR_FILE_SCHEMA + ': the same content as the report, one object per vendor.', vendors: 'One row per vendor with every field flattened, lists separated by semicolons.',
    'vendor-findings': 'Every finding that concerns a vendor or one of its records, with the stable reference to track it by.',
    vpack: 'Writes a folder holding, for each vendor, its report, JSON and field and value CSV, plus the vendor register and findings CSVs and a README describing every file.'
  };
  const rep = fmt === 'html' || fmt === 'pdf', vf = /^vf-/.test(fmt);
  const vendorPack = async (opts: Any) => {
    const vids: string[] = A.DB.vendors.map((v: Any) => v.id), files: Any[] = [], stem = A.fileStem() + '-vendor-pack';
    for (const id of vids) {
      const base = id + ' ' + A.slug(A.vendor(id).name), page = await buildVendorReport(ctx, [id], opts);
      files.push({ name: base + '.html', content: page, pdf: false }, { name: base + '.pdf', content: page, pdf: true });
      files.push({ name: base + '.json', content: JSON.stringify(A.vendorFile(id), null, 1), pdf: false });
      files.push({ name: base + '-fields.csv', content: A.vendorFieldsCSV([id]), pdf: false });
    }
    files.push({ name: 'vendors.csv', content: A.vendorsCSV(), pdf: false }, { name: 'vendor-findings.csv', content: A.vendorFindingsCSV(), pdf: false }, { name: 'vendor-fields.csv', content: A.vendorFieldsCSV(vids), pdf: false }, { name: 'README.txt', content: A.packReadme(vids), pdf: false });
    flash('Writing the vendor pack…');
    try { const p = await api().ExportFolder!(stem, files); flash(p ? 'Vendor pack written to ' + p + '.' : 'Export cancelled.', p ? 'ok' : 'err'); } catch (e) { flash('Vendor pack failed: ' + e, 'err'); }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = A.formVals(form.current), name = A.fileStem(), vids: string[] = v.vendor === '*' ? A.DB.vendors.map((x: Any) => x.id) : [v.vendor];
    const opts = { scope: v.scope, sections: v.sec || [], mark: (v.mark || '').trim(), forOrg: (v['for'] || '').trim() };
    let ids: Record<string, 1> | null = null;
    if (v.scope === 'filter') { ids = {}; A.KINDS.forEach((k: Any) => A.DB[k[0]].forEach((o: Any) => { if (A.recPass(o)) ids![o.id] = 1; })); }
    let out: { name: string; text: string; pdf?: boolean; html?: boolean };
    try {
      if (A.CSV_KIND_NAME[v.fmt]) out = { name: name + '-' + A.CSV_KIND_NAME[v.fmt].replace(/\s+/g, '-') + '.csv', text: A.kindCSV(v.fmt, ids) };
      else if (v.fmt === 'findings') out = { name: name + '-findings.csv', text: A.findingsCSV() };
      else if (v.fmt === 'json') out = { name: name + '.json', text: JSON.stringify(A.DB, null, 1) };
      else if (v.fmt === 'vendors') out = { name: name + '-vendors.csv', text: A.vendorsCSV(ids) };
      else if (v.fmt === 'vendor-findings') out = { name: name + '-vendor-findings.csv', text: A.vendorFindingsCSV() };
      else if (v.fmt === 'vf-fields') out = { name: A.vfStem(vids, name) + '-fields.csv', text: A.vendorFieldsCSV(vids) };
      else if (v.fmt === 'vf-json') out = { name: A.vfStem(vids, name) + '.json', text: JSON.stringify(vids.length === 1 ? A.vendorFile(vids[0]) : { schema: A.VENDOR_FILE_SCHEMA + '-set', organisation: A.DB.meta.org, revision: A.DB.meta.revision, generated: A.isoToday(), vendors: vids.map(A.vendorFile) }, null, 1) };
      else if (v.fmt === 'vf-html' || v.fmt === 'vf-pdf') { setBusy(true); out = { name: A.vfStem(vids, name) + (v.fmt === 'vf-pdf' ? '.pdf' : '.html'), text: await buildVendorReport(ctx, vids, opts), pdf: v.fmt === 'vf-pdf', html: v.fmt !== 'vf-pdf' }; }
      else if (v.fmt === 'vpack') { close(); vendorPack(opts); return; }
      else {
        if (!opts.sections.length) { setErr('Pick at least one section.'); return; }
        setBusy(true);
        out = { name: name + '-report.' + (v.fmt === 'pdf' ? 'pdf' : 'html'), text: await buildReport(ctx, opts), pdf: v.fmt === 'pdf', html: v.fmt !== 'pdf' };
      }
    } catch (er) { setBusy(false); setErr('Could not build the export: ' + ((er as Error)?.message || er)); return; }
    try {
      if (out.pdf) flash('Building the PDF…');
      const p = await saveFile(out.name, out.text, { html: out.html, pdf: out.pdf });
      setBusy(false);
      if (!p) { setErr('Export cancelled.'); return; }
      close(); flash(desktop ? (out.pdf ? 'Saved ' + p + '.' : 'Exported to ' + p + (out.html ? '. Opened in your browser: print to save as PDF.' : '.')) : 'Exported ' + p + '.', 'ok');
    } catch (er) { setBusy(false); setErr(out.pdf ? 'PDF failed: ' + er + '. Choose the HTML report instead and print it from your browser.' : 'Export failed: ' + er); }
  };
  return (
    <Modal>
      <div className="mhd"><span className="sn">EXPORT</span><h3>Export from {A.DB.meta.org}, rev. {A.DB.meta.revision}</h3></div>
      <form id="exf" ref={form} onSubmit={submit}>
        <div className="fg">
          <Fld label="Format" wide={2}><select name="fmt" value={fmt} onChange={e => setFmt(e.target.value)}>{EXPORTS.map(g => <optgroup key={g[0]} label={g[0]}>{g[1].filter(o => o[2] !== 'desk' || desktop).map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</optgroup>)}</select></Fld>
          <label className="fl w2" style={{ display: rep || A.CSV_KIND_NAME[fmt] || fmt === 'vendors' ? '' : 'none' }}><span>Scope</span><Sel name="scope" opts={[['all', 'Whole register'], ['filter', 'Current filter only' + (A.filtersOn() ? '' : ' (no filter set)')]]} val="all" /></label>
          <label className="fl w2" style={{ display: vf ? '' : 'none' }}><span>Vendor</span><Sel name="vendor" opts={[['*', 'Every vendor']].concat(A.DB.vendors.map((v: Any) => [v.id, v.id + ' ' + v.name]))} val={vendor || st.vsel || '*'} /></label>
          <div className="fl wide" id="exsec" style={{ display: rep ? '' : 'none' }}><span>Report sections</span>
            <div className="cks">{REPORT_SECTIONS.map(s => <label key={s[0]} className="ck"><input type="checkbox" name="sec" value={s[0]} defaultChecked={s[2]} /> <span>{s[1]}</span></label>)}</div></div>
          <Fld label="Classification marking" wide={2} hint="printed on every page"><input name="mark" type="text" defaultValue="Confidential" /></Fld>
          <Fld label="Prepared for" wide={2}><input name="for" type="text" defaultValue={A.DB.meta.org || ''} /></Fld>
        </div>
        <p className="rule-note" id="exnote">{NOTES[fmt] || ''}</p>
        {A.isDirty() ? <p className="bad">You have unsaved changes. The export includes them and is labelled as a draft of rev. {Number(A.BASE.meta.revision) + 1}.</p> : null}
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" onClick={close}>Cancel</button><button className="btn pri" type="submit" disabled={busy}>{busy ? 'Working…' : 'Export'}</button></div>
      </form>
    </Modal>);
}
