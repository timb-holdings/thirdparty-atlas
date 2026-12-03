// The Third-Party Atlas inside The Atlas Series: its own sheets, in React, drawn one
// for one from web/js in the atlas. The atlas's engine and the pure parts of its
// sheets run unchanged (atlas.generated.js), with the shared atlas kit.
import { createTpaAtlas } from './atlas.generated';
import './atlas.generated.css';
import { ConcentrationSheet, ContractsSheet, DiligenceSheet, FindingsSheet, FourthSheet, MonitoringSheet, TieringSheet, VendorsSheet } from './Analysis';
import { Dossier } from './Dossier';
import { AcceptForm, RecordForm } from './Forms';
import { ImportDialog } from './Import';
import { MapSheet } from './MapSheet';
import { RegisterSheet } from './Register';
import { RiskQuadrantSheet } from './RiskQuadrant';
import { ExportDialog } from './Report';
import { SettingsSheet } from './Settings';
import { DataSheet, RevisionsSheet } from './Store';
import { Shell, type AtlasConfig, type ShellProps } from '../kit/Shell';
import { useAA, type Any } from './ui';

function Filters({ set }: { set(k: string, v: Any): void }) {
  const { A, st } = useAA();
  const DB = A.DB;
  const sel = (id: string, k: string, label: string, opts: [string, string][]) =>
    <label>{label} <select id={id} value={st[k]} onChange={e => set(k, e.target.value)}><option value="">All</option>{opts.map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select></label>;
  const same = (l: string[]) => l.map(x => [x, x] as [string, string]);
  return <>
    {sel('ftier', 'tier', 'Tier', A.TIER_ORDER.map((t: string) => [t, t + ' · ' + A.tierOf(t).name]))}
    {sel('fresid', 'resid', 'Residual', same(A.RESIDUAL))}
    {sel('fstatus', 'status', 'Status', same(A.uniq(A.VENDOR_STATUS.concat(DB.vendors.map((v: Any) => v.status).filter(Boolean)))))}
    {sel('ftype', 'type', 'Type', same(A.uniq(A.VENDOR_TYPES.filter((t: string) => DB.vendors.some((v: Any) => A.sem('type', v.type) === t)).concat(DB.vendors.map((v: Any) => v.type).filter(Boolean)))))}
    {sel('ffn', 'fn', 'Function', same(A.functions()))}
  </>;
}

export const tpaAtlas: AtlasConfig = {
  id: 'tpa', dom: 'tpa', create: createTpaAtlas, plateKey: 'tpatlas.plate',
  views: [['map', '01', 'Map'], ['register', '02', 'Register'], ['tiering', '03', 'Tiering'], ['diligence', '04', 'Due diligence'], ['contracts', '05', 'Contracts'], ['monitoring', '06', 'Monitoring'],
    ['fourth', '07', 'Fourth parties'], ['concentration', '08', 'Concentration and exit'], ['vendors', '09', 'Vendor files'], ['findings', '10', 'Findings'], ['quadrant', '11', 'Risk quadrant'], ['revisions', '12', 'Revisions'], ['settings', 'S', 'Settings'], ['data', 'A', 'Data']],
  lbl: 'Client', sub: 'who the organisation depends on',
  kpis: A => {
    const K = A.kpiData(), DB = A.DB;
    return [
      ['vendors', 'Vendors', K.LV.length, A.plural(DB.services.filter((s: Any) => s.status !== 'Retired').length, 'service'), false, 'Vendors onboarding, active or exiting'],
      ['critical', 'T1 and T2', K.crit.length, A.plural(K.rc.length, 'high residual', 'high residuals'), K.rc.length > 0, 'Vendors tiered critical or high; residual counts those whose controls leave high or critical risk'],
      ['dd', 'Diligence gaps', K.dd.length, 'overdue or never', K.dd.length > 0, 'Live vendors whose assessment is overdue or never done'],
      ['contracts', 'Contract gaps', K.cg.length, 'vendors', K.cg.length > 0, 'Vendors with no contract in force, a lapsed contract, a missing required clause or a missing BAA'],
      ['issues', 'Open issues', K.oi.length, K.od.length + ' overdue', K.od.length > 0, 'Remediation items raised in due diligence'],
      ['findings', 'Crit./high findings', K.ch.length, 'of ' + K.F.length + ' open', K.ch.length > 0, 'Critical and high open findings, of all open findings' + (K.acc ? '; ' + K.acc + ' more accepted' : '')]];
  },
  kpi: (A, k) => {
    if (k === 'vendors') A.st.reg = 'vendors'; if (k === 'critical') A.st.tier = ''; if (k === 'findings') A.st.fsev = '';
    return ({ vendors: 'register', critical: 'tiering', dd: 'diligence', contracts: 'contracts', issues: 'diligence', findings: 'findings' } as Record<string, string>)[k] || 'register';
  },
  clearFilters: st => { st.q = ''; st.tier = ''; st.status = ''; st.type = ''; st.fn = ''; st.resid = ''; st.flag = false; st.flimit = 200; },
  Filters,
  count: A => { const DB = A.DB, n = DB.vendors.length, v = DB.vendors.filter((x: Any) => A.vendorPass(x.id)).length; return A.filtersOn() ? v + ' of ' + A.plural(n, 'vendor') + ' shown' : A.plural(n, 'vendor') + ', ' + A.plural(DB.services.length, 'service') + ', ' + A.plural(DB.contracts.length, 'contract'); },
  addKinds: [['vendor', 'Vendor'], ['svc', 'Service'], ['contract', 'Contract'], ['assess', 'Assessment'], ['issue', 'Issue'], ['event', 'Monitoring entry'], ['party', 'Fourth party'], ['sub', 'Vendor to fourth party link'], ['exit', 'Exit plan']],
  importLabel: 'Import',
  sheets: { map: MapSheet, register: RegisterSheet, tiering: TieringSheet, diligence: DiligenceSheet, contracts: ContractsSheet, monitoring: MonitoringSheet, fourth: FourthSheet,
    concentration: ConcentrationSheet, vendors: VendorsSheet, findings: FindingsSheet, quadrant: RiskQuadrantSheet, revisions: RevisionsSheet, settings: SettingsSheet, data: DataSheet },
  sheetKey: (A, v) => v === 'settings' ? A.DB.jurisdictions.map((j: Any) => j.id).join('|') : v,
  extras: (A, go) => ({ vfile: (vid: string) => { A.st.vsel = vid; go('vendors'); setTimeout(() => document.getElementById('vfile')?.scrollIntoView(), 0); } }),
  Dossier, RecordForm, AcceptForm, ImportDialog, ExportDialog
};

export function TpaModule(p: ShellProps) { return <Shell cfg={tpaAtlas} {...p} />; }
