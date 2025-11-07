import { StockData } from '../types/stock.types';
import { StockFilter, FilterResult } from './base.filter';
import { ScreenerConfig } from '../config/screener.config';

/**
 * Filter that checks stock liquidity based on volume and market listing
 * Requirements: 2.1, 2.2
 */
export class LiquidityFilter extends StockFilter {
  name = 'Liquidity';

  constructor(
    private config: ScreenerConfig,
    private nifty50Symbols: string[] = [],
    private foSymbols: string[] = []
  ) {
    super();
  }

  /**
   * Update the list of Nifty 50 symbols
   */
  setNifty50Symbols(symbols: string[]): void {
    this.nifty50Symbols = symbols.map(s => s.toUpperCase());
  }

  /**
   * Update the list of F&O symbols
   */
  setFOSymbols(symbols: string[]): void {
    this.foSymbols = symbols.map(s => s.toUpperCase());
  }

  /**
   * Analyze stock liquidity
   * Checks if stock is in Nifty 50 or F&O list and has sufficient volume
   */
  async analyze(stock: StockData): Promise<FilterResult> {
    const result: FilterResult = {
      passed: false,
      reasons: [],
      metadata: {}
    };

    const symbol = stock.symbol.toUpperCase();
    const { minVolume } = this.config.liquidity;

    // Check if stock is in allowed lists
    const isInNifty50 = this.nifty50Symbols.includes(symbol);
    const isInFO = this.foSymbols.includes(symbol);
    const isInAllowedList = isInNifty50 || isInFO;

    // Calculate average volume from historical data
    let avgVolume = 0;
    if (stock.historicalPrices.length > 0) {
      const totalVolume = stock.historicalPrices.reduce((sum, bar) => sum + bar.volume, 0);
      avgVolume = totalVolume / stock.historicalPrices.length;
    } else {
      // Fallback to current volume if no historical data
      avgVolume = stock.volume;
    }

    result.metadata = {
      isInNifty50,
      isInFO,
      avgVolume,
      minVolumeRequired: minVolume
    };

    // Check liquidity criteria
    if (!isInAllowedList) {
      result.passed = false;
      result.reasons.push('Stock not in Nifty 50 or F&O list');
      return result;
    }

    if (avgVolume < minVolume) {
      result.passed = false;
      result.reasons.push(`Insufficient volume: ${avgVolume.toFixed(0)} < ${minVolume}`);
      return result;
    }

    // Stock passes liquidity filter
    result.passed = true;
    
    return result;
  }
}
