export default function StatBar({ stats }) {
  const { total, pending, flagged, draft, done } = stats;

  return (
    <div className="grid grid-cols-5 gap-3">
      <StatCell value={total}   label="Total"   color="text-slate-900" />
      <StatCell value={pending} label="Pending" color="text-blue-600" />
      <StatCell value={flagged} label="Flagged" color="text-red-500" />
      <StatCell value={draft}   label="Draft"   color="text-yellow-500" />
      <StatCell value={done}    label="Done"    color="text-green-600" />
    </div>
  );
}

function StatCell({ value, label, color }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3 text-center">
      <div className={`text-2xl font-bold mono ${color}`}>{value}</div>
      <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mt-0.5">{label}</div>
    </div>
  );
}
