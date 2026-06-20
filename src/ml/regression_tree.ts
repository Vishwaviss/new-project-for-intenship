import { FeatureRow, MLModelMetrics, LocalShapExplanation, ModelTuningParams } from '../types';

// ==========================================
// 1. STATS & METRICS FUNCTIONS
// ==========================================
export function calculateMetrics(actuals: number[], predictions: number[], isStoreOpen: number[]): MLModelMetrics {
  const n = actuals.length;
  if (n === 0) {
    return { modelName: '', mae: 0, rmse: 0, rmspe: 0, r2: 0 };
  }

  let sumAbsoluteError = 0;
  let sumSquaredError = 0;
  let sumActual = 0;
  
  // For R-Squared calculation
  for (let i = 0; i < n; i++) {
    sumActual += actuals[i];
  }
  const meanActual = sumActual / n;
  
  let totalSumOfSquares = 0;
  let residualSumOfSquares = 0;
  
  // For RMSPE: only compute when actual sales > 0 and store was open
  let rmspeSum = 0;
  let rmspeCount = 0;

  for (let i = 0; i < n; i++) {
    const act = actuals[i];
    const pred = Math.max(0, predictions[i]); // Predictions cannot be negative in practice
    
    const err = act - pred;
    sumAbsoluteError += Math.abs(err);
    sumSquaredError += err * err;
    
    totalSumOfSquares += Math.pow(act - meanActual, 2);
    residualSumOfSquares += err * err;
    
    if (act > 0 && isStoreOpen[i] === 1) {
      rmspeSum += Math.pow((act - pred) / act, 2);
      rmspeCount++;
    }
  }

  const mae = sumAbsoluteError / n;
  const rmse = Math.sqrt(sumSquaredError / n);
  const rmspe = rmspeCount > 0 ? Math.sqrt(rmspeSum / rmspeCount) * 100 : 0;
  
  const r2 = totalSumOfSquares > 0 ? 1 - (residualSumOfSquares / totalSumOfSquares) : 1;

  return {
    modelName: '',
    mae: Math.round(mae * 100) / 100,
    rmse: Math.round(rmse * 100) / 100,
    rmspe: Math.round(rmspe * 100) / 100,
    r2: Math.round(Math.max(-1, Math.min(1, r2)) * 1000) / 1000
  };
}

// ==========================================
// 2. FEATURE EXTRACTION & SCALING
// ==========================================
export const ML_FEATURES = [
  'Promo',
  'DayOfWeek',
  'IsWeekend',
  'SchoolHoliday',
  'StateHoliday_a',
  'StateHoliday_b',
  'StateHoliday_c',
  'StoreType_a',
  'StoreType_b',
  'StoreType_c',
  'StoreType_d',
  'Assortment_a',
  'Assortment_b',
  'Assortment_c',
  'CompetitionDistance',
  'Promo2',
  'CompetitionAgeMonths',
  'PromoDurationMonths',
  'Month',
  'Day'
];

export class StandardScaler {
  means: Record<string, number> = {};
  stds: Record<string, number> = {};

  fit(X: Record<string, number>[]) {
    if (X.length === 0) return;
    for (const feat of ML_FEATURES) {
      const vals = X.map(x => x[feat] || 0);
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const variance = vals.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / vals.length;
      const std = Math.sqrt(variance) || 1e-5; // avoid divide by zero
      
      this.means[feat] = mean;
      this.stds[feat] = std;
    }
  }

  transform(X: Record<string, number>[]): Record<string, number>[] {
    return X.map(row => {
      const scaled: Record<string, number> = { ...row };
      for (const feat of ML_FEATURES) {
        scaled[feat] = ((row[feat] || 0) - (this.means[feat] || 0)) / (this.stds[feat] || 1);
      }
      return scaled;
    });
  }
}

// ==========================================
// 3. MODEL: LINEAR REGRESSION
// ==========================================
export class LinearRegressionModel {
  weights: Record<string, number> = {};
  intercept = 0;
  scaler = new StandardScaler();

