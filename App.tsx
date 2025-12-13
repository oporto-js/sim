import React, { useState, useMemo } from 'react';
import { AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend, ReferenceDot } from 'recharts';
import { Euro, MapPin, CheckCircle2, AlertTriangle, Building2, TrendingUp, Info, Trophy, Calendar, Lightbulb, User, XCircle } from 'lucide-react';

import { Municipality, Typology, SimulationData } from './types';
import { RENT_LIMITS, COLORS, RMMG } from './constants';
import { InfoCard } from './components/InfoCard';
import { FormulaDisplay } from './components/FormulaDisplay';

// Helper component for analyst notes
const AnalystTip = ({ title, children, type = 'info' }: { title: string, children?: React.ReactNode, type?: 'info' | 'warning' | 'success' | 'danger' }) => {
  const styles = {
    info: 'bg-blue-50 border-blue-200 text-blue-800 icon-blue-600',
    warning: 'bg-amber-50 border-amber-200 text-amber-800 icon-amber-600',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800 icon-emerald-600',
    danger: 'bg-red-50 border-red-200 text-red-800 icon-red-600',
  };
  
  const currentStyle = styles[type];
  const iconColor = currentStyle.split(' ').find(c => c.startsWith('icon-'))?.replace('icon-', 'text-') || 'text-blue-600';

  return (
    <div className={`mt-4 border rounded-lg p-4 flex gap-3 text-sm ${currentStyle.replace(/icon-[\w-]+/g, '')}`}>
      <Lightbulb className={`w-5 h-5 shrink-0 ${iconColor}`} />
      <div>
        <h4 className="font-bold mb-1 flex items-center gap-2">
          {title}
          <span className="text-[10px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded bg-white/50 border border-black/5">Nota do Analista</span>
        </h4>
        <div className="opacity-90 leading-relaxed">{children}</div>
      </div>
    </div>
  );
};

// Typology order for comparison
const TYPOLOGY_ORDER = [Typology.T0, Typology.T1, Typology.T2, Typology.T3, Typology.T4, Typology.T5];

