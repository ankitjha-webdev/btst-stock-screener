import { BTSTSignal } from '../types/signal.types';
import { StockData } from '../types/stock.types';
import { FilterResult } from '../filters/base.filter';
import { ScreenerConfig } from '../config/screener.config';

/**
 * Generates BTST trading signals from stock data and filter results
 */
export class SignalGenerator {
  constructor(private config: ScreenerConfig) {}

  /**
   * Generate a BTST signal from stock data and filter results
   * @param stock - Stock data containing current price and delivery percentage
   * @param filterResults - Array of filter results containing reasons
   * @returns BTSTSignal with entry, stop loss, target, and aggregated reasons
   */
  generate(stock: StockData, filterResults: FilterResult[]): BTSTSignal {
    // Aggregate all reasons from filter results
    const reasons = filterResults.flatMap(result => result.reasons);
    
    // Calculate entry price (current market price)
    const entryPrice = stock.currentPrice;
    
    // Calculate stop loss using configured percentage
    const stopLossPercent = this.config.risk.stopLossPercent / 100;
    const stopLoss = entryPrice * (1 - stopLossPercent);
    
    // Calculate target price using configured percentage
    const targetPercent = this.config.risk.targetPercent / 100;
    const targetPrice = entryPrice * (1 + targetPercent);
    
    // Count criteria met for ranking
    const criteriaCount = reasons.length;
    
    return {
      symbol: stock.symbol,
      entryPrice,
      stopLoss,
      targetPrice,
      deliveryPercentage: stock.deliveryPercentage,
      reasons,
      criteriaCount,
      timestamp: new Date()
    };
  }
  
  /**
   * Sort signals by criteria count in descending order
   * Stocks meeting more criteria appear first
   * @param signals - Array of BTST signals to sort
   * @returns Sorted array with highest criteria count first
   */
  sortSignals(signals: BTSTSignal[]): BTSTSignal[] {
    return signals.sort((a, b) => b.criteriaCount - a.criteriaCount);
  }
}
