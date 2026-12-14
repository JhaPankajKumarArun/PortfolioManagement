import {calculatePortfolio} from '../engines/portfolio.mjs';
import {calculateRiskSeries,calculateRiskStats,riskHistPrice,stressExposure} from '../engines/risk.mjs';
import {calculateAttribution} from '../engines/attribution.mjs';
import {calculateBenchmark} from '../engines/benchmark.mjs';
import {projectPortfolio} from '../engines/planning.mjs';
import {calculateSips} from '../engines/sip.mjs';
import {taxClass,calculateRealized,calculateTaxFY,calculateRemainingLots} from '../engines/tax.mjs';
import {calculatePerformance} from '../engines/performance.mjs';
export const portfolio=(state,asOf)=>calculatePortfolio(state,asOf);
export const riskSeries=(state,end,dnum,stocks,nav,asOf,bases)=>calculateRiskSeries(state,end,dnum,(n,t,d)=>riskHistPrice(state,stocks,nav,asOf,dnum,n,t,d,bases));
export const riskStats=calculateRiskStats;
export const attribution=calculateAttribution;
export const benchmark=calculateBenchmark;
export const projection=projectPortfolio;
export const sips=calculateSips;
export const classification=taxClass;
export const realized=calculateRealized;
export const tax=calculateTaxFY;
export const remainingLots=calculateRemainingLots;
export const performance=calculatePerformance;

export const stressRisk=stressExposure;
export {wealthSummary} from '../engines/wealth.mjs';
export {goalOutlook} from '../engines/goals.mjs';
export {redemptionEstimate,classifySale} from '../engines/tax.mjs';

export {summarizePeriodFlows} from '../engines/performance.mjs';
