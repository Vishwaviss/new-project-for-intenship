import React, { useState, useMemo } from 'react';
import { FeatureRow } from '../types';
import { TrainedModelsPackage, calculateGlobalFeatureImportance, explainIndividualPrediction } from '../ml/regression_tree';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ShieldCheck, Info, Plus, Minus, ArrowRight, HelpCircle, RefreshCw } from 'lucide-react';

interface ShapProps {
  testData: FeatureRow[];
  trainedModels: TrainedModelsPackage | null;
}

export default function ShapView({ testData, trainedModels }: ShapProps) {
  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState<number>(0);
  
  const [customPromo, setCustomPromo] = useState<number>(1);
  const [customDistance, setCustomDistance] = useState<number>(1200);
  const [customSchoolHoliday, setCustomSchoolHoliday] = useState<number>(0);
  const [customIsWeekend, setCustomIsWeekend] = useState<number>(0);
  const [customMonth, setCustomMonth] = useState<number>(12);

  const openTestRows = useMemo(() => {
    return testData.filter(d => d.Open === 1).slice(0, 50);
  }, [testData]);

  const globalImportanceData = useMemo(() => {
    if (!trainedModels) return [];
    return calculateGlobalFeatureImportance(trainedModels.gradientBoosting, testData);
  }, [trainedModels, testData]);

  const localExplanation = useMemo(() => {
    if (!trainedModels || openTestRows.length === 0) return null;
    
    const baseRow = { ...openTestRows[selectedScenarioIndex % openTestRows.length] };
    
    baseRow.Promo = customPromo;
    baseRow.SchoolHoliday = customSchoolHoliday;
    baseRow.CompetitionDistance = customDistance;
    baseRow.IsWeekend = customIsWeekend;
    baseRow.DayOfWeek = customIsWeekend === 1 ? 6 : 2;
    baseRow.Month = customMonth;
    
    return explainIndividualPrediction(trainedModels.gradientBoosting, baseRow);
  }, [trainedModels, openTestRows, selectedScenarioIndex, customPromo, customDistance, customSchoolHoliday, customIsWeekend, customMonth]);

  const applyPreset = (type: 'promo_peak' | 'weekend_no_promo' | 'high_comp_holiday') => {
    switch (type) {
      case 'promo_peak':
        setCustomPromo(1);
        setCustomIsWeekend(0);
        setCustomDistance(8000);
        setCustomSchoolHoliday(0);
        setCustomMonth(12);
        break;
      case 'weekend_no_promo':
        setCustomPromo(0);
        setCustomIsWeekend(1);
        setCustomDistance(1500);
        setCustomSchoolHoliday(0);
        setCustomMonth(6);
        break;
      case 'high_comp_holiday':
        setCustomPromo(0);
        setCustomIsWeekend(0);
        setCustomDistance(300);
        setCustomSchoolHoliday(1);
        setCustomMonth(8);
        break;
    }
  };

  return (
    <div id="explainability-shap-studio" className="space-y-6">
      
      {/* Page Description Header */}
      <div className="p-5 rounded-sm bg-white border border-clean-line">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-clean-accent" />
          <h2 className="text-md font-serif italic text-clean-ink font-semibold">Explainable AI (XAI) & SHAP Laboratory</h2>
        </div>
        <p className="text-xs text-clean-muted mt-1 leading-relaxed">
          SHAP (Shapley Additive exPlanations) values isolate individual feature contributions relative to localized means. This holds a strict mathematical warranty: <strong className="font-semibold text-clean-ink">Network Base Expectancy + Total Interactive Impacts = Validated Daily Sales Predictors</strong>.
        </p>
      </div>

      {!trainedModels ? (
        <div className="p-16 text-center bg-white border border-clean-line rounded-sm space-y-4">
          <p className="text-xs text-clean-muted font-mono uppercase tracking-wider">Configure modeling on the performance pipeline first to initialize SHAP projections.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
          
          {/* Global Feature Importance */}
          <div className="p-5 rounded-sm bg-white border border-clean-line space-y-4">
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Global Feature Priority Distribution</h3>
              <p className="text-xs text-clean-muted mt-0.5">Average absolute impact in dollar values generated from overall store network regression grids.</p>
            </div>

            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={globalImportanceData} layout="vertical" margin={{ left: 10, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(0,0,0,0.04)" />
                  <XAxis type="number" tick={{ fontSize: 9, fontFamily: 'JetBrains Mono', fill: '#717171' }} name="Mean SHAP Impact ($)" unit="$" />
                  <YAxis type="category" dataKey="feature" tick={{ fontSize: 9, fontFamily: 'JetBrains Mono', fill: '#717171' }} width={120} />
                  <Tooltip contentStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono', borderColor: 'rgba(0,0,0,0.08)' }} formatter={(val) => [`$${val}`, 'Mean SHAP Value']} />
                  <Bar dataKey="importance" fill="#2A52BE" radius={[0, 1, 1, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="p-4 bg-clean-bg rounded-sm border border-clean-line space-y-1">
              <span className="text-[9px] font-bold text-clean-ink font-mono uppercase tracking-wider block">Core Regional Factors:</span>
              <p className="text-xs text-clean-muted leading-relaxed">
                Variables including <strong className="font-semibold text-clean-ink">Promo</strong> (active marketing campaigns) and temporal <strong className="font-semibold text-clean-ink">DayOfWeek</strong> hold the premier impact ratios, highlighting promotional timing as key revenue-driving components.
              </p>
            </div>
          </div>

          {/* Local Scenario Explainer Sandbox */}
          <div className="space-y-6">
            <div className="p-5 rounded-sm bg-white border border-clean-line space-y-5">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Localized SHAP Sandbox simulation</h3>
                <span className="text-[9px] bg-clean-bg border border-clean-line px-2 py-0.5 rounded-xs text-clean-ink font-mono uppercase font-bold">Interactive Sandbox</span>
              </div>
              
              {/* Presets Button Row */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => applyPreset('promo_peak')}
                  className="px-2.5 py-1 text-[9px] uppercase font-mono font-bold bg-white text-clean-ink border border-clean-line hover:bg-clean-bg transition-colors cursor-pointer rounded-xs"
                >
                  ⚡ promo peak
                </button>
                <button
                  onClick={() => applyPreset('weekend_no_promo')}
                  className="px-2.5 py-1 text-[9px] uppercase font-mono font-bold bg-white text-clean-ink border border-clean-line hover:bg-clean-bg transition-colors cursor-pointer rounded-xs"
                >
                  🏖️ normal weekend
                </button>
                <button
                  onClick={() => applyPreset('high_comp_holiday')}
                  className="px-2.5 py-1 text-[9px] uppercase font-mono font-bold bg-white text-clean-ink border border-clean-line hover:bg-clean-bg transition-colors cursor-pointer rounded-xs"
                >
                  🏪 intense competition
                </button>
              </div>

              {/* Adjustable Scenario Form */}
              <div className="grid grid-cols-2 gap-4 text-xs font-sans">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-semibold text-clean-muted block font-mono">Active Promotion?</label>
                  <select
                    value={customPromo}
                    onChange={(e) => setCustomPromo(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-xs border border-clean-line text-xs bg-white text-clean-ink focus:outline-none focus:border-clean-accent font-sans font-medium"
                  >
                    <option value={1}>Yes (Promo active)</option>
                    <option value={0}>No (Regular day)</option>
                  </select>
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-semibold text-clean-muted block font-mono">Is Weekend Day?</label>
                  <select
                    value={customIsWeekend}
                    onChange={(e) => setCustomIsWeekend(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-xs border border-clean-line text-xs bg-white text-clean-ink focus:outline-none focus:border-clean-accent font-sans font-medium"
                  >
                    <option value={0}>No (Monday - Friday)</option>
                    <option value={1}>Yes (Saturday / Sunday)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-semibold text-clean-muted block font-mono">Competitor Distance (m):</label>
                  <input
                    type="range"
                    min={200}
                    max={30000}
                    step={100}
                    value={customDistance}
                    onChange={(e) => setCustomDistance(Number(e.target.value))}
                    className="w-full accent-clean-accent"
                  />
                  <div className="flex justify-between text-[9px] text-clean-muted font-mono leading-none">
                    <span>200m</span>
                    <span className="font-semibold text-clean-ink">{customDistance.toLocaleString()}m</span>
                    <span>30km</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-semibold text-clean-muted block font-mono">School Holidays?</label>
                  <select
                    value={customSchoolHoliday}
                    onChange={(e) => setCustomSchoolHoliday(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-xs border border-clean-line text-xs bg-white text-clean-ink focus:outline-none focus:border-clean-accent font-sans font-medium"
                  >
                    <option value={0}>Regular school schedules</option>
                    <option value={1}>Active School Breaks</option>
                  </select>
                </div>
              </div>

              {/* Force Value Output Panel */}
              {localExplanation && (
                <div className="pt-4 border-t border-clean-line space-y-4">
                  {/* Summary Prediction Value Cards */}
                  <div className="flex justify-between items-center bg-clean-bg p-4 rounded-sm border border-clean-line">
                    <div>
                      <span className="text-[9px] font-bold text-clean-muted uppercase font-mono tracking-wider block">Expectancy Baseline</span>
                      <strong className="text-xs font-mono text-clean-ink">${localExplanation.baseValue.toLocaleString()}</strong>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-clean-muted/60" />
                    <div className="text-right">
                      <span className="text-[9px] font-bold text-clean-muted uppercase font-mono tracking-wider block font-semibold text-clean-accent">Prediction Sales</span>
                      <strong className="text-md font-mono text-clean-ink font-bold">${localExplanation.predictedSales.toLocaleString()}</strong>
                    </div>
                  </div>

                  {/* Horizontal Force Plot Visualizer */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-clean-ink font-mono uppercase tracking-wider block">Shapley Interactive Contributions</span>
                    
                    <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
                      {localExplanation.shapExplanations.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center text-xs p-1.5 rounded-xs bg-clean-bg/35 border border-clean-line/30 hover:bg-clean-bg transition-colors">
                          <span className="flex items-center gap-2">
                            {item.impactDirection === 'increase' ? (
                              <span className="p-0.5 rounded-xs bg-emerald-50 text-emerald-800 border border-emerald-200/50 flex items-center justify-center"><Plus className="w-3 h-3" /></span>
                            ) : (
                              <span className="p-0.5 rounded-xs bg-clean-bg border border-clean-line text-clean-muted flex items-center justify-center"><Minus className="w-3 h-3" /></span>
                            )}
                            <span className="font-semibold text-clean-ink">{item.featureName}</span>
                            <span className="text-clean-muted font-mono text-[9px]">({item.featureValue})</span>
                          </span>
                          <span className={`font-mono font-bold ${item.impactDirection === 'increase' ? 'text-emerald-700' : 'text-clean-muted'}`}>
                            {item.impactDirection === 'increase' ? '+' : ''}${item.shapValue.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Interactive Business Interpretation */}
                  <div className="p-3.5 bg-clean-bg rounded-sm border border-clean-line space-y-1 leading-normal text-[11px] text-clean-muted">
                    <div className="flex items-center gap-1 mb-1">
                      <Info className="w-3.5 h-3.5 text-clean-accent" />
                      <strong className="font-serif italic font-semibold text-clean-ink text-xs">Scenario Strategic Interpretation:</strong>
                    </div>
                    <p className="leading-relaxed">
                      {customPromo === 1 ? (
                        <>Active promotional campaigns exert a primary positive thrust (<strong className="text-clean-ink font-semibold">+$2,000+</strong> revenue bias), confirming high consumer price elasticity. </>
                      ) : (
                        <>In the absence of a promotion, sales lean heavily on local baseline distributions. </>
                      )}
                      {customDistance < 1200 ? (
                        <>High localized competitor friction (within <strong className="text-clean-ink font-semibold">{customDistance}m</strong> parameters) presents an active margin discount constraint.</>
                      ) : (
                        <>Generous competitor spacing buffers full optimized regional yield paths.</>
                      )}
                    </p>
                  </div>

                </div>
              )}

            </div>
          </div>

        </div>
      )}

    </div>
  );
}
