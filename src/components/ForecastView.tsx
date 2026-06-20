import React, { useState, useMemo } from 'react';
import { FeatureRow, StoreInfo } from '../types';
import { TrainedModelsPackage } from '../ml/regression_tree';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Calendar, Search, AlertCircle, TrendingUp, CheckCircle, HelpCircle } from 'lucide-react';
import { getDayOfWeekFromDate, STORES_METADATA } from '../data/rossmann_data';

interface ForecastProps {
  trainedModels: TrainedModelsPackage | null;
  onUpdateForecastSummary: (summary: any) => void;
}

export default function ForecastView({ trainedModels, onUpdateForecastSummary }: ForecastProps) {
  const [storeId, setStoreId] = useState<number>(1);
  const [startDateStr, setStartDateStr] = useState<string>('2025-11-01');
  const [endDateStr, setEndDateStr] = useState<string>('2025-11-30');
  
  const [overridePromo, setOverridePromo] = useState<boolean>(false);
  const [forcePromo, setForcePromo] = useState<boolean>(true);

  const activeStoreObj = useMemo(() => {
    return STORES_METADATA.find(s => s.Store === storeId) || STORES_METADATA[0];
  }, [storeId]);

  const forecastDataPoints = useMemo(() => {
    if (!trainedModels) return [];

    const points: Array<FeatureRow & { PredictedSales: number }> = [];
    const begin = new Date(startDateStr);
    const stop = new Date(endDateStr);
    
    const diffTime = Math.abs(stop.getTime() - begin.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const safeEnd = diffDays > 90 ? new Date(begin.getTime() + 90 * 24 * 60 * 60 * 1000) : stop;

    let curr = new Date(begin);
    const oneDayMs = 24 * 60 * 60 * 1000;

    while (curr <= safeEnd) {
      const year = curr.getUTCFullYear();
      const month = curr.getUTCMonth() + 1;
      const day = curr.getUTCDate();
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayOfWeek = getDayOfWeekFromDate(dateStr);
      
      let open = 1;
      if (dayOfWeek === 7) {
        open = activeStoreObj.StoreType === 'b' ? 1 : 0;
      }

      let promo = 0;
      if (overridePromo) {
        promo = forcePromo ? 1 : 0;
      } else {
        const weekIdx = Math.floor(curr.getTime() / (7 * oneDayMs));
        promo = (weekIdx % 2 === 0 && dayOfWeek <= 5) ? 1 : 0;
      }

      const testRow: FeatureRow = {
        Store: storeId,
        DayOfWeek: dayOfWeek,
        Sales: 0,
        Customers: 0,
        Open: open,
        Promo: promo,
        SchoolHoliday: 0,
        StateHoliday_a: 0,
        StateHoliday_b: 0,
        StateHoliday_c: 0,
        
        StoreType_a: activeStoreObj.StoreType === 'a' ? 1 : 0,
        StoreType_b: activeStoreObj.StoreType === 'b' ? 1 : 0,
        StoreType_c: activeStoreObj.StoreType === 'c' ? 1 : 0,
        StoreType_d: activeStoreObj.StoreType === 'd' ? 1 : 0,
        
        Assortment_a: activeStoreObj.Assortment === 'a' ? 1 : 0,
        Assortment_b: activeStoreObj.Assortment === 'b' ? 1 : 0,
        Assortment_c: activeStoreObj.Assortment === 'c' ? 1 : 0,
        
        CompetitionDistance: activeStoreObj.CompetitionDistance,
        Promo2: activeStoreObj.Promo2,
        Year: year,
        Month: month,
        Day: day,
        Week: Math.ceil(day / 7),
        Quarter: Math.ceil(month / 3),
        IsWeekend: (dayOfWeek === 6 || dayOfWeek === 7) ? 1 : 0,
        
        CompetitionAgeMonths: activeStoreObj.CompetitionOpenSinceYear > 0 
          ? Math.max(0, (year - activeStoreObj.CompetitionOpenSinceYear) * 12 + (month - activeStoreObj.CompetitionOpenSinceMonth))
          : 0,
        PromoDurationMonths: activeStoreObj.Promo2 === 1 && activeStoreObj.Promo2SinceYear > 0
          ? Math.max(0, Math.floor(((year - activeStoreObj.Promo2SinceYear) * 52 + Math.ceil(day / 7)) / 4))
          : 0,
        DateStr: dateStr
      };

      const rowObj = testRow as unknown as Record<string, number>;
      let predictedSales = 0;
      if (open === 1) {
        predictedSales = Math.round(trainedModels.gradientBoosting.predict([rowObj])[0]);
      }

      points.push({
        ...testRow,
        PredictedSales: predictedSales
      });

      curr = new Date(curr.getTime() + oneDayMs);
    }

    if (points.length > 0) {
      const openPoints = points.filter(p => p.Open === 1);
      const totalSales = points.reduce((s, p) => s + p.PredictedSales, 0);
      const avgSales = openPoints.length > 0 ? (totalSales / openPoints.length) : 0;
      const promoBoost = overridePromo ? (forcePromo ? 38 : -15) : 18;

      onUpdateForecastSummary({
        totalSales: Math.round(totalSales),
        avgSales: Math.round(avgSales),
        count: points.length,
        promoBoost
      });
    }

    return points;
  }, [trainedModels, storeId, startDateStr, endDateStr, overridePromo, forcePromo, activeStoreObj]);

  const weeklyAggregates = useMemo(() => {
    const weeks: Record<string, number> = {};
    for (const p of forecastDataPoints) {
      const weekKey = `Week ${p.Month}-${Math.ceil(p.Day / 7)}`;
      weeks[weekKey] = (weeks[weekKey] || 0) + p.PredictedSales;
    }
    return Object.entries(weeks).map(([name, sum]) => ({ name, 'Sales ($)': sum }));
  }, [forecastDataPoints]);

  const salesAlerts = useMemo(() => {
    const alerts: Array<{ date: string; value: number; type: 'closed' | 'low_footfall'; reason: string }> = [];
    for (const p of forecastDataPoints) {
      if (p.Open === 0) {
        continue;
      }
      
      if (p.PredictedSales < 3500) {
        let reason = 'Lack of active weekday promotional campaigns.';
        if (p.DayOfWeek === 7) reason = 'Sunday schedule restriction.';
        else if (p.CompetitionDistance < 1000) reason = 'Intense market friction from close-by competitor.';
        
        alerts.push({
          date: p.DateStr,
          value: p.PredictedSales,
          type: 'low_footfall',
          reason
        });
      }
    }
    return alerts.slice(0, 4);
  }, [forecastDataPoints]);

  return (
    <div id="forecasting-module" className="space-y-6">
      
      {/* Parameters Setup Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 p-5 rounded-sm bg-white border border-clean-line">
        
        {/* Store ID Pick */}
        <div className="space-y-1">
          <label className="text-[10px] uppercase font-semibold text-clean-muted block font-mono">Target Store ID:</label>
          <select
            value={storeId}
            onChange={(e) => setStoreId(Number(e.target.value))}
            className="w-full px-2.5 py-1.5 rounded-xs border border-clean-line text-xs bg-white text-clean-ink focus:outline-none focus:border-clean-accent font-sans font-medium"
          >
            {STORES_METADATA.map(s => (
              <option key={s.Store} value={s.Store}>Store #{s.Store} (Type: {s.StoreType.toUpperCase()}, Dist: {s.CompetitionDistance.toLocaleString()}m)</option>
            ))}
          </select>
        </div>

        {/* Date From */}
        <div className="space-y-1">
          <label className="text-[10px] uppercase font-semibold text-clean-muted block font-mono">Forecast Start:</label>
          <input
            type="date"
            value={startDateStr}
            onChange={(e) => setStartDateStr(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-xs border border-clean-line text-xs bg-white text-clean-ink focus:outline-none focus:border-clean-accent font-sans font-medium"
          />
        </div>

        {/* Date To */}
        <div className="space-y-1">
          <label className="text-[10px] uppercase font-semibold text-clean-muted block font-mono">Forecast End:</label>
          <input
            type="date"
            value={endDateStr}
            onChange={(e) => setEndDateStr(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-xs border border-clean-line text-xs bg-white text-clean-ink focus:outline-none focus:border-clean-accent font-sans font-medium"
          />
        </div>

        {/* What-If Overrides */}
        <div className="space-y-1 md:col-span-1 border-t md:border-t-0 md:border-l border-clean-line pt-3 md:pt-0 md:pl-5 flex flex-col justify-center">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="override-promo-chbox"
              checked={overridePromo}
              onChange={(e) => setOverridePromo(e.target.checked)}
              className="text-clean-accent rounded-xs mr-1 accent-clean-accent"
            />
            <label htmlFor="override-promo-chbox" className="text-[10px] uppercase font-mono font-bold text-clean-ink cursor-pointer">What-if: Override Promos</label>
          </div>
          {overridePromo && (
            <div className="flex gap-4 mt-2">
              <label className="flex items-center gap-1.5 text-[10px] uppercase font-mono text-clean-muted cursor-pointer">
                <input
                  type="radio"
                  name="sandbox-promo-toggle"
                  checked={forcePromo === true}
                  onChange={() => setForcePromo(true)}
                  className="accent-clean-accent"
                /> Force Active
              </label>
              <label className="flex items-center gap-1.5 text-[10px] uppercase font-mono text-clean-muted cursor-pointer">
                <input
                  type="radio"
                  name="sandbox-promo-toggle"
                  checked={forcePromo === false}
                  onChange={() => setForcePromo(false)}
                  className="accent-clean-accent"
                /> Force Quiet
              </label>
            </div>
          )}
        </div>

      </div>

      {!trainedModels ? (
        <div className="p-16 text-center bg-white border border-clean-line rounded-sm space-y-4">
          <Calendar className="w-6 h-6 text-clean-muted mx-auto" />
          <p className="text-xs text-clean-muted font-mono uppercase tracking-wider">Models must be fitted in the performance pipeline before forecasting modules are active.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          
          {/* Charts Container */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Daily predicted trend line */}
            <div className="p-5 rounded-sm bg-white border border-clean-line space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Forward-Looking daily Sales forecast</h3>
              <p className="text-xs text-clean-muted mt-0.5">Predicted daily sales trajectory. Dropoffs represent standard store closure patterns on Sunday breaks.</p>
              
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={forecastDataPoints}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.04)" />
                    <XAxis dataKey="DateStr" tick={{ fontSize: 9, fontFamily: 'JetBrains Mono', fill: '#717171' }} />
                    <YAxis tick={{ fontSize: 9, fontFamily: 'JetBrains Mono', fill: '#717171' }} />
                    <Tooltip contentStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono', borderColor: 'rgba(0,0,0,0.08)' }} />
                    <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono' }} />
                    <Line type="monotone" dataKey="PredictedSales" name="Predicted Sales ($)" stroke="#2A52BE" strokeWidth={1.5} dot={{ r: 1 }} activeDot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Aggregated Weekly Forecast chart */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-sm bg-white border border-clean-line space-y-2 md:col-span-1">
                <span className="text-[10px] font-bold text-clean-muted uppercase font-mono tracking-wider block">Total period projecteded</span>
                <strong className="text-xl font-mono text-clean-accent font-bold">
                  ${forecastDataPoints.reduce((s, p) => s + p.PredictedSales, 0).toLocaleString()}
                </strong>
                <p className="text-xs text-clean-muted leading-relaxed">
                  Cumulative target volume forecast across the {forecastDataPoints.length}-day operational timeline window.
                </p>
              </div>

              <div className="p-5 rounded-sm bg-white border border-clean-line space-y-3 md:col-span-2">
                <span className="text-[10px] font-bold text-clean-muted uppercase font-mono tracking-wider block">Weekly aggregate distribution summary</span>
                
                <div className="flex gap-2 pr-1 overflow-x-auto">
                  {weeklyAggregates.map(w => (
                    <div key={w.name} className="flex-1 min-w-[80px] p-2.5 bg-clean-bg rounded-xs border border-clean-line/50 text-center">
                      <div className="text-[9px] font-bold text-clean-muted font-mono">{w.name}</div>
                      <div className="text-xs font-bold font-mono text-clean-ink mt-1">${w['Sales ($)'].toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>

          {/* Low Sales Alert System (Right column) */}
          <div className="p-5 rounded-sm bg-white border border-clean-line space-y-4 font-sans">
            <div className="flex items-center gap-2 text-clean-ink">
              <AlertCircle className="w-4 h-4 text-clean-accent" />
              <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Operational Alert System</h3>
            </div>
            
            <p className="text-xs text-clean-muted leading-relaxed">
              Monitors daily metrics. Flags low-revenue periods (<code className="bg-clean-bg px-1 py-0.5 rounded-sm font-mono text-[10px]">&lt; $3,500</code>) to direct regional staff shifts and adjust stock rosters.
            </p>

            {salesAlerts.length > 0 ? (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                <div className="p-3 bg-clean-bg text-clean-ink border border-clean-line rounded-sm space-y-1">
                  <div className="text-[9px] font-bold uppercase tracking-wider font-mono">Operational Risk Warning Detected</div>
                  <p className="text-xs text-clean-muted">
                    Located <strong className="font-bold text-clean-ink">{salesAlerts.length} dates</strong> matching alert thresholds. Review analysis down below.
                  </p>
                </div>

                <div className="space-y-2">
                  {salesAlerts.map((alert, idx) => (
                    <div key={idx} className="p-3 rounded-sm border border-clean-line bg-clean-bg/30 space-y-1 hover:bg-clean-bg transition-colors">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-clean-ink font-mono">{alert.date}</span>
                        <span className="text-xs font-bold font-mono text-clean-accent">${alert.value.toLocaleString()}</span>
                      </div>
                      <div className="text-[11px] text-clean-muted">
                        ⚠️ <strong>Flagged:</strong> {alert.reason}
                      </div>
                      <div className="text-[10px] text-clean-muted/80 italic font-mono pt-1 leading-normal border-t border-clean-line/30 mt-1">
                        👉 Action: Adjust inventory orders and minimize unnecessary weekend shifts.
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-12 text-center rounded-sm border border-dashed border-clean-line bg-clean-bg/20 space-y-2">
                <CheckCircle className="w-6 h-6 text-clean-accent mx-auto" />
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-clean-ink uppercase font-mono tracking-wider">All Schedules Optimized</h4>
                  <p className="text-xs text-clean-muted">All active forecast days beat baseline limits ($3,500).</p>
                </div>
              </div>
            )}

            <div className="p-3.5 bg-clean-bg rounded-sm border border-clean-line text-[11px] text-clean-muted leading-relaxed">
              <strong>💡 Promotion Tips:</strong> Use "Override Promos" sandbox checkbox to see optimal recovery uplifts on low-sales calendar points.
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