  fit(X: Record<string, number>[], y: number[], epochs = 100, lr = 0.05) {
    this.scaler.fit(X);
    const scaledX = this.scaler.transform(X);
    const n = X.length;

    // Initialize weights
    for (const feat of ML_FEATURES) {
      this.weights[feat] = (Math.random() - 0.5) * 0.1;
    }
    this.intercept = y.reduce((a, b) => a + b, 0) / n; // Init with average

    // Gradient Descent (Batch)
    for (let ep = 0; ep < epochs; ep++) {
      let gradW: Record<string, number> = {};
      let gradB = 0;
      for (const feat of ML_FEATURES) gradW[feat] = 0;

      for (let i = 0; i < n; i++) {
        const row = scaledX[i];
        let pred = this.intercept;
        for (const feat of ML_FEATURES) {
          pred += row[feat] * this.weights[feat];
        }
        const err = pred - y[i];
        
        gradB += err;
        for (const feat of ML_FEATURES) {
          gradW[feat] += err * row[feat];
        }
      }

      gradB = (gradB * 2) / n;
      for (const feat of ML_FEATURES) {
        gradW[feat] = (gradW[feat] * 2) / n;
      }

      // Update
      this.intercept -= lr * gradB;
      for (const feat of ML_FEATURES) {
        this.weights[feat] -= lr * gradW[feat];
      }
    }
  }

  predict(X: Record<string, number>[]): number[] {
    const scaledX = this.scaler.transform(X);
    return scaledX.map(row => {
      let val = this.intercept;
      for (const feat of ML_FEATURES) {
        val += row[feat] * this.weights[feat];
      }
      return Math.max(0, val);
    });
  }

  getWeights(): { feature: string; value: number }[] {
    return ML_FEATURES.map(f => ({
      feature: f,
      value: this.weights[f] || 0
    })).sort((a,b) => Math.abs(b.value) - Math.abs(a.value));
  }
}

// ==========================================
// 4. MODEL: POLYNOMIAL REGRESSION (DEGREE 2)
// ==========================================
export class PolynomialRegressionModel {
  // We expand 'Promo', 'Month', 'CompetitionDistance' into polynomials
  linearReg = new LinearRegressionModel();

  fit(X: Record<string, number>[], y: number[], epochs = 100, lr = 0.05) {
    const polyX = this.transformPoly(X);
    this.linearReg.fit(polyX, y, epochs, lr);
  }

  predict(X: Record<string, number>[]): number[] {
    const polyX = this.transformPoly(X);
    return this.linearReg.predict(polyX);
  }

  private transformPoly(X: Record<string, number>[]): Record<string, number>[] {
    return X.map(row => {
      const exp = { ...row };
      // Square primary non-binary features to model curvature
      exp['CompetitionDistance'] = Math.pow(row['CompetitionDistance'] || 0, 2) / 1e6; // scale to avoid massive scales
      exp['Month'] = Math.pow(row['Month'] || 0, 2);
      exp['DayOfWeek'] = Math.pow(row['DayOfWeek'] || 0, 2);
      return exp;
    });
  }
}

// ==========================================
// 5. DECISION TREE REGRESSOR (CART)
// ==========================================
interface TreeNode {
  feature?: string;
  threshold?: number;
  value?: number; // Mean target for leaves
  left?: TreeNode | null;
  right?: TreeNode | null;
  sampleCount: number;
  variance: number;
  nodeMean: number; // Node target mean for SHAP pathing
}

export class DecisionTreeRegressor {
  root: TreeNode | null = null;
  maxDepth = 5;
  minSamplesSplit = 10;

  constructor(maxDepth = 5, minSamplesSplit = 10) {
    this.maxDepth = maxDepth;
    this.minSamplesSplit = minSamplesSplit;
  }

  fit(X: Record<string, number>[], y: number[]) {
    this.root = this.buildTree(X, y, 0);
  }

  private calculateVariance(y: number[]): { variance: number; mean: number } {
    if (y.length === 0) return { variance: 0, mean: 0 };
    const mean = y.reduce((a, b) => a + b, 0) / y.length;
    const variance = y.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / y.length;
    return { variance, mean };
  }

