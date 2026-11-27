// The Third-Party Atlas's own small renderers (web/js/02-shell.js and 04-dossier.js),
// with the kit's shared ones.
import type { ReactNode } from 'react';
import { Btn, Lnk, useAA } from '../kit/ui';
export * from '../kit/ui';

export function TierChip({ t }: { t: string | null | undefined }) {
  const { A } = useAA();
  const k = A.TIER_ORDER.indexOf(t) >= 0 ? (t as string) : 'X';
  return <span className={'tb-chip t-' + k} aria-hidden="true">{k === 'X' ? '?' : k.slice(1)}</span>;
}
export function TierLabel({ t }: { t: string | null | undefined }) {
  const { A } = useAA();
  const T = t ? A.tierOf(t) : null;
  return <span className="tierlab"><TierChip t={t} />{T ? t + ' ' + T.name : 'Not tiered'}</span>;
}
export const ResidTag = ({ r }: { r: string }) => <span className={'rs rs-' + r}>{r}</span>;
const GOOD = ['Current', 'Not required', 'Approved', 'Tested', 'Strong', 'Satisfactory', 'Yes', 'N/A', 'Signed', 'Closed'];
const BAD = ['Never assessed', 'Overdue', 'No plan', 'No monitoring', 'Weak', 'Unsatisfactory', 'No', 'No contract', 'Expired', 'Terminated'];
export function StateTag({ s }: { s: string | null | undefined }) {
  const cls = GOOD.indexOf(s as string) >= 0 ? 'good' : BAD.indexOf(s as string) >= 0 ? 'bad' : s === 'Unknown' ? 'mono-muted' : 'warnc';
  return <span className={cls}>{s || 'Not recorded'}</span>;
}
/** vlink: a vendor by ID and name */
export function VLink({ vid }: { vid: string }) {
  const { A } = useAA();
  const v = A.vendor(vid);
  return v ? <Lnk id={vid} text={vid + ' ' + v.name} /> : <>{vid || ''}</>;
}
/** a button that opens the add form with fields filled: data-add, data-pre */
export function AddBtn({ kind, pre, children }: { kind: string; pre: string; children: ReactNode }) {
  const { openForm } = useAA();
  return <Btn cls="sm" onClick={() => openForm(kind, null, pre)}>{children}</Btn>;
}
/** data-vfile: a vendor's file on Sheet 09 */
export function VFile({ vid, children }: { vid: string; children: ReactNode }) {
  const { x } = useAA();
  return <Btn cls="sm" onClick={() => x.vfile(vid)}>{children}</Btn>;
}
