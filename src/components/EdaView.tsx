import React, { useState, useMemo } from 'react';
import { FeatureRow, StoreInfo } from '../types';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ScatterChart, Scatter } from 'recharts';
import { Calendar, Percent, Landmark, Navigation2, HelpCircle } from 'lucide-react';

interface EdaProps {
  data: FeatureRow[];
  stores: StoreInfo[];
}

export default function EdaView({ data, stores }: EdaProps) {
  const [selectedStore, setSelectedStore] = useState<number | 'all'>('all');
  const [activeTab, setActiveTab ] = useState<'trends' | 'promo' | 'holiday' | 'competition' | 'store'>('trends');

  // Filter data based on selected store
  const filteredData = useMemo(() => {
    if (selectedStore === 'all') return data;
    return data.filter(d => d.Store === selectedStore);
  }, [data, selectedStore]);

  // 1. Seasonal Trends (aggregated daily/monthly/quarterly)
  const monthlyTrends = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const groups: Record<number, { count: number; salesSum: number; custSum: number }> = {};
    for (let i = 1; i <= 12; i++) groups[i] = { count: 0, salesSum: 0, custSum: 0 };

    for (const d of filteredData) {
      if (d.Open === 1) {
        groups[d.Month].count++;
        groups[d.Month].salesSum += d.Sales;
        groups[d.Month].custSum += d.Customers;
      }
    }

    return Object.entries(groups).map(([monthNum, meta]) => {
      const avgSales = meta.count > 0 ? meta.salesSum / meta.count : 0;
      const avgCust = meta.count > 0 ? meta.custSum / meta.count : 0;
      return {
        month: months[Number(monthNum) - 1],
        'Average Sales ($)': Math.round(avgSales),
        'Average Customers': Math.round(avgCust)
      };
    });
  }, [filteredData]);

  // DayOfWeek trends
  const weekdayTrends = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const groups: Record<number, { count: number; sum: number }> = {};
    for (let i = 1; i <= 7; i++) groups[i] = { count: 0, sum: 0 };

    for (const d of filteredData) {
      if (d.Open === 1) {
        groups[d.DayOfWeek].count++;
        groups[d.DayOfWeek].sum += d.Sales;
      }
    }

    return Object.entries(groups).map(([dayNum, meta]) => {
      const avg = meta.count > 0 ? meta.sum / meta.count : 0;
      return {
        day: days[Number(dayNum) - 1],
        'Average Sales ($)': Math.round(avg)
      };
    });
  }, [filteredData]);

  // 2. Promotion Impact Analysis
  const promoAnalysis = useMemo(() => {
    let promoCount = 0, promoSum = 0;
    let nonPromoCount = 0, nonPromoSum = 0;

    for (const d of filteredData) {
      if (d.Open === 1) {
        if (d.Promo === 1) {
          promoCount++;
          promoSum += d.Sales;
        } else {
          nonPromoCount++;
          nonPromoSum += d.Sales;
        }
      }
    }

    const avgPromo = promoCount > 0 ? promoSum / promoCount : 0;
    const avgNonPromo = nonPromoCount > 0 ? nonPromoSum / nonPromoCount : 0;
    const liftPct = avgNonPromo > 0 ? ((avgPromo - avgNonPromo) / avgNonPromo) * 100 : 0;

    return {
      chartData: [
        { name: 'Regular Days', 'Average Daily Sales ($)': Math.round(avgNonPromo), fill: '#717171' },
        { name: 'Active Promo Days', 'Average Daily Sales ($)': Math.round(avgPromo), fill: '#2A52BE' }
      ],
      liftPct: Math.round(liftPct * 10) / 10,
      promoCount
    };
  }, [filteredData]);

  // 3. Holiday Analysis (State & School Holiday comparisons)
  const holidayAnalysis = useMemo(() => {
    let regularCount = 0, regularSales = 0;
    let schoolHolidayCount = 0, schoolHolidaySales = 0;
    let stateHolidayCount = 0, stateHolidaySales = 0;

    for (const d of filteredData) {
      if (d.Open === 1) {
        const isStateHoliday = d.StateHoliday_a === 1 || d.StateHoliday_b === 1 || d.StateHoliday_c === 1;
        if (isStateHoliday) {
          stateHolidayCount++;
          stateHolidaySales += d.Sales;
        } else if (d.SchoolHoliday === 1) {
          schoolHolidayCount++;
          schoolHolidaySales += d.Sales;
        } else {
          regularCount++;
          regularSales += d.Sales;
        }
      }
    }

    const avgRegular = regularCount > 0 ? regularSales / regularCount : 0;
    const avgSchool = schoolHolidayCount > 0 ? schoolHolidaySales / schoolHolidayCount : 0;
    const avgState = stateHolidayCount > 0 ? stateHolidaySales / stateHolidayCount : 0;

    return [
      { name: 'Regular Workdays', 'Average Sales ($)': Math.round(avgRegular) },
      { name: 'School Holidays', 'Average Sales ($)': Math.round(avgSchool) },
      { name: 'State Holidays (Open)', 'Average Sales ($)': Math.round(avgState) }
    ];
  }, [filteredData]);

  // 4. Competition Analysis (Distance vs Sales, aggregated over all stores)
  const competitionScatter = useMemo(() => {
    const storeMap: Record<number, { dist: number; salesSum: number; count: number }> = {};
    
    for (const d of data) {
      if (d.Open === 1) {
        if (!storeMap[d.Store]) {
          storeMap[d.Store] = { dist: d.CompetitionDistance, salesSum: 0, count: 0 };
        }
        storeMap[d.Store].salesSum += d.Sales;
        storeMap[d.Store].count++;
      }
    }

    return Object.entries(storeMap).map(([id, meta]) => ({
      storeId: `Store ${id}`,
      'Competition Distance (m)': meta.dist,
      'Average Daily Sales ($)': Math.round(meta.salesSum / meta.count)
    }));
  }, [data]);

  // 5. Store-by-Store Analysis (Ranking)
  const storeRanking = useMemo(() => {
    const rankings: Record<number, { type: string; assort: string; salesSum: number; count: number }> = {};
    for (const d of data) {
      if (d.Open === 1) {
        if (!rankings[d.Store]) {
          const item = stores.find(s => s.Store === d.Store);
          rankings[d.Store] = {
            type: item?.StoreType.toUpperCase() || 'A',
            assort: item?.Assortment.toUpperCase() || 'A',
            salesSum: 0,
            count: 0
          };
        }
        rankings[d.Store].salesSum += d.Sales;
        rankings[d.Store].count++;
      }
    }

    return Object.entries(rankings).map(([id, meta]) => ({
      storeId: Number(id),
      'Average Sales ($)': Math.round(meta.salesSum / meta.count),
      type: meta.type,
      assortment: meta.assort
    })).sort((a, b) => b['Average Sales ($)'] - a['Average Sales ($)']);
  }, [data, stores]);

  return (
    <div id="eda-module" className="space-y-6">
      
      {/* View Header with Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-sm bg-white border border-clean-line">
        <div>
          <h2 className="text-md font-serif italic text-clean-ink font-semibold">Exploratory Data Analysis</h2>
          <p className="text-xs text-clean-muted mt-0.5">Diagnose seasonality metrics, promo responses, and regional boundaries.</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-[11px] font-semibold text-clean-muted font-mono uppercase tracking-wider">Store Scope: </label>
          <select
            value={selectedStore}
            onChange={(e) => setSelectedStore(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="px-3 py-1.5 text-xs rounded-sm border border-clean-line outline-none focus:border-clean-accent bg-white font-mono text-clean-ink"
          >
            <option value="all">Network Aggregate (All Stores)</option>
            {stores.map(s => (
              <option key={s.Store} value={s.Store}>Store #{s.Store} (Type {s.StoreType.toUpperCase()}, Assortment {s.Assortment.toUpperCase()})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-clean-line pb-3">
        <button
          onClick={() => setActiveTab('trends')}
          className={`px-4 py-2 text-[11px] font-mono font-semibold uppercase tracking-wider rounded-sm flex items-center gap-1.5 transition-colors cursor-pointer border ${activeTab === 'trends' ? 'bg-clean-bg text-clean-ink border-clean-line' : 'bg-transparent text-clean-muted hover:text-clean-ink border-transparent'}`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Seasonality
        </button>
        <button
          onClick={() => setActiveTab('promo')}
          className={`px-4 py-2 text-[11px] font-mono font-semibold uppercase tracking-wider rounded-sm flex items-center gap-1.5 transition-colors cursor-pointer border ${activeTab === 'promo' ? 'bg-clean-bg text-clean-ink border-clean-line' : 'bg-transparent text-clean-muted hover:text-clean-ink border-transparent'}`}
        >
          <Percent className="w-3.5 h-3.5" />
          Promotions
        </button>
        <button
          onClick={() => setActiveTab('holiday')}
          className={`px-4 py-2 text-[11px] font-mono font-semibold uppercase tracking-wider rounded-sm flex items-center gap-1.5 transition-colors cursor-pointer border ${activeTab === 'holiday' ? 'bg-clean-bg text-clean-ink border-clean-line' : 'bg-transparent text-clean-muted hover:text-clean-ink border-transparent'}`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          Holidays
        </button>
        <button
          onClick={() => setActiveTab('competition')}
          className={`px-4 py-2 text-[11px] font-mono font-semibold uppercase tracking-wider rounded-sm flex items-center gap-1.5 transition-colors cursor-pointer border ${activeTab === 'competition' ? 'bg-clean-bg text-clean-ink border-clean-line' : 'bg-transparent text-clean-muted hover:text-clean-ink border-transparent'}`}
        >
          <Navigation2 className="w-3.5 h-3.5" />
          Competition
        </button>
        <button
          onClick={() => setActiveTab('store')}
          className={`px-4 py-2 text-[11px] font-mono font-semibold uppercase tracking-wider rounded-sm flex items-center gap-1.5 transition-colors cursor-pointer border ${activeTab === 'store' ? 'bg-clean-bg text-clean-ink border-clean-line' : 'bg-transparent text-clean-muted hover:text-clean-ink border-transparent'}`}
        >
          <Landmark className="w-3.5 h-3.5" />
          Performance
        </button>
      </div>

      {/* Responsive Content Rendering */}
      <div className="grid grid-cols-1 gap-6">
        {activeTab === 'trends' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
            <div className="p-5 rounded-sm bg-white border border-clean-line space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Monthly Seasonal Footprints</h3>
              <p className="text-xs text-clean-muted">Average daily revenue by month, showing summer valleys and winter expansion spikes.</p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyTrends}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.04)" />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#717171', fontFamily: 'JetBrains Mono' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#717171', fontFamily: 'JetBrains Mono' }} />
                    <Tooltip contentStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono', borderColor: 'rgba(0,0,0,0.08)' }} />
                    <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono' }} />
                    <Line type="monotone" dataKey="Average Sales ($)" stroke="#2A52BE" strokeWidth={2} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-5 rounded-sm bg-white border border-clean-line space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Weekly Distribution (Day of Week)</h3>
              <p className="text-xs text-clean-muted">Operating day index, indicating strong demand peaks toward Friday and Saturday.</p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekdayTrends}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.04)" />
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#717171', fontFamily: 'JetBrains Mono' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#717171', fontFamily: 'JetBrains Mono' }} />
                    <Tooltip contentStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono', borderColor: 'rgba(0,0,0,0.08)' }} />
                    <Bar dataKey="Average Sales ($)" fill="#2A52BE" radius={[1, 1, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'promo' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
            <div className="p-5 rounded-sm bg-white border border-clean-line space-y-4 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Promotion Campaign Lift %</h3>
                <p className="text-xs text-clean-muted">The measured increase in turnover when store-level circulars are actively distributed.</p>
              </div>
              <div className="py-6 space-y-1">
                <span className="text-[10px] text-clean-muted font-mono uppercase tracking-wider">Measured Promotional Boost</span>
                <div className="text-4xl font-extrabold text-clean-accent font-mono">+{promoAnalysis.liftPct}%</div>
                <p className="text-xs text-clean-muted leading-relaxed">
                  Campaign days generate a localized lift of <strong className="font-semibold text-clean-ink">+{promoAnalysis.liftPct}% sales</strong> compared to regular operating days, indicating very elastic purchase cycles.
                </p>
              </div>
              <div className="p-4 bg-clean-bg border border-clean-line rounded-sm text-xs text-clean-muted leading-relaxed font-sans">
                💡 <strong>Replenishment Priority:</strong> Always schedule primary inventory drop-offs 24 hours prior to promo launch to handle the anticipated footfall spikes.
              </div>
            </div>

            <div className="p-5 rounded-sm bg-white border border-clean-line space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Revenues comparison</h3>
              <p className="text-xs text-clean-muted">Comparison of mean open days sales volume with promo status.</p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={promoAnalysis.chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.04)" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#717171', fontFamily: 'JetBrains Mono' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#717171', fontFamily: 'JetBrains Mono' }} />
                    <Tooltip contentStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono', borderColor: 'rgba(0,0,0,0.08)' }} />
                    <Bar dataKey="Average Daily Sales ($)" radius={[1, 1, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'holiday' && (
          <div className="p-5 rounded-sm bg-white border border-clean-line space-y-4 animate-fade-in">
            <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Holiday Footprints & Operational Volume</h3>
            <p className="text-xs text-clean-muted">Turnover rates for open operating days during school breaks vs. days on active state holidays.</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={holidayAnalysis}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.04)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#717171', fontFamily: 'JetBrains Mono' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#717171', fontFamily: 'JetBrains Mono' }} />
                  <Tooltip contentStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono', borderColor: 'rgba(0,0,0,0.08)' }} />
                  <Bar dataKey="Average Sales ($)" fill="#2A52BE" radius={[1, 1, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {activeTab === 'competition' && (
          <div className="p-5 rounded-sm bg-white border border-clean-line space-y-4 animate-fade-in">
            <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Inter-Brand Competitor Limits</h3>
            <p className="text-xs text-clean-muted">Scatter plot correlating competition proximity (meters) with open day averages. Leftward density shows local cluster points.</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                  <CartesianGrid stroke="rgba(0,0,0,0.04)" />
                  <XAxis type="number" dataKey="Competition Distance (m)" name="Distance" unit="m" tick={{ fontSize: 10, fill: '#717171', fontFamily: 'JetBrains Mono' }} />
                  <YAxis type="number" dataKey="Average Daily Sales ($)" name="Sales" unit="$" tick={{ fontSize: 10, fill: '#717171', fontFamily: 'JetBrains Mono' }} />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono', borderColor: 'rgba(0,0,0,0.08)' }} />
                  <Scatter name="Stores" data={competitionScatter} fill="#2A52BE" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {activeTab === 'store' && (
          <div className="p-5 rounded-sm bg-white border border-clean-line space-y-4 animate-fade-in">
            <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold font-semibold">Store Network Performance Comparison</h3>
            <p className="text-xs text-clean-muted">Average sales rankings of physical locations, showing core structural features.</p>
            <div className="overflow-x-auto border border-clean-line rounded-sm">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-clean-bg text-clean-ink font-mono font-semibold uppercase tracking-wider text-[10px] border-b border-clean-line">
                  <tr>
                    <th className="p-3">Rank</th>
                    <th className="p-3">Store ID</th>
                    <th className="p-3">Store Type</th>
                    <th className="p-3">Assortment Class</th>
                    <th className="p-3 text-right">Average Open Daily Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-clean-line text-clean-ink font-sans">
                  {storeRanking.map((row, idx) => (
                    <tr key={row.storeId} className={idx < 3 ? 'bg-clean-bg/40 font-medium' : ''}>
                      <td className="p-3 font-semibold font-mono text-clean-muted">#{idx + 1}</td>
                      <td className="p-3 font-semibold text-clean-ink">Store #{row.storeId}</td>
                      <td className="p-3 font-mono uppercase font-semibold text-clean-accent">{row.type}</td>
                      <td className="p-3 font-mono uppercase text-clean-muted">{row.assortment}</td>
                      <td className="p-3 font-semibold font-mono text-right text-clean-ink">${row['Average Sales ($)'].toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
