import React, { useState, useMemo } from 'react';
import { FeatureRow, MLModelMetrics, ModelTuningParams } from '../types';
import { trainAndCompareAll, TrainedModelsPackage, runHyperparameterGridSearch, GridSearchResult } from '../ml/regression_tree';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Play, ToggleLeft, Award, Sparkles, TrendingUp, Sliders } from 'lucide-react';

interface ModelViewProps {
  trainData: FeatureRow[];
  testData: FeatureRow[];
  onModelTrained: (models: TrainedModelsPackage) => void;
  trainedModels: TrainedModelsPackage | null;
}

export default function ModelView({ trainData, testData, onModelTrained, trainedModels }: ModelViewProps) {
  const [isTraining, setIsTraining] = useState(false);
  const [isTuning, setIsTuning] = useState(false);
  const [tuningResults, setTuningResults] = useState<{ bestParams: ModelTuningParams; list: GridSearchResult[] } | null>(null);
  
  // Local state for active model selection for the chart (XGBoost, Random Forest, etc.)
  const [activeChartModel, setActiveChartModel] = useState<string>('XGBoost (Gradient Boosting)');

  const triggerTraining = () => {
    setIsTraining(true);
    setTimeout(() => {
      try {
        const result = trainAndCompareAll(trainData, testData);
        onModelTrained(result);
      } catch (err) {
        console.error("Training error:", err);
      } finally {
        setIsTraining(false);
      }
    }, 850);
  };

  const triggerTuning = () => {
    setIsTuning(true);
    setTimeout(() => {
      try {
        const resultsObj = runHyperparameterGridSearch(trainData, testData);
        setTuningResults(resultsObj);
      } catch (err) {
        console.error("Tuning error:", err);
      } finally {
        setIsTuning(false);
      }
    }, 1000);
  };

  // Generate actual vs. predicted dataset for chart based on active model selection
  const comparisonChartData = useMemo(() => {
    if (!trainedModels) return [];

    let modelToPredict: any;
    switch (activeChartModel) {
      case 'Linear Regression':
        modelToPredict = trainedModels.linearModel;
        break;
      case 'Polynomial Regression':
        modelToPredict = trainedModels.polyModel;
        break;
      case 'Decision Tree':
        modelToPredict = trainedModels.decisionTree;
        break;
      case 'Random Forest':
        modelToPredict = trainedModels.randomForest;
        break;
      default:
        modelToPredict = trainedModels.gradientBoosting;
    }

    const sampleSize = 40;
    const testSlice = testData.slice(0, sampleSize);
    const X = testSlice.map(r => r as unknown as Record<string, number>);
    const predictions = modelToPredict.predict(X);

    return testSlice.map((row, idx) => ({
      date: row.DateStr.substring(5), // Month-Day
      'Actual Sales ($)': row.Sales,
      'Predicted Sales ($)': Math.round(predictions[idx])
    }));
  }, [trainedModels, testData, activeChartModel]);

  // Generate residuals data (error distribution)
  const residualsChartData = useMemo(() => {
    if (!trainedModels) return [];
    
    let modelToPredict: any;
    switch (activeChartModel) {
      case 'Linear Regression': modelToPredict = trainedModels.linearModel; break;
      case 'Polynomial Regression': modelToPredict = trainedModels.polyModel; break;
      case 'Decision Tree': modelToPredict = trainedModels.decisionTree; break;
      case 'Random Forest': modelToPredict = trainedModels.randomForest; break;
      default: modelToPredict = trainedModels.gradientBoosting;
    }

    const sampleSize = 100;
    const testSlice = testData.slice(0, sampleSize);
    const X = testSlice.map(r => r as unknown as Record<string, number>);
    const predictions = modelToPredict.predict(X);

    const bins: Record<string, number> = {
      '<-2000': 0,
      '-2000 to -1200': 0,
      '-1200 to -400': 0,
      '-400 to 400': 0,
      '400 to 1200': 0,
      '1200 to 2000': 0,
      '>2000': 0
    };

    for (let i = 0; i < testSlice.length; i++) {
      if (testSlice[i].Open === 0) continue; // Skip closed
      const diff = Math.round(predictions[i] - testSlice[i].Sales);
      if (diff < -2000) bins['<-2000']++;
      else if (diff >= -2000 && diff < -1200) bins['-2000 to -1200']++;
      else if (diff >= -1200 && diff < -400) bins['-1200 to -400']++;
      else if (diff >= -400 && diff <= 400) bins['-400 to 400']++;
      else if (diff > 400 && diff <= 1200) bins['400 to 1200']++;
      else if (diff > 1200 && diff <= 2000) bins['1200 to 2000']++;
      else bins['>2000']++;
    }

    return Object.entries(bins).map(([binName, count]) => ({
      'Error Class ($)': binName,
      'Frequency Count': count
    }));
  }, [trainedModels, testData, activeChartModel]);

  return (
    <div id="ml-pipeline" className="space-y-6">
      
      {/* Launch Engine Banner */}
      <div className="p-6 rounded-sm bg-white border border-clean-line flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-md font-serif italic text-clean-ink font-semibold">Machine Learning Model Lab</h2>
          <p className="text-xs text-clean-muted mt-0.5">Train, optimize, and rank 5 distinct algorithms on Rossmann temporal splits.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={triggerTraining}
            disabled={isTraining}
            className={`px-5 py-2 text-xs font-mono font-semibold uppercase tracking-wider rounded-sm flex items-center gap-2 cursor-pointer transition-all border ${
              isTraining ? 'bg-clean-bg text-clean-muted border-clean-line cursor-not-allowed' : 'bg-clean-ink text-white hover:bg-clean-accent border-clean-ink'
            }`}
          >
            <Play className={`w-3.5 h-3.5 ${isTraining ? 'animate-pulse text-clean-muted' : 'text-white'}`} />
            {isTraining ? 'TRAINING SUITE...' : 'START PIPELINE'}
          </button>
          
          {trainedModels && (
            <button
              onClick={triggerTuning}
              disabled={isTuning || isTraining}
              className={`px-5 py-2 text-xs font-mono font-semibold uppercase tracking-wider rounded-sm border flex items-center gap-2 cursor-pointer transition-all ${
                isTuning ? 'bg-clean-bg text-clean-ink border-clean-line cursor-not-allowed' : 'bg-white border-clean-line text-clean-ink hover:bg-clean-bg'
              }`}
            >
              <Sliders className={`w-3.5 h-3.5 ${isTuning ? 'animate-spin' : ''}`} />
              {isTuning ? 'TUNING SPACE...' : 'RUN GRIDSEARCH'}
            </button>
          )}
        </div>
      </div>

      {isTraining && (
        <div className="p-12 text-center rounded-sm bg-white border border-clean-line space-y-4">
          <div className="w-10 h-10 border-2 border-clean-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
          <div className="space-y-1">
            <h4 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Fitting Regression Splines & Trees...</h4>
            <p className="text-xs text-clean-muted leading-none">Computing information-gain thresholds across sparse decision layers.</p>
          </div>
        </div>
      )}

      {/* Model Benchmark Table and Metrics */}
      {!isTraining && trainedModels && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          
          {/* Metrics List Table */}
          <div className="lg:col-span-2 p-5 rounded-sm bg-white border border-clean-line space-y-4">
            <div className="flex items-center gap-2 justify-between">
              <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold font-semibold">Model Performance Rankings</h3>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-xs text-[10px] font-semibold bg-clean-bg text-clean-ink font-mono border border-clean-line">
                <Award className="w-3.5 h-3.5 text-clean-accent" /> Optimal Regressor: {trainedModels.bestModelName}
              </span>
            </div>
            
            <div className="overflow-x-auto border border-clean-line rounded-sm">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-clean-bg text-clean-ink font-mono font-semibold uppercase tracking-wider text-[10px] border-b border-clean-line">
                  <tr>
                    <th className="p-3">Model Regressor</th>
                    <th className="p-3 font-mono">Test MAE</th>
                    <th className="p-3 font-mono">Test RMSE</th>
                    <th className="p-3 font-mono">Test RMSPE</th>
                    <th className="p-3 font-mono">Test R²</th>
                    <th className="p-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-clean-line text-clean-ink font-sans">
                  {trainedModels.comparisonTable.map((row) => (
                    <tr 
                      key={row.modelName} 
                      className={`cursor-pointer transition-colors hover:bg-clean-bg/40 ${row.modelName === activeChartModel ? 'bg-clean-bg font-medium' : ''}`}
                      onClick={() => setActiveChartModel(row.modelName)}
                    >
                      <td className="p-3 font-semibold text-clean-ink flex items-center gap-2">
                        <input
                          type="radio"
                          name="active-chart-row-btn"
                          checked={row.modelName === activeChartModel}
                          onChange={() => setActiveChartModel(row.modelName)}
                          className="text-clean-accent pointer-events-none"
                        />
                        {row.modelName}
                      </td>
                      <td className="p-3 font-mono font-semibold text-clean-ink">${row.mae.toLocaleString()}</td>
                      <td className="p-3 font-mono text-clean-muted">${row.rmse.toLocaleString()}</td>
                      <td className="p-3 font-mono text-clean-ink">{row.rmspe}%</td>
                      <td className={`p-3 font-mono font-bold ${row.r2 > 0.85 ? 'text-emerald-700' : 'text-clean-muted'}`}>{row.r2}</td>
                      <td className="p-3 text-right">
                        {row.modelName === trainedModels.bestModelName ? (
                          <span className="inline-flex px-1.5 py-0.5 rounded-xs bg-clean-bg text-[9px] font-bold text-clean-ink font-mono uppercase border border-clean-line">Best</span>
                        ) : (
                          <span className="inline-flex px-1.5 py-0.5 rounded-xs bg-white text-[9px] font-mono text-clean-muted border border-clean-line/50">Benchmark</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Hyperparameter Tuning results card */}
          <div className="p-5 rounded-sm bg-white border border-clean-line flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-clean-accent" />
                <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">GridSearchCV Tuning Panel</h3>
              </div>
              <p className="text-xs text-clean-muted leading-relaxed">
                Tune split sizes (<code className="bg-clean-bg px-1 py-0.5 rounded-sm font-mono text-[10px]">nEstimators</code>, <code className="bg-clean-bg px-1 py-0.5 rounded-sm font-mono text-[10px]">maxDepth</code>) in real-time.
              </p>

              {tuningResults ? (
                <div className="space-y-3">
                  <div className="p-3.5 bg-clean-bg rounded-sm border border-clean-line space-y-1">
                    <span className="text-[9px] uppercase font-bold text-clean-ink font-mono block tracking-wider">Peak Config Found:</span>
                    <div className="text-xs font-mono text-clean-ink font-semibold">
                      nEstimators: <strong className="text-clean-accent">{tuningResults.bestParams.nEstimators}</strong>, maxDepth: <strong className="text-clean-accent">{tuningResults.bestParams.maxDepth}</strong>, learningRate: <strong className="text-clean-accent">{tuningResults.bestParams.learningRate}</strong>
                    </div>
                  </div>
                  
                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {tuningResults.list.map((r, idx) => (
                      <div key={idx} className="flex justify-between items-center text-[10px] p-2 bg-clean-bg/40 border border-clean-line/40 rounded-sm">
                        <span className="font-mono text-clean-muted">Trees: {r.params.nEstimators} | Depth: {r.params.maxDepth}</span>
                        <span className="font-mono font-bold text-clean-ink">R²: {r.r2}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-8 border border-dashed border-clean-line rounded-sm text-center text-xs text-clean-muted">
                  {isTuning ? (
                    <div className="space-y-2">
                      <div className="w-5 h-5 border-2 border-clean-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
                      <span className="block font-mono text-[10px] uppercase">Optimizing forest sizes...</span>
                    </div>
                  ) : (
                    'Click "Run GridSearchCV" to discover custom hyperparameters.'
                  )}
                </div>
              )}
            </div>

            <div className="pt-3 text-[9px] text-clean-muted border-t border-clean-line font-mono uppercase tracking-tight mt-4">
              *Tuning stores sequential variance reducers.
            </div>
          </div>
        </div>
      )}

      {/* Actual vs Predictions and Error plots */}
      {!isTraining && trainedModels && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in animate-delay-200">
          
          {/* Actual vs predicted line graph */}
          <div className="p-5 rounded-sm bg-white border border-clean-line space-y-4">
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Model Comparison Tracker</h3>
              <p className="text-xs text-clean-muted mt-1">40 evaluation intervals computed via <strong className="font-mono text-clean-accent">{activeChartModel}</strong>.</p>
            </div>
            
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={comparisonChartData}>
                  <defs>
                    <linearGradient id="actualSalesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#717171" stopOpacity={0.05}/>
                      <stop offset="95%" stopColor="#717171" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="predSalesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2A52BE" stopOpacity={0.06}/>
                      <stop offset="95%" stopColor="#2A52BE" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.04)" />
                  <XAxis dataKey="date" tick={{ fontSize: 9, fontFamily: 'JetBrains Mono', fill: '#717171' }} />
                  <YAxis tick={{ fontSize: 9, fontFamily: 'JetBrains Mono', fill: '#717171' }} />
                  <Tooltip contentStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono', borderColor: 'rgba(0,0,0,0.08)' }} />
                  <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono' }} />
                  <Area type="monotone" name="Actual Sales ($)" dataKey="Actual Sales ($)" stroke="#717171" fillOpacity={1} fill="url(#actualSalesGrad)" strokeWidth={1.5} />
                  <Area type="monotone" name="Predicted Sales ($)" dataKey="Predicted Sales ($)" stroke="#2A52BE" fillOpacity={1} fill="url(#predSalesGrad)" strokeWidth={2} strokeDasharray="4 4" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Residual Distribution hist graph */}
          <div className="p-5 rounded-sm bg-white border border-clean-line space-y-4">
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Residual Error Spread Histogram</h3>
              <p className="text-xs text-clean-muted mt-1">Histogram distribution of predictions offset value: <code className="bg-clean-bg p-0.5 rounded-sm font-mono text-[10px]">Predicted - Actual</code>.</p>
            </div>
            
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={residualsChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.04)" />
                  <XAxis dataKey="Error Class ($)" tick={{ fontSize: 9, fontFamily: 'JetBrains Mono', fill: '#717171' }} />
                  <YAxis tick={{ fontSize: 9, fontFamily: 'JetBrains Mono', fill: '#717171' }} />
                  <Tooltip contentStyle={{ fontSize: 11, fontFamily: 'JetBrains Mono', borderColor: 'rgba(0,0,0,0.08)' }} />
                  <Bar dataKey="Frequency Count" fill="#2A52BE" radius={[1, 1, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          
        </div>
      )}

      {/* Not Trained Fallback */}
      {!trainedModels && !isTraining && (
        <div className="p-16 text-center bg-white border border-clean-line rounded-sm space-y-4">
          <div className="p-3 bg-clean-bg text-clean-accent border border-clean-line rounded-sm w-fit mx-auto">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-md font-serif italic text-clean-ink font-semibold">Execute Machine Learning Regressors</h3>
            <p className="text-xs text-clean-muted leading-relaxed">
              Compile and fit the regression matrix. Once initialized, full explainability dashboards, Shapley features, and forecasting tools become accessible.
            </p>
          </div>
          <button
            onClick={triggerTraining}
            className="px-6 py-2.5 text-xs font-mono font-semibold uppercase tracking-wider rounded-sm bg-clean-ink text-white hover:bg-clean-accent transition-all cursor-pointer border border-clean-ink"
          >
            LAUNCH ML PIPELINE
          </button>
        </div>
      )}
    </div>
  );
}