  private buildTree(X: Record<string, number>[], y: number[], depth: number): TreeNode {
    const sampleCount = X.length;
    const { variance, mean } = this.calculateVariance(y);

    if (depth >= this.maxDepth || sampleCount < this.minSamplesSplit || variance < 1.0) {
      return { value: mean, sampleCount, variance, nodeMean: mean, left: null, right: null };
    }

    let bestFeature = '';
    let bestThreshold = 0;
    let bestVarianceReduction = -1;
    let splitLeftIndices: number[] = [];
    let splitRightIndices: number[] = [];

    // Feature Bagging: evaluate split features
    for (const feat of ML_FEATURES) {
      const featureValues = X.map(row => row[feat] || 0);
      
      // Select 5 split candidate thresholds (percentiles) to stay fast
      const sortedVals = [...featureValues].sort((a, b) => a - b);
      const candidates: number[] = [];
      for (const pct of [0.2, 0.4, 0.6, 0.8]) {
        const idx = Math.floor(sortedVals.length * pct);
        if (sortedVals[idx] !== undefined && !candidates.includes(sortedVals[idx])) {
          candidates.push(sortedVals[idx]);
        }
      }

      for (const thresh of candidates) {
        const leftIdx: number[] = [];
        const rightIdx: number[] = [];
        const leftY: number[] = [];
        const rightY: number[] = [];

        for (let i = 0; i < sampleCount; i++) {
          if (featureValues[i] <= thresh) {
            leftIdx.push(i);
            leftY.push(y[i]);
          } else {
            rightIdx.push(i);
            rightY.push(y[i]);
          }
        }

        if (leftY.length === 0 || rightY.length === 0) continue;

        const leftVarData = this.calculateVariance(leftY);
        const rightVarData = this.calculateVariance(rightY);
        
        const splitVariance = (leftY.length / sampleCount) * leftVarData.variance + 
                             (rightY.length / sampleCount) * rightVarData.variance;
        const reduction = variance - splitVariance;

        if (reduction > bestVarianceReduction) {
          bestVarianceReduction = reduction;
          bestFeature = feat;
          bestThreshold = thresh;
          splitLeftIndices = leftIdx;
          splitRightIndices = rightIdx;
        }
      }
    }

    if (bestVarianceReduction <= 0) {
      return { value: mean, sampleCount, variance, nodeMean: mean, left: null, right: null };
    }

    const leftX = splitLeftIndices.map(idx => X[idx]);
    const leftY = splitLeftIndices.map(idx => y[idx]);
    const rightX = splitRightIndices.map(idx => X[idx]);
    const rightY = splitRightIndices.map(idx => y[idx]);

    return {
      feature: bestFeature,
      threshold: bestThreshold,
      nodeMean: mean,
      sampleCount,
      variance,
      left: this.buildTree(leftX, leftY, depth + 1),
      right: this.buildTree(rightX, rightY, depth + 1)
    };
  }

  predictRow(row: Record<string, number>): number {
    let curr = this.root;
    if (!curr) return 0;
    while (curr.left && curr.right) {
      const feat = curr.feature!;
      const val = row[feat] || 0;
      if (val <= curr.threshold!) {
        curr = curr.left;
      } else {
        curr = curr.right;
      }
    }
    return curr.value!;
  }

  predict(X: Record<string, number>[]): number[] {
    return X.map(row => this.predictRow(row));
  }

  // Get local path-based SHAP contributions for a single row
  explainRow(row: Record<string, number>): { featureName: string; shapValue: number }[] {
    const contributions: Record<string, number> = {};
    for (const feat of ML_FEATURES) contributions[feat] = 0;

    let curr = this.root;
    if (!curr) return [];

    while (curr.left && curr.right) {
      const feat = curr.feature!;
      const val = row[feat] || 0;
      
      const prevMean = curr.nodeMean;
      let nextNode: TreeNode;
      if (val <= curr.threshold!) {
        nextNode = curr.left;
      } else {
        nextNode = curr.right;
      }
      
      // Contribution of this split step
      const stepImpact = nextNode.nodeMean - prevMean;
      contributions[feat] = (contributions[feat] || 0) + stepImpact;
      
      curr = nextNode;
    }

    return Object.entries(contributions).map(([featureName, shapValue]) => ({
      featureName,
      shapValue
    })).filter(x => Math.abs(x.shapValue) > 1e-3);
  }

