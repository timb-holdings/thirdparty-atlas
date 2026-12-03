// Sheet 11 of the Third-Party Atlas: the vendor risk quadrant.
import { QKey, Quadrant, type QPoint } from '../kit/Quadrant';
import { RISK_ZONES, vendorPlace } from './riskq';
import { Fig, Go, ResidTag, SheetHead, SortTable, Tab, Tiles, TierLabel, useAA, type Any } from './ui';

const TONE: Record<string, string> = { Critical: 'var(--t1)', High: 'var(--t2)', Moderate: 'var(--tL, #c9a227)', Low: 'var(--g2)' };

export function RiskQuadrantSheet() {
  const { A } = useAA();
  const V = A.liveVendors().filter((v: Any) => A.vendorPass(v.id));
  const P = V.map((v: Any) => vendorPlace(A, v.id));
  const at: Record<string, Any> = {};
  P.forEach((p: Any) => { at[p.id] = p; });
  const top = Math.max(1, ...V.map((v: Any) => A.spend(v.id) || 0));
  const points: QPoint[] = V.map((v: Any) => {
    const p = at[v.id], R = A.residual(v.id).rating;
    return { id: v.id, x: p.dependence, y: p.exposure, size: (A.spend(v.id) || 0) / top, tone: TONE[R] || 'var(--muted)',
      tip: v.id + ' ' + v.name + ': dependence ' + p.dependence + ', exposure ' + p.exposure + ', residual ' + R.toLowerCase() + ', ' + RISK_ZONES[p.zone].name.toLowerCase() };
  });
  const n = (z: number) => P.filter((p: Any) => p.zone === z).length;
  const hiResidStrategic = V.filter((v: Any) => at[v.id].zone === 1 && ['Critical', 'High'].indexOf(A.residual(v.id).rating) >= 0).length;
  const assumed = P.filter((p: Any) => p.assumed.length).length;
  return (
    <div className="page" style={{ maxWidth: 'none' }}>
      <SheetHead n="11" title="Vendor risk quadrant" lede="Each live vendor placed by how much the organisation depends on it and how much it is exposed through it. Both scores come from the inherent risk answers in Tiering, so the chart moves as those answers do. The colour is residual risk: what diligence, contracts and remediation leave after controls." />
      <Tiles list={[[RISK_ZONES[1].name, n(1), hiResidStrategic > 0, hiResidStrategic ? hiResidStrategic + ' with high residual' : 'high on both'], [RISK_ZONES[0].name, n(0), false, 'exposure first'],
        [RISK_ZONES[3].name, n(3), false, 'dependence first'], [RISK_ZONES[2].name, n(2), false, 'low on both'], ['Assumed answers', assumed, false, 'vendors']]} />
      <div className="fig">
        <Fig n="11.1" title="Dependence against exposure" cap={<>Dependence across, exposure up, each 0 to 100. Dot size is annual spend; colour is residual risk. Select a vendor to open its file. A vendor with an unknown answer is placed on the assumed middle score; answer it in <Go view="tiering">Tiering</Go>.</>} />
        <Quadrant points={points} zones={RISK_ZONES as Any} xLabel="Dependence" yLabel="Exposure" xEnds={['Easy to do without', 'Hard to do without']} yEnds={['Little reach', 'Deep reach']}
          label={'Vendor risk quadrant of ' + A.plural(V.length, 'vendor')} />
        <QKey items={['Critical', 'High', 'Moderate', 'Low'].map(r => [TONE[r], 'Residual ' + r.toLowerCase()] as [string, string])} size="Dot size: annual spend" />
      </div>
      <div className="fig">
        <Tab n="11.2" title="Where each vendor sits, and why" cap="Sorted by zone, then by combined score. The answers behind each score are listed; assumed answers count at the middle." />
        <SortTable k="rq" rows={V} rowAttrs={(v: Any) => ({ id: v.id, cls: at[v.id].zone === 1 && ['Critical', 'High'].indexOf(A.residual(v.id).rating) >= 0 ? 'hot' : '' })}
          def={{ k: 'z', d: 1 }} cols={[
            ['z', 'Zone', 'nw', (v: Any) => [1, 0, 3, 2].indexOf(at[v.id].zone) * 1000 - at[v.id].dependence - at[v.id].exposure, (v: Any) => <b>{RISK_ZONES[at[v.id].zone].name}</b>],
            ['v', 'Vendor', '', (v: Any) => v.name, (v: Any) => <><b>{v.id + ' ' + v.name}</b><div className="mono-muted">{v.type}</div></>],
            ['t', 'Tier', 'nw', (v: Any) => A.tierVal(A.tierFor(v.id)), (v: Any) => <TierLabel t={A.tierFor(v.id)} />],
            ['d', 'Dependence', 'r nw', (v: Any) => -at[v.id].dependence, (v: Any) => <b>{at[v.id].dependence}</b>],
            ['dw', 'From', '', (v: Any) => at[v.id].dependence, (v: Any) => <span className="mono-muted">{at[v.id].dWhy.join(' · ')}</span>],
            ['e', 'Exposure', 'r nw', (v: Any) => -at[v.id].exposure, (v: Any) => <b>{at[v.id].exposure}</b>],
            ['ew', 'From', '', (v: Any) => at[v.id].exposure, (v: Any) => <span className="mono-muted">{at[v.id].eWhy.join(' · ')}</span>],
            ['r', 'Residual', 'nw', (v: Any) => A.RESIDUAL.indexOf(A.residual(v.id).rating), (v: Any) => <ResidTag r={A.residual(v.id).rating} />]]} />
      </div>
      <div className="fig method"><h2><b>METHOD</b>How the quadrant is worked out</h2>
        <p>Dependence is the share of the most points a vendor could score on operational impact, substitutability and annual spend, with the weights in Tiering. Exposure is the same on data access, system access, regulated activity and jurisdiction risk. A score of 50 or more is the upper half. Manage closely: the vendor is hard to do without and reaches deep into the organisation, so diligence, contract terms and exit planning should be at their strongest. Contain: little depends on the vendor, but it holds data or access worth cutting back. Secure supply: the vendor holds little but is hard to replace, so a second source or a tested exit plan matters most. Standard care: low on both.</p></div>
    </div>);
}
