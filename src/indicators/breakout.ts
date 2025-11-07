import { PriceBar } from '../types/stock.types';

/**
 * Calculate the resistance level as the highest price over a specified period
 * 
 * @param prices - Array of historical price bars (most recent last)
 * @param period - Number of days to look back (default: 20)
 * @returns Resistance level (highest high in the period)
 */
export function calculateResistance(prices: PriceBar[], period: number = 20): number {
  if (prices.length < period) {
    throw new Error(`Insufficient data: need at least ${period} price bars, got ${prices.length}`);
  }

  // Get the last 'period' bars
  const recentBars = prices.slice(-period);

  // Find the highest high
  const resistance = Math.max(...recentBars.map(bar => bar.high));

  return resistance;
}

/**
 * Calculate the average volume over a specified period
 * 
 * @param prices - Array of historical price bars (most recent last)
 * @param period - Number of days to look back (default: 20)
 * @returns Average volume
 */
export function calculateAverageVolume(prices: PriceBar[], period: number = 20): number {
  if (prices.length < period) {
    throw new Error(`Insufficient data: need at least ${period} price bars, got ${prices.length}`);
  }

  // Get the last 'period' bars
  const recentBars = prices.slice(-period);

  // Calculate average volume
  const totalVolume = recentBars.reduce((sum, bar) => sum + bar.volume, 0);
  const avgVolume = totalVolume / period;

  return avgVolume;
}

/**
 * Detect a breakout: price crosses above resistance with volume confirmation
 * 
 * @param current - Current price bar
 * @param resistance - Resistance level to break
 * @param avgVolume - Average volume for comparison
 * @param volumeMultiplier - Required volume multiplier (default: 1.5)
 * @returns true if breakout is detected
 */
export function detectBreakout(
  current: PriceBar,
  resistance: number,
  avgVolume: number,
  volumeMultiplier: number = 1.5
): boolean {
  // Check if price breaks above resistance
  const priceBreakout = current.close > resistance;

  // Check if volume is at least volumeMultiplier times the average
  const volumeConfirmation = current.volume >= (avgVolume * volumeMultiplier);

  return priceBreakout && volumeConfirmation;
}

/**
 * Comprehensive breakout analysis with all calculations
 * 
 * @param prices - Array of historical price bars (most recent last)
 * @param period - Lookback period for resistance and volume (default: 20)
 * @param volumeMultiplier - Required volume multiplier (default: 1.5)
 * @returns Object with breakout analysis results
 */
export function analyzeBreakout(
  prices: PriceBar[],
  period: number = 20,
  volumeMultiplier: number = 1.5
): {
  hasBreakout: boolean;
  resistance: number;
  currentPrice: number;
  avgVolume: number;
  currentVolume: number;
  volumeRatio: number;
} {
  if (prices.length < period + 1) {
    throw new Error(`Insufficient data: need at least ${period + 1} price bars, got ${prices.length}`);
  }

  // Get historical data (excluding current bar for resistance calculation)
  const historicalPrices = prices.slice(0, -1);
  const current = prices[prices.length - 1];

  // Calculate resistance from historical data
  const resistance = calculateResistance(historicalPrices, period);

  // Calculate average volume from historical data
  const avgVolume = calculateAverageVolume(historicalPrices, period);

  // Detect breakout
  const hasBreakout = detectBreakout(current, resistance, avgVolume, volumeMultiplier);

  return {
    hasBreakout,
    resistance,
    currentPrice: current.close,
    avgVolume,
    currentVolume: current.volume,
    volumeRatio: current.volume / avgVolume
  };
}