function App() {
  // --- State ---
  const [data, setData] = useState<SimulationData>({
    municipality: Municipality.PORTO,
    peopleCount: 1,
    typology: Typology.T1, // Default selected typology
    incomes: [1000],
    ages: [25], // Default age
    isARU: false,
    isSingleParent: false,
    hasDisability: false,
  });

  const [simulatedRent, setSimulatedRent] = useState<number>(800);
  const [applicationYear, setApplicationYear] = useState<1 | 2 | 3>(1);
  const [chartView, setChartView] = useState<'subsidy' | 'final'>('subsidy');

  // --- Handlers ---
  const handleIncomeChange = (index: number, value: string) => {
    const newIncomes = [...data.incomes];
    newIncomes[index] = Number(value);
    setData({ ...data, incomes: newIncomes });
  };

  const handleAgeChange = (index: number, value: string) => {
    const newAges = [...data.ages];
    newAges[index] = Number(value);
    setData({ ...data, ages: newAges });
  };

  const handlePeopleCountChange = (count: number) => {
    const newIncomes = [...data.incomes];
    const newAges = [...data.ages];
    
    if (count > data.peopleCount) {
      for (let i = data.peopleCount; i < count; i++) {
        newIncomes.push(820); // Default to roughly min wage
        newAges.push(25); // Default eligible age
      }
    } else {
      newIncomes.splice(count);
      newAges.splice(count);
    }
    
    // Logic: If 1 person -> T1 default. If 2 -> T2. 
    let defaultTypology = Typology.T1;
    if (count === 1) defaultTypology = Typology.T1;
    else if (count === 2) defaultTypology = Typology.T2;
    else if (count === 3) defaultTypology = Typology.T3;
    else if (count >= 4) defaultTypology = Typology.T4;

    setData({ ...data, peopleCount: count, incomes: newIncomes, ages: newAges, typology: defaultTypology });
  };

  // --- Layer 1: Definitions & Eligibility ---

  // 1.1 Max Allowed Typology (Adequada)
  const allowedTypology = useMemo((): Typology => {
    if (data.peopleCount === 1) return Typology.T2;
    if (data.peopleCount === 2) return Typology.T2;
    if (data.peopleCount === 3) return Typology.T3;
    if (data.peopleCount === 4) return Typology.T4;
    return Typology.T5;
  }, [data.peopleCount]);

  // 1.2 RMR of the Allowed Typology (Reference Ceiling)
  const rmrAllowed = useMemo(() => {
    return RENT_LIMITS[data.municipality][allowedTypology];
  }, [data.municipality, allowedTypology]);

  // 1.3 Effective RMR for Calculation (Based on Typology Adequacy Logic)
  // If selected typology is smaller than allowed, use limit of selected.
  // If selected is larger, limit is kept at allowed (if eligible).
  const effectiveCalculationTypology = useMemo(() => {
    const selectedIdx = TYPOLOGY_ORDER.indexOf(data.typology);
    const allowedIdx = TYPOLOGY_ORDER.indexOf(allowedTypology);
    return selectedIdx < allowedIdx ? data.typology : allowedTypology;
  }, [data.typology, allowedTypology]);

  const rmrCalculation = useMemo(() => {
    return RENT_LIMITS[data.municipality][effectiveCalculationTypology];
  }, [data.municipality, effectiveCalculationTypology]);

  // 1.4 Household Income
  const householdIncome = useMemo(() => {
    return data.incomes.reduce((acc, curr) => acc + curr, 0);
  }, [data.incomes]);

  // 1.5 Max Rent by Effort Rate (60%)
  const maxEffortRent = useMemo(() => {
    return householdIncome * 0.60;
  }, [householdIncome]);

  // 1.6 STRICT ELIGIBILITY CHECK FUNCTION
  const checkEligibility = (rent: number) => {
    const reasons: string[] = [];

    // Rule A: Age
    const validAge = data.ages.every(a => a >= 18);
    let ageCheck = false;
    if (validAge) {
      if (data.peopleCount === 2) {
        // Couple exception: one can be up to 37 if other <= 35
        const over35 = data.ages.filter(a => a > 35);
        if (over35.length === 0) ageCheck = true;
        else if (over35.length === 1 && over35[0] <= 37) ageCheck = true;
      } else {
        // Everyone must be <= 35
        if (data.ages.every(a => a <= 35)) ageCheck = true;
      }
    }
    if (!ageCheck) reasons.push("Idade inválida (18-35 anos, excepção casal até 37)");

    // Rule B: Effort Rate (Golden Rule)
    if (rent > maxEffortRent) {
      reasons.push(`Taxa de esforço superior a 60% (Máx: ${maxEffortRent.toFixed(0)}€)`);
    }

    // Rule C: Typology Exception
    const selectedIdx = TYPOLOGY_ORDER.indexOf(data.typology);
    const allowedIdx = TYPOLOGY_ORDER.indexOf(allowedTypology);
    
    if (selectedIdx > allowedIdx) {
      // If typology > allowed, Rent MUST be <= RMR of Allowed Typology
      if (rent > rmrAllowed) {
        reasons.push(`Tipologia superior à adequada (${allowedTypology}) com renda superior ao teto (${rmrAllowed}€).`);
      }
    }

    return {
      isEligible: reasons.length === 0,
      reasons
    };
  };

  const currentEligibility = checkEligibility(simulatedRent);

  // --- Layer 2: Financial Calculation ---

  // 2.1 Percentages
  const basePercent = useMemo(() => {
    switch (applicationYear) {
      case 1: return 0.50;
      case 2: return 0.35;
      case 3: return 0.25;
      default: return 0.50;
    }
  }, [applicationYear]);

  const bonusPercent = useMemo(() => {
    let bonus = 0;
    if (data.isARU) bonus += 0.20;
    if (data.isSingleParent) bonus += 0.20;
    if (data.hasDisability) bonus += 0.20;
    return bonus;
  }, [data.isARU, data.isSingleParent, data.hasDisability]);

  const totalPercent = Math.min(basePercent + bonusPercent, 0.75);

  // 2.2 Subsidy Calculation Logic
  const calculateSubsidy = (rent: number) => {
    // 1. Base Incidence: Lower of Rent vs RMR (Calculation)
    const base = Math.min(rent, rmrCalculation);
    // 2. Apply Rate
    return base * totalPercent;
  };

  const currentSubsidy = currentEligibility.isEligible ? calculateSubsidy(simulatedRent) : 0;

  // --- Ranking Score (Auxiliary) ---
  const rankingDetails = useMemo(() => {
    const incomeRatio = householdIncome / RMMG;
    const factorR = Math.max(0, 100 - (25 * incomeRatio));

    let factorA = 1 + (0.7 * (data.peopleCount - 1));
    if (data.hasDisability) factorA += 0.25;
    if (data.isSingleParent) factorA += 0.25;

    const score = factorR * factorA;
    return { factorR, factorA, score, incomeRatio };
  }, [householdIncome, data.peopleCount, data.hasDisability, data.isSingleParent]);


  // --- Chart Data Generation ---
  const chartData = useMemo(() => {
    const points = [];
    const step = 10;
    // Graph range logic
    const maxGraphRent = Math.max(rmrAllowed * 1.5, maxEffortRent + 200, 1600);

    for (let r = 200; r <= maxGraphRent; r += step) {
      const eligibility = checkEligibility(r);
      let subsidy = 0;
      let finalCost = r;

      if (eligibility.isEligible) {
        subsidy = calculateSubsidy(r);
        finalCost = r - subsidy;
      }

      points.push({
        rent: r,
        subsidy: parseFloat(subsidy.toFixed(2)),
        finalCost: parseFloat(finalCost.toFixed(2)),
        ineligible: !eligibility.isEligible ? 1 : 0,
        effortLimit: parseFloat(maxEffortRent.toFixed(0)),
      });
    }
    return points;
  }, [rmrAllowed, maxEffortRent, totalPercent, data.ages, data.typology, data.peopleCount, householdIncome, checkEligibility, calculateSubsidy]); // Dependencies updated

  // Ranking Chart
  const rankingChartData = useMemo(() => {
    const points = [];
    const step = 50;
    const maxGraphIncome = Math.max(householdIncome * 1.5, RMMG * 4.5);
    const factorA = rankingDetails.factorA;

    for (let inc = RMMG; inc <= maxGraphIncome; inc += step) {
      const ratio = inc / RMMG;
      const fR = Math.max(0, 100 - (25 * ratio));
      const sc = fR * factorA;
      
      points.push({
        income: inc,
        score: parseFloat(sc.toFixed(1)),
      });
    }
    return points;
  }, [rankingDetails.factorA, householdIncome]);


  return (
    <div className="min-h-screen pb-20 bg-slate-50">
      
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-6 h-6 text-indigo-600" />
            <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent">
              Porta 65 Jovem <span className="text-slate-400 font-medium text-sm ml-1 hidden sm:inline-block">Simulador 2024</span>
            </h1>
          </div>
          <div className="text-xs font-medium px-3 py-1 bg-green-100 text-green-700 rounded-full border border-green-200 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            DL 42/2024
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Inputs */}
          <div className="lg:col-span-4 space-y-6">
            <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-indigo-500" />
                Dados do Agregado
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Concelho</label>
                  <select 
                    value={data.municipality}
                    onChange={(e) => setData({...data, municipality: e.target.value as Municipality})}
                    className="w-full rounded-lg border-slate-300 border p-2.5 text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    {Object.values(Municipality).map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Nº de Candidatos</label>
                  <div className="flex items-center gap-4">
                    <input 
                      type="range" 
                      min="1" 
                      max="5" 
                      value={data.peopleCount}
                      onChange={(e) => handlePeopleCountChange(Number(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                    <span className="text-lg font-bold text-indigo-600 w-8 text-center">{data.peopleCount}</span>
                  </div>
                </div>

                {/* Candidate Details */}
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-6 gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wide text-center">
                    <div className="col-span-1"></div>
                    <div className="col-span-2">Idade</div>
                    <div className="col-span-3">Rendimento Mensal</div>
                  </div>
                  {data.incomes.map((income, idx) => (
                    <div key={idx} className="grid grid-cols-6 gap-2 items-center">
                      <div className="col-span-1 bg-slate-100 py-2 rounded-lg text-slate-500 text-xs font-bold text-center">
                        #{idx + 1}
                      </div>
                      <div className="col-span-2 relative">
                        <input 
                          type="number"
                          min="18"
                          max="99"
                          value={data.ages[idx]}
                          onChange={(e) => handleAgeChange(idx, e.target.value)}
                          className="w-full rounded-lg border-slate-300 border p-2 text-slate-700 text-center focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                        <span className="absolute right-2 top-2 text-xs text-slate-400">anos</span>
                      </div>
                      <div className="col-span-3 relative">
                        <input 
                          type="number"
                          min="0"
                          value={income}
                          onChange={(e) => handleIncomeChange(idx, e.target.value)}
                          className="w-full rounded-lg border-slate-300 border p-2 text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none pr-6"
                        />
                        <span className="absolute right-2 top-2 text-xs text-slate-400">€</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-medium text-slate-600">Tipologia da Casa</label>
                    <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                      Adequada: {allowedTypology}
                    </span>
                  </div>
                  <select 
                    value={data.typology}
                    onChange={(e) => setData({...data, typology: e.target.value as Typology})}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    {Object.values(Typology).map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Bonifications */}
            <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-indigo-500" />
                Bonificações
              </h2>
              <div className="space-y-3">
                <label className="flex items-start p-3 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
                  <input 
                    type="checkbox"
                    checked={data.isARU}
                    onChange={(e) => setData({...data, isARU: e.target.checked})}
                    className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300 mt-0.5"
                  />
                  <span className="ml-3 text-sm text-slate-700">Área de Reabilitação Urbana (+20%)</span>
                </label>
                <label className="flex items-start p-3 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
                  <input 
                    type="checkbox"
                    checked={data.isSingleParent}
                    onChange={(e) => setData({...data, isSingleParent: e.target.checked})}
                    className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300 mt-0.5"
                  />
                  <span className="ml-3 text-sm text-slate-700">Família Monoparental (+20%)</span>
                </label>
                <label className="flex items-start p-3 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
                  <input 
                    type="checkbox"
                    checked={data.hasDisability}
                    onChange={(e) => setData({...data, hasDisability: e.target.checked})}
                    className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300 mt-0.5"
                  />
                  <span className="ml-3 text-sm text-slate-700">Portador de Deficiência (+20%)</span>
                </label>
              </div>
            </section>

            <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-500" />
                Ano da Candidatura
              </h2>
              <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
                 {[1, 2, 3].map((year) => (
                   <button
                     key={year}
                     onClick={() => setApplicationYear(year as 1|2|3)}
                     className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                       applicationYear === year 
                         ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-black/5' 
                         : 'text-slate-500 hover:text-slate-700'
                     }`}
                   >
                     {year}º Ano
                   </button>
                 ))}
              </div>
            </section>
          </div>

          {/* Right Column: Visualization */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
               <InfoCard 
                 label="Tipologia Adequada" 
                 value={allowedTypology} 
                 subtext={`Máximo p/ ${data.peopleCount} pax`}
               />
               <InfoCard label="Teto Cálculo (RMR)" value={`${rmrCalculation}€`} />
               <InfoCard label="Limite 60% (Esforço)" value={`${maxEffortRent.toFixed(0)}€`} />
               <InfoCard label="Taxa Apoio" value={`${(totalPercent * 100).toFixed(0)}%`} colorClass="text-green-600" />
            </div>

            {/* Slider for Current Rent Input */}
             <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-center mb-4">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <Euro className="w-4 h-4" />
                    Simular Valor da Renda
                  </label>
                  <span className="text-2xl font-bold text-slate-900">{simulatedRent}€</span>
                </div>
                <input 
                  type="range"
                  min="200"
                  max="2000"
                  step="10"
                  value={simulatedRent}
                  onChange={(e) => setSimulatedRent(Number(e.target.value))}
                  className="w-full h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-500"
                />
                 
                 {/* Eligibility Status Banner */}
                 <div className={`mt-6 p-4 rounded-xl border flex items-start gap-3 ${currentEligibility.isEligible ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                    {currentEligibility.isEligible ? (
                      <CheckCircle2 className="w-6 h-6 text-green-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <h3 className={`font-bold ${currentEligibility.isEligible ? 'text-green-800' : 'text-red-800'}`}>
                        {currentEligibility.isEligible ? 'Candidatura Elegível' : 'Candidatura Inelegível'}
                      </h3>
                      {!currentEligibility.isEligible && (
                        <ul className="mt-1 list-disc list-inside text-sm text-red-700 space-y-1">
                          {currentEligibility.reasons.map((r, i) => <li key={i}>{r}</li>)}
                        </ul>
                      )}
                      {currentEligibility.isEligible && (
                        <p className="text-sm text-green-700 mt-1">Cumpre todos os critérios de elegibilidade para a renda selecionada.</p>
                      )}
                    </div>
                 </div>
            </div>

            {/* Formula Visualization */}
            <FormulaDisplay 
              rentReal={simulatedRent}
              rmr={rmrCalculation}
              totalPercent={totalPercent}
              subsidy={currentSubsidy}
              year={applicationYear}
            />

            {/* Analyst Tips */}
            {simulatedRent > rmrCalculation && currentEligibility.isEligible && (
               <AnalystTip title="Teto Máximo Atingido" type="warning">
                  A sua renda ({simulatedRent}€) é superior ao Teto de Referência ({rmrCalculation}€). 
                  Pelas novas regras, <strong>mantém-se elegível</strong>, mas o subsídio incide apenas sobre os {rmrCalculation}€. O valor excedente é pago integralmente por si.
               </AnalystTip>
            )}

            {/* Financing Chart */}
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-indigo-500" />
                  Gráfico de Financiamento
                </h3>
                
                <div className="flex bg-slate-100 p-1 rounded-lg">
                  <button 
                    onClick={() => setChartView('subsidy')}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${chartView === 'subsidy' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    Valor do Apoio
                  </button>
                  <button 
                    onClick={() => setChartView('final')}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${chartView === 'final' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    Custo Final
                  </button>
                </div>
              </div>

              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSubsidy" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.4}/>
                        <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0.05}/>
                      </linearGradient>
                      <linearGradient id="colorFinal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.secondary} stopOpacity={0.4}/>
                        <stop offset="95%" stopColor={COLORS.secondary} stopOpacity={0.05}/>
                      </linearGradient>
                    </defs>
                    
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="rent" 
                      label={{ value: 'Valor da Renda (€)', position: 'insideBottom', offset: -5 }} 
                      tickLine={false}
                      axisLine={false}
                      tick={{fill: '#64748b', fontSize: 12}}
                    />
                    <YAxis 
                      tickLine={false}
                      axisLine={false}
                      tick={{fill: '#64748b', fontSize: 12}}
                      unit="€"
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                      formatter={(value: number, name: string, props: any) => {
                         if (props.payload.ineligible && name !== 'effortLimit') return [<span className="text-red-500 font-bold">Inelegível</span>, name];
                         return [`${value}€`, name === 'subsidy' ? 'Apoio' : 'Custo Final'];
                      }}
                      labelFormatter={(label) => `Renda: ${label}€`}
                    />
                    <Legend />

                    {/* Reference Lines for Constraints */}
                    <ReferenceLine x={maxEffortRent} stroke={COLORS.danger} strokeDasharray="3 3" label={{ value: 'Limite 60%', fill: COLORS.danger, fontSize: 12, position: 'insideTopRight' }} />
                    <ReferenceLine x={rmrAllowed} stroke={COLORS.warning} strokeDasharray="5 5" label={{ value: `Teto RMR Adequado`, fill: COLORS.warning, fontSize: 12, position: 'insideTopRight' }} />

                    {chartView === 'subsidy' ? (
                      <Area 
                        type="monotone" 
                        dataKey="subsidy" 
                        stroke={COLORS.primary} 
                        fillOpacity={1} 
                        fill="url(#colorSubsidy)" 
                        name="Apoio Mensal"
                        animationDuration={500}
                        strokeWidth={3}
                      />
                    ) : (
                      <Area 
                        type="monotone" 
                        dataKey="finalCost" 
                        stroke={COLORS.secondary} 
                        fillOpacity={1} 
                        fill="url(#colorFinal)" 
                        name="Custo para o Jovem"
                        animationDuration={500}
                        strokeWidth={3}
                      />
                    )}
                     <ReferenceDot x={simulatedRent} y={chartView === 'subsidy' ? (currentEligibility.isEligible ? currentSubsidy : 0) : (currentEligibility.isEligible ? simulatedRent - currentSubsidy : simulatedRent)} r={6} fill={COLORS.accent} stroke="#fff" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

             {/* Ranking Score Section */}
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <div>
                   <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-purple-600" />
                    Pontuação & Seriação
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">Pontuação usada em caso de desempate por falta de verbas.</p>
                </div>
                <div className="bg-purple-50 px-4 py-2 rounded-lg border border-purple-100">
                  <span className="text-purple-900 font-bold text-2xl">{rankingDetails.score.toFixed(1)}</span>
                  <span className="text-purple-600 text-xs ml-1 font-semibold">Pontos</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 {/* Ranking Details Text */}
                 <div className="space-y-4 text-sm text-slate-600">
                    <p>A pontuação (<strong>P</strong>) é calculada pela fórmula: <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-800">P = R × A</code></p>
                    
                    <div className="grid grid-cols-2 gap-4">
                       <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="font-semibold text-slate-800 mb-1">Fator Rendimento (R)</div>
                          <div className="text-xl font-bold text-blue-600 mb-1">{rankingDetails.factorR.toFixed(1)}</div>
                          <p className="text-xs">Baseado no rendimento face ao RMMG ({RMMG}€). Quanto menor o rendimento, maior o fator.</p>
                       </div>
                       <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="font-semibold text-slate-800 mb-1">Fator Agregado (A)</div>
                          <div className="text-xl font-bold text-green-600 mb-1">{rankingDetails.factorA.toFixed(2)}</div>
                          <p className="text-xs">Baseado no nº de pessoas ({data.peopleCount}) e bonificações sociais.</p>
                       </div>
                    </div>

                    <AnalystTip title="A Pontuação é Invariável" type="warning">
                      A sua pontuação depende <strong>exclusivamente</strong> do seu rendimento e da composição do agregado. Escolher uma casa mais cara ou mudar de concelho <strong>NÃO</strong> altera a sua posição na fila de espera.
                    </AnalystTip>
                 </div>

                 {/* Ranking Chart */}
                 <div className="h-[200px] w-full bg-slate-50 rounded-xl border border-slate-200 p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={rankingChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis 
                          dataKey="income" 
                          label={{ value: 'Rendimento (€)', position: 'insideBottom', offset: -5 }} 
                          tickLine={false}
                          axisLine={false}
                          tick={{fill: '#64748b', fontSize: 10}}
                        />
                        <YAxis 
                          tickLine={false}
                          axisLine={false}
                          tick={{fill: '#64748b', fontSize: 10}}
                          domain={[0, 'auto']}
                        />
                        <Tooltip 
                          contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', fontSize: '12px' }}
                          formatter={(value: number) => [value, 'Pontos']}
                          labelFormatter={(label) => `Rend: ${label}€`}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="score" 
                          stroke={COLORS.purple} 
                          strokeWidth={2}
                          dot={false}
                          name="Pontuação"
                        />
                        <ReferenceDot x={householdIncome} y={rankingDetails.score} r={5} fill={COLORS.purple} stroke="#fff" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                 </div>
              </div>
            </section>

          </div>
        </div>
      </main>
    </div>
  );
}

export default App;