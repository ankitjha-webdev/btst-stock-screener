import { StockData } from '../types/stock.types';

/**
 * Result of a filter analysis
 */
export interface FilterResult {
  passed: boolean;
  reasons: string[];
  metadata?: Record<string, any>;
}

/**
 * Abstract base class for stock filters
 * Each filter analyzes a stock and returns reasons when criteria are met
 */
export abstract class StockFilter {
  abstract name: string;
  
  /**
   * Analyze a stock and return filter results
   * @param stock - Stock data to analyze
   * @returns FilterResult with pass/fail status and reasons
   */
  abstract analyze(stock: StockData): Promise<FilterResult>;
}
