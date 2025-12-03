import React from 'react';

interface FormulaDisplayProps {
  rentReal: number;
  rmr: number;
  totalPercent: number;
  subsidy: number;
  year: number;
}

export const FormulaDisplay: React.FC<FormulaDisplayProps> = ({ rentReal, rmr, totalPercent, subsidy, year }) => {
  const usedValue = Math.min(rentReal, rmr);
  const isCapped = rentReal > rmr;

  return (
    <div className="w-full bg-slate-900 text-white p-6 rounded-2xl shadow-xl overflow-hidden relative">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>
      
      <div className="text-center mb-6">
        <h3 className="text-slate-400 text-sm font-medium uppercase tracking-widest mb-2">Fórmula de Cálculo ({year}º Ano)</h3>
      </div>

      <div className="flex flex-col md:flex-row items-center justify-center gap-4 text-lg md:text-xl font-mono">
        {/* Term 1 */}
        <div className="flex flex-col items-center">
          <div className="bg-slate-800 px-4 py-2 rounded-lg border border-slate-700">
            <span className="text-blue-400 font-bold">Menor Valor</span>
          </div>
          <div className="text-xs text-slate-500 mt-2 text-center">
            (Renda Real vs RMR)
          </div>
        </div>

        <span className="text-slate-500">×</span>

        {/* Term 2 */}
        <div className="flex flex-col items-center">
          <div className="bg-slate-800 px-4 py-2 rounded-lg border border-slate-700">
            <span className="text-purple-400 font-bold">{(totalPercent * 100).toFixed(0)}%</span>
          </div>
          <div className="text-xs text-slate-500 mt-2 text-center">
            (Taxa Base + Majorações)
          </div>
        </div>

        <span className="text-slate-500">=</span>

        {/* Result */}
        <div className="flex flex-col items-center">
          <div className="bg-green-500/20 px-6 py-3 rounded-lg border border-green-500/50 shadow-[0_0_15px_rgba(34,197,94,0.3)]">
            <span className="text-green-400 font-bold text-2xl">{subsidy.toFixed(2)}€</span>
          </div>
           <div className="text-xs text-slate-500 mt-2 text-center">
            Apoio Mensal
          </div>
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div className="flex justify-between items-center px-4">
          <span className="text-slate-400">Renda Inserida:</span>
          <span className="font-bold text-white">{rentReal}€</span>
        </div>
        <div className="flex justify-between items-center px-4">
          <span className="text-slate-400">Teto Máximo (RMR):</span>
          <span className={`font-bold ${isCapped ? 'text-yellow-400' : 'text-white'}`}>{rmr}€</span>
        </div>
        <div className="flex justify-between items-center px-4 col-span-1 md:col-span-2 bg-slate-800/50 p-2 rounded">
          <span className="text-slate-400">Valor Considerado:</span>
          <span className="font-bold text-blue-400">{usedValue}€</span>
          <span className="text-xs text-slate-500 ml-2">
            {isCapped ? '(Limitado pelo teto RMR)' : '(Valor da renda real)'}
          </span>
        </div>
      </div>
    </div>
  );
};