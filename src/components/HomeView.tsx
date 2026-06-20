import React from 'react';
import { BarChart3, ShieldCheck, Database, BrainCircuit, Landmark, HelpCircle } from 'lucide-react';

interface HomeProps {
  onStartPipeline: () => void;
  isTrained: boolean;
  storeCount: number;
  recordCount: number;
}

export default function HomeView({ onStartPipeline, isTrained, storeCount, recordCount }: HomeProps) {
  return (
    <div id="home-view" className="space-y-8 animate-fade-in">
      {/* Hero Banner Section */}
      <div id="hero-banner" className="relative p-8 md:p-12 overflow-hidden rounded-sm bg-white border border-clean-line">
        <div className="absolute top-4 right-4 text-clean-line font-mono text-[10px] select-none pointer-events-none uppercase tracking-widest hidden md:block">
          CAPSTONE ARCHITECTURE
        </div>
        <div className="relative max-w-4xl space-y-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 text-[10px] font-mono leading-none rounded-sm bg-clean-bg text-clean-ink border border-clean-line">
            <span className="w-1.5 h-1.5 rounded-full bg-clean-accent" />
            FINAL YEAR RESEARCH INVENT
          </div>
          <h1 className="text-3.5xl md:text-5xl font-serif italic text-clean-ink tracking-tight font-semibold leading-tight">
            Explainable Retail Sales Forecasting & Analytics System
          </h1>
          <p className="text-clean-muted text-sm md:text-base leading-relaxed max-w-3xl">
            An enterprise sales intelligence framework based on the Rossmann Retail Network Dataset. 
            By merging sequential gradient boosting (XGBoost) with Shapley Additive exPlanations (SHAP), 
            the system delivers state-of-the-art predictive accuracy alongside transparent, feature-level business decisions.
          </p>
          <div className="pt-2 flex flex-wrap gap-4">
            <button
              onClick={onStartPipeline}
              className="px-6 py-2.5 text-xs font-semibold font-mono tracking-wider rounded-sm bg-clean-ink text-white hover:bg-clean-accent transition-all cursor-pointer border border-clean-ink"
            >
              {isTrained ? 'EXPLORE FORECASTS' : 'LAUNCH PIPELINE'}
            </button>
            <a
              href="#dataset-schema"
              className="px-6 py-2.5 text-xs font-semibold font-mono tracking-wider rounded-sm bg-white hover:bg-clean-bg transition-colors border border-clean-line text-clean-ink text-center flex items-center justify-center"
            >
              SCHEMA DICTIONARY
            </a>
          </div>
        </div>
      </div>

      {/* Primary KPIs Deck */}
      <div id="dashboard-statistics" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-sm bg-white border border-clean-line flex items-center gap-4">
          <div className="p-3.5 rounded-sm bg-clean-bg text-clean-accent border border-clean-line">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] text-clean-muted font-mono uppercase tracking-wider">Historical Log Volume</div>
            <div className="text-xl font-bold text-clean-ink mt-0.5">{recordCount.toLocaleString()} Open Days</div>
            <div className="text-[10px] text-clean-muted font-mono block mt-0.5">Jan 2024 – Oct 2025</div>
          </div>
        </div>
        <div className="p-6 rounded-sm bg-white border border-clean-line flex items-center gap-4">
          <div className="p-3.5 rounded-sm bg-clean-bg text-clean-accent border border-clean-line">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] text-clean-muted font-mono uppercase tracking-wider">Store Dimensions</div>
            <div className="text-xl font-bold text-clean-ink mt-0.5">{storeCount} Target Branches</div>
            <div className="text-[10px] text-clean-muted font-mono block mt-0.5">Models: A, B, C, D</div>
          </div>
        </div>
        <div className="p-6 rounded-sm bg-white border border-clean-line flex items-center gap-4">
          <div className="p-3.5 rounded-sm bg-clean-bg text-clean-accent border border-clean-line">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] text-clean-muted font-mono uppercase tracking-wider">Predictive ML Suite</div>
            <div className="text-xl font-bold text-clean-ink mt-0.5">5 Models Trained</div>
            <div className="text-[10px] text-clean-muted font-mono block mt-0.5">LR, Poly, CART, RF, GBDT</div>
          </div>
        </div>
      </div>

      {/* Core Project Objectives Grid */}
      <div id="project-objectives" className="space-y-4">
        <h2 className="text-lg font-serif italic text-clean-ink font-semibold tracking-tight border-b border-clean-line pb-2">
          System Core Modules
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-6 rounded-sm bg-white border border-clean-line space-y-3">
            <div className="w-8 h-8 rounded-sm bg-clean-bg border border-clean-line text-clean-ink flex items-center justify-center font-mono font-bold text-xs">
              01
            </div>
            <h3 className="text-sm font-bold text-clean-ink tracking-tight">Interactive Trend EDA</h3>
            <p className="text-xs text-clean-muted leading-relaxed">
              Examine seasonal timelines, promotion response curves, holiday sales disruptions, and competitor distances in responsive real-time layout graphs.
            </p>
          </div>
          <div className="p-6 rounded-sm bg-white border border-clean-line space-y-3">
            <div className="w-8 h-8 rounded-sm bg-clean-bg border border-clean-line text-clean-ink flex items-center justify-center font-mono font-bold text-xs">
              02
            </div>
            <h3 className="text-sm font-bold text-clean-ink tracking-tight">Regression Benchmarking</h3>
            <p className="text-xs text-clean-muted leading-relaxed">
              Compare base statistical algorithms, decision trees, random forests, and gradient boosters side by side on live metrics (MAE, RMSE, and R²).
            </p>
          </div>
          <div className="p-6 rounded-sm bg-white border border-clean-line space-y-3">
            <div className="w-8 h-8 rounded-sm bg-clean-bg border border-clean-line text-clean-ink flex items-center justify-center font-mono font-bold text-xs">
              03
            </div>
            <h3 className="text-sm font-bold text-clean-ink tracking-tight">SHAP Explainability (XAI)</h3>
            <p className="text-xs text-clean-muted leading-relaxed">
              Deconstruct complex black-box predictors. Audit additive local factors to see exactly how individual promotions, weekdays, and holiday flags drive demand.
            </p>
          </div>
        </div>
      </div>

      {/* Dataset Schema Information */}
      <div id="dataset-schema" className="p-6 rounded-sm bg-white border border-clean-line space-y-4">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-clean-accent" />
          <h2 className="text-md font-serif italic text-clean-ink font-semibold">Store Database Schema Map</h2>
        </div>
        <p className="text-xs text-clean-muted leading-relaxed">
          The Rossmann Retail database contains historical sales data for actual retail stores. Extensive feature engineering yields highly localized target features.
        </p>
        
        <div className="overflow-x-auto border border-clean-line rounded-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-clean-bg text-clean-ink uppercase font-mono font-semibold tracking-wider border-b border-clean-line text-[10px]">
              <tr>
                <th className="p-3">Column Key</th>
                <th className="p-3">Type</th>
                <th className="p-3">Description</th>
                <th className="p-3">Model Training Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-clean-line text-clean-ink font-sans">
              <tr>
                <td className="p-3 font-mono font-semibold text-clean-accent">Store</td>
                <td className="p-3 font-mono text-[11px] text-clean-muted">Numeric</td>
                <td className="p-3 text-clean-muted">Unique Store identifying integer</td>
                <td className="p-3 text-clean-muted font-mono text-[10px] uppercase">Categorical Group Key</td>
              </tr>
              <tr>
                <td className="p-3 font-mono font-semibold text-clean-accent">DayOfWeek</td>
                <td className="p-3 font-mono text-[11px] text-clean-muted">Category</td>
                <td className="p-3 text-clean-muted">1 = Monday, 2 = Tuesday, ... 7 = Sunday</td>
                <td className="p-3 text-clean-muted font-mono text-[10px] uppercase">Cyclical Seasonality Feature</td>
              </tr>
              <tr>
                <td className="p-3 font-mono font-semibold text-clean-accent">Sales</td>
                <td className="p-3 font-mono text-[11px] text-clean-muted">Numeric</td>
                <td className="p-3 text-clean-muted">Total daily turnover (Target vector)</td>
                <td className="p-3 text-emerald-700 font-semibold font-mono text-[10px] uppercase">Dependent target Variable (Y)</td>
              </tr>
              <tr>
                <td className="p-3 font-mono font-semibold text-clean-accent">Promo</td>
                <td className="p-3 font-mono text-[11px] text-clean-muted">Binary (0/1)</td>
                <td className="p-3 text-clean-muted">Indicates active localized promotion campaign</td>
                <td className="p-3 text-clean-accent font-semibold font-mono text-[10px] uppercase">Primary volume driver</td>
              </tr>
              <tr>
                <td className="p-3 font-mono font-semibold text-clean-accent">SchoolHoliday</td>
                <td className="p-3 font-mono text-[11px] text-clean-muted">Binary (0/1)</td>
                <td className="p-3 text-clean-muted">Indicates regional school breaks</td>
                <td className="p-3 text-clean-muted font-mono text-[10px] uppercase">Behavioral parameter</td>
              </tr>
              <tr>
                <td className="p-3 font-mono font-semibold text-clean-accent">CompetitionDistance</td>
                <td className="p-3 font-mono text-[11px] text-clean-muted">Numeric</td>
                <td className="p-3 text-clean-muted">Distance in meters to closest competitor pharmacy</td>
                <td className="p-3 text-clean-muted font-mono text-[10px] uppercase">Market competitiveness radius</td>
              </tr>
              <tr>
                <td className="p-3 font-mono font-semibold text-clean-accent">StoreType</td>
                <td className="p-3 font-mono text-[11px] text-clean-muted">Category</td>
                <td className="p-3 text-clean-muted">Differentiator classes: a, b, c, d</td>
                <td className="p-3 text-clean-muted font-mono text-[10px] uppercase">Sparse one-hot input feature</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