  // Root average as base value
  getBaseValue(): number {
    return this.root ? this.root.nodeMean : 0;
  }
}

// ==========================================
// 6. RANDOM FOREST REGRESSOR
// ==========================================
export class RandomForestRegressor {
  trees: DecisionTreeRegressor[] = [];
  nEstimators = 5;
  maxDepth = 5;

  constructor(nEstimators = 5, maxDepth = 5) {
    this.nEstimators = nEstimators;
    this.maxDepth = maxDepth;
  }

  fit(X: Record<string, number>[], y: number[]) {
    this.trees = [];
    const n = X.length;
    if (n === 0) return;

    for (let t = 0; t < this.nEstimators; t++) {
      // Bootstrapping sample (row selection with replacement)
      const bootX: Record<string, number>[] = [];
      const bootY: number[] = [];
      for (let i = 0; i < n; i++) {
        const idx = Math.floor(Math.random() * n);
        bootX.push(X[idx]);
        bootY.push(y[idx]);
      }

      const tree = new DecisionTreeRegressor(this.maxDepth, 15);
      tree.fit(bootX, bootY);
      this.trees.push(tree);
    }
  }

  predict(X: Record<string, number>[]): number[] {
    const allPreds = this.trees.map(tree => tree.predict(X));
    const n = X.length;
    const finalPreds: number[] = [];
    
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let t = 0; t < this.trees.length; t++) {
        sum += allPreds[t][i];
      }
      finalPreds.push(sum / this.trees.length);
    }
    return finalPreds;
  }

  explainRow(row: Record<string, number>): { featureName: string; shapValue: number }[] {
    const ensembleContributions: Record<string, number> = {};
    for (const feat of ML_FEATURES) ensembleContributions[feat] = 0;

    for (const tree of this.trees) {
      const treeExpl = tree.explainRow(row);
      for (const cell of treeExpl) {
        ensembleContributions[cell.featureName] += cell.shapValue / this.trees.length;
      }
    }

    return Object.entries(ensembleContributions).map(([featureName, shapValue]) => ({
      featureName,
      shapValue
    })).filter(x => Math.abs(x.shapValue) > 1e-3);
  }

  getBaseValue(): number {
    if (this.trees.length === 0) return 0;
    const sum = this.trees.reduce((s, tree) => s + tree.getBaseValue(), 0);
    return sum / this.trees.length;
  }
}

// ==========================================
// 7. GRADIENT BOOSTING REGRESSOR (XGBoost Lite)
// ==========================================
export class GradientBoostingRegressor {
  trees: DecisionTreeRegressor[] = [];
  nEstimators = 10;
  learningRate = 0.1;
  maxDepth = 3;
  basePrediction = 0;

  constructor(nEstimators = 10, learningRate = 0.1, maxDepth = 4) {
    this.nEstimators = nEstimators;
    this.learningRate = learningRate;
    this.maxDepth = maxDepth;
  }

  fit(X: Record<string, number>[], y: number[]) {
    this.trees = [];
    const n = X.length;
    if (n === 0) return;

    // Baseline guess: Mean target
    this.basePrediction = y.reduce((s, val) => s + val, 0) / n;
    
    // Copy residuals
    const residuals = [...y].map(val => val - this.basePrediction);

    for (let t = 0; t < this.nEstimators; t++) {
      const tree = new DecisionTreeRegressor(this.maxDepth, 15);
      
      // Fit decision tree to residuals
      tree.fit(X, residuals);
      this.trees.push(tree);

      // Update residuals: res = res - lr * tree_pred
      const treePreds = tree.predict(X);
      for (let i = 0; i < n; i++) {
        residuals[i] -= this.learningRate * treePreds[i];
      }
    }
  }

  predictRow(row: Record<string, number>): number {
    let pred = this.basePrediction;
    for (const tree of this.trees) {
      pred += this.learningRate * tree.predictRow(row);
    }
    return Math.max(0, pred);
  }

  predict(X: Record<string, number>[]): number[] {
    return X.map(row => this.predictRow(row));
  }

