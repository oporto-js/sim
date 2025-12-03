import React from 'react';

interface InfoCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  highlight?: boolean;
  colorClass?: string;
}

export const InfoCard: React.FC<InfoCardProps> = ({ label, value, subtext, highlight = false, colorClass = "text-slate-900" }) => {
  return (
    <div className={`p-4 rounded-xl border ${highlight ? 'bg-indigo-50 border-indigo-200' : 'bg-white border-slate-200'} shadow-sm flex flex-col items-center text-center transition-all duration-200 hover:shadow-md`}>
      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{label}</span>
      <span className={`text-2xl font-bold ${colorClass}`}>{value}</span>
      {subtext && <span className="text-xs text-slate-400 mt-1">{subtext}</span>}
    </div>
  );
};
