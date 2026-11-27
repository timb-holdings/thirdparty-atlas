// Sheet A and Sheet 11 of the Third-Party Atlas (web/js/08-store.js): the kit's
// data editor and revisions, with this atlas's schema and sheet number.
import { DataSheet as KitData, RevisionsSheet as KitRevisions } from '../app/Store';
import { useAA } from './ui';

function Schema() {
  const { A } = useAA();
  const j = (l: string[]) => l.join(', ');
  return (
    <dl>
      <dt>meta</dt><dd><code>title</code>, <code>org</code>, <code>preparedBy</code>, <code>note</code>, thresholds (<code>spendHigh</code>, <code>spendMid</code>, <code>assessWarnDays</code>, <code>renewalLookaheadDays</code>, <code>noticeWarnDays</code>, <code>certWarnDays</code>, <code>issueWarnDays</code>, <code>breachNoticeMaxHours</code>, <code>concentrationPct</code>, <code>fourthPartyMin</code>) and <code>tiers</code> (T1 to T4: <code>name</code>, <code>minScore</code>, <code>assessMonths</code>, <code>monitorMonths</code>, <code>exit</code>, <code>exitTestMonths</code>, <code>clauses[]</code>, <code>domains[]</code>).</dd>
      <dt>jurisdictions[]</dt><dd><code>id</code>, <code>name</code>, <code>risk</code> ({j(A.JUR_RISK)}), <code>note</code>.</dd>
      <dt>vendors[]</dt><dd><code>id</code>, <code>name</code>, <code>legalName</code>, <code>type</code>, <code>status</code> ({j(A.VENDOR_STATUS)}), <code>country</code>, <code>owner</code>, <code>manager</code>, <code>contact</code>, profile answers <code>impact</code>, <code>dataAccess</code>, <code>systemAccess</code>, <code>substitutability</code>, <code>regulated</code>, <code>customerFacing</code>, <code>annualSpend</code>, <code>tierOverride</code> with <code>overrideReason</code>, <code>noSubs</code>, <code>certifications</code> (text: <code>Name (YYYY-MM-DD); Name</code>), <code>links[]</code> (sibling atlas records it came from), <code>notes</code>.</dd>
      <dt>services[]</dt><dd><code>id</code>, <code>vendor</code>, <code>name</code>, <code>function</code>, <code>criticality</code> ({j(A.IMPACT)}), <code>status</code>, <code>rto</code> (hours), <code>dataClasses[]</code>, <code>owner</code>, <code>src</code>.</dd>
      <dt>contracts[]</dt><dd><code>id</code>, <code>vendor</code>, <code>title</code>, <code>type</code>, <code>status</code> ({j(A.CONTRACT_STATUS)}), <code>start</code>, <code>end</code>, <code>autoRenew</code>, <code>noticeDays</code>, <code>annualValue</code>, <code>breachNoticeHours</code>, <code>owner</code>, <code>link</code>, and one field per clause ({j(A.CLAUSE_KEYS)}) holding {j(A.CLAUSE_VALS)}.</dd>
      <dt>assessments[]</dt><dd><code>id</code>, <code>vendor</code>, <code>date</code>, <code>type</code>, <code>method</code>, <code>status</code> ({j(A.ASSESS_STATUS)}), <code>assessor</code>, <code>domains[]</code>, <code>score</code> (0 to 100), <code>rating</code> ({j(A.RATINGS)}), <code>evidence[]</code>, <code>summary</code>.</dd>
      <dt>issues[]</dt><dd><code>id</code>, <code>vendor</code>, <code>assessment</code>, <code>title</code>, <code>severity</code>, <code>status</code> ({j(A.ISSUE_STATUS)}), <code>owner</code>, <code>raised</code>, <code>due</code>, <code>closed</code>, <code>evidence[]</code>.</dd>
      <dt>events[]</dt><dd>Monitoring: <code>id</code>, <code>vendor</code>, <code>date</code>, <code>type</code>, <code>severity</code>, <code>status</code> (Open, Closed), <code>summary</code>, <code>action</code>, <code>owner</code>, <code>evidence[]</code>.</dd>
      <dt>parties[]</dt><dd>Fourth parties: <code>id</code>, <code>name</code>, <code>category</code>, <code>country</code>, <code>vendor</code> (when it is also a direct vendor).</dd>
      <dt>subs[]</dt><dd>Subcontracting links: <code>id</code>, <code>vendor</code>, <code>party</code>, <code>role</code>, <code>critical</code>, <code>dataAccess</code>, <code>approved</code> (Yes, No, Unknown).</dd>
      <dt>exits[]</dt><dd><code>id</code>, <code>vendor</code>, <code>service</code>, <code>strategy</code>, <code>alternative</code>, <code>triggers</code>, <code>dataReturn</code>, <code>weeks</code>, <code>owner</code>, <code>status</code> ({j(A.EXIT_STATUS)}), <code>approved</code>, <code>tested</code>, <code>summary</code>.</dd>
      <dt>acceptances[]</dt><dd><code>key</code> (finding key), <code>id</code>, <code>title</code>, <code>sev</code>, <code>owner</code>, <code>reason</code>, <code>expires</code>, <code>date</code>. Written by Accept risk on Sheet 10.</dd>
      <dt>Lists</dt><dd>Every list takes your own values as well as the ones shown. Where a value drives a check (vendor type and status, service criticality, contract type and status, rating, monitoring type, data class), set what it behaves like in Settings; <code>meta.aliases</code> holds that mapping.</dd>
      <dt>Dates</dt><dd>YYYY-MM-DD.</dd>
    </dl>);
}

export function DataSheet() {
  const { A } = useAA();
  return <KitData schema={<Schema />} summary={D => A.plural((D.vendors || []).length, 'vendor') + ', ' + A.plural((D.services || []).length, 'service') + ', ' + A.plural((D.contracts || []).length, 'contract') + ', ' + A.plural((D.assessments || []).length, 'assessment')} />;
}
export const RevisionsSheet = () => <KitRevisions n="11" />;