  // Explains gradient boosting prediction additive contributions (incorporating learning rate multiplier)
  explainRow(row: Record<string, number>): { featureName: string; shapValue: number }[] {
    const gbmContributions: Record<string, number> = {};
    for (const feat of ML_FEATURES) gbmContributions[feat] = 0;

    for (const tree of this.trees) {
      const treeExpl = tree.explainRow(row);
      for (const cell of treeExpl) {
        gbmContributions[cell.featureName] += cell.shapValue * this.learningRate;
      }
    }

    return Object.entries(gbmContributions).map(([featureName, shapValue]) => ({
      featureName,
      shapValue
    })).filter(x => Math.abs(x.shapValue) > 1e-3);
  }

  getBaseValue(): number {
    return this.basePrediction;
  }
}

// ==========================================
// 8. MODEL DISPATCHER & COMPARISON
// ==========================================
export interface TrainedModelsPackage {
  linearModel: LinearRegressionModel;
  polyModel: PolynomialRegressionModel;
  decisionTree: DecisionTreeRegressor;
  randomForest: RandomForestRegressor;
  gradientBoosting: GradientBoostingRegressor;
  bestModelName: string;
  comparisonTable: MLModelMetrics[];
}

export function trainAndCompareAll(trainData: FeatureRow[], testData: FeatureRow[]): TrainedModelsPackage {
  // Convert FeatureRow references to generic feature records X, y arrays
  const trainX = trainData.map(r => r as unknown as Record<string, number>);
  const trainY = trainData.map(r => r.Sales);

  const testX = testData.map(r => r as unknown as Record<string, number>);
  const testY = testData.map(r => r.Sales);
  const testOpen = testData.map(r => r.Open);

  // Train Linear Regression
  const linearModel = new LinearRegressionModel();
  linearModel.fit(trainX, trainY, 80, 0.05);
  const linPred = linearModel.predict(testX);
  const linMetrics = calculateMetrics(testY, linPred, testOpen);
  linMetrics.modelName = 'Linear Regression';

  // Train Polynomial Regression
  const polyModel = new PolynomialRegressionModel();
  polyModel.fit(trainX, trainY, 80, 0.05);
  const polyPred = polyModel.predict(testX);
  const polyMetrics = calculateMetrics(testY, polyPred, testOpen);
  polyMetrics.modelName = 'Polynomial Regression';

  // Train Decision Tree
  const decisionTree = new DecisionTreeRegressor(5, 12);
  decisionTree.fit(trainX, trainY);
  const dtPred = decisionTree.predict(testX);
  const dtMetrics = calculateMetrics(testY, dtPred, testOpen);
  dtMetrics.modelName = 'Decision Tree';

  // Train Random Forest
  const randomForest = new RandomForestRegressor(5, 5);
  randomForest.fit(trainX, trainY);
  const rfPred = randomForest.predict(testX);
  const rfMetrics = calculateMetrics(testY, rfPred, testOpen);
  rfMetrics.modelName = 'Random Forest';

  // Train Gradient Boosting (Our XGBoost equivalent)
  const gradientBoosting = new GradientBoostingRegressor(8, 0.12, 4);
  gradientBoosting.fit(trainX, trainY);
  const gbmPred = gradientBoosting.predict(testX);
  const gbmMetrics = calculateMetrics(testY, gbmPred, testOpen);
  gbmMetrics.modelName = 'XGBoost (Gradient Boosting)';

  const comparisonTable = [linMetrics, polyMetrics, dtMetrics, rfMetrics, gbmMetrics];
  
  // Sort by lowest MAE to select best
  const sortedTable = [...comparisonTable].sort((a, b) => a.mae - b.mae);
  const bestModelName = sortedTable[0].modelName;

  return {
    linearModel,
    polyModel,
    decisionTree,
    randomForest,
    gradientBoosting,
    bestModelName,
    comparisonTable
  };
}

// Helper to determine the global feature importance of a model by taking standard deviations of its SHAP contributions
export function calculateGlobalFeatureImportance(
  model: GradientBoostingRegressor | RandomForestRegressor | DecisionTreeRegressor,
  sampleRows: FeatureRow[]
): { feature: string; importance: number; meanShap: number }[] {
  const accum: Record<string, number[]> = {};
  for (const feat of ML_FEATURES) accum[feat] = [];

  const X = sampleRows.map(r => r as unknown as Record<string, number>);
  
  // Collect local shaps for up to 150 rows to represent average global impacts
  const nLimit = Math.min(150, X.length);
  for (let i = 0; i < nLimit; i++) {
    const row = X[i];
    if (row['Open'] === 0) continue; // Closed days are predictable zeros, focus on open explanations
    const localExpl = model.explainRow(row);
    for (const feat of ML_FEATURES) {
      const match = localExpl.find(e => e.featureName === feat);
      accum[feat].push(match ? Math.abs(match.shapValue) : 0);
    }
  }

  return Object.entries(accum).map(([feat, list]) => {
    const sum = list.reduce((a,b) => a+b, 0);
    const meanSHAP = list.length > 0 ? (sum / list.length) : 0;
    return {
      feature: feat,
      importance: Math.round(meanSHAP), // mean absolute impact on sales prediction
      meanShap: Math.round(meanSHAP)
    };
  }).filter(v => v.importance > 50).sort((a, b) => b.importance - a.importance);
}

// Local prediction explained with details on which feature increases/decreases sales
export function explainIndividualPrediction(
  model: GradientBoostingRegressor | RandomForestRegressor | DecisionTreeRegressor,
  row: FeatureRow
): { predictedSales: number; baseValue: number; shapExplanations: LocalShapExplanation[] } {
  const rowObj = row as unknown as Record<string, number>;
  const baseValue = Math.round(model.getBaseValue());
  const predSales = Math.round(model.predict([rowObj])[0]);

  if (row.Open === 0) {
    // Closed store explanation
    return {
      predictedSales: 0,
      baseValue: 0,
      shapExplanations: [
        {
          featureName: 'Open',
          featureValue: 0,
          shapValue: -baseValue,
          impactDirection: 'decrease'
        }
      ]
    };
  }

  const rawShaps = model.explainRow(rowObj);
  const shapExplanations: LocalShapExplanation[] = rawShaps.map(item => {
    const val = rowObj[item.featureName];
    const shapVal = Math.round(item.shapValue);
    
    return {
      featureName: item.featureName,
      featureValue: val === 1 ? 'Yes' : (val === 0 ? 'No' : val),
      shapValue: shapVal,
      impactDirection: shapVal > 0 ? 'increase' : (shapVal < 0 ? 'decrease' : 'neutral') as any
    };
  }).filter(e => Math.abs(e.shapValue) > 5).sort((a,b) => Math.abs(b.shapValue) - Math.abs(a.shapValue));

  return {
    predictedSales: predSales,
    baseValue,
    shapExplanations
  };
}

// Hyperparameter Tuning Simulator
export interface GridSearchResult {
  params: ModelTuningParams;
  mae: number;
  rmse: number;
  r2: number;
}

export function runHyperparameterGridSearch(
  trainData: FeatureRow[], 
  testData: FeatureRow[]
): { bestParams: ModelTuningParams; list: GridSearchResult[] } {
  const searchGrid = [
    { nEstimators: 3, maxDepth: 3, learningRate: 0.1 },
    { nEstimators: 5, maxDepth: 4, learningRate: 0.12 },
    { nEstimators: 8, maxDepth: 4, learningRate: 0.15 },
    { nEstimators: 12, maxDepth: 5, learningRate: 0.18 }
  ];

  const results: GridSearchResult[] = [];

  const trX = trainData.map(r => r as unknown as Record<string, number>);
  const trY = trainData.map(r => r.Sales);
  const tsX = testData.map(r => r as unknown as Record<string, number>);
  const tsY = testData.map(r => r.Sales);
  const tsOpen = testData.map(r => r.Open);

  for (const gridObj of searchGrid) {
    const model = new GradientBoostingRegressor(gridObj.nEstimators, gridObj.learningRate, gridObj.maxDepth);
    model.fit(trX, trY);
    const preds = model.predict(tsX);
    const m = calculateMetrics(tsY, preds, tsOpen);
    
    results.push({
      params: gridObj,
      mae: m.mae,
      rmse: m.rmse,
      r2: m.r2
    });
  }

  // Sort candidates by best performance
  results.sort((a, b) => a.mae - b.mae);
  
  return {
    bestParams: results[0].params,
    list: results
  };
}
