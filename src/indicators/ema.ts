/**
 * Calculate the Exponential Moving Average (EMA) for a given price series
 * EMA = Price(t) * k + EMA(y) * (1 - k)
 * where k = 2 / (period + 1)
 * 
 * @param prices - Array of closing prices (most recent last)
 * @param period - Number of periods to use for calculation
 * @returns EMA value
 */
export function calculateEMA(prices: number[], period: number): number {
  if (prices.length < period) {
    throw new Error(`Insufficient data: need at least ${period} prices, got ${prices.length}`);
  }

  // Calculate the multiplier
  const multiplier = 2 / (period + 1);

  // Start with SMA for the first EMA value
  let ema = prices.slice(0, period).reduce((sum, price) => sum + price, 0) / period;

  // Calculate EMA for remaining prices
  for (let i = period; i < prices.length; i++) {
    ema = (prices[i] * multiplier) + (ema * (1 - multiplier));
  }

  return ema;
}

/**
 * Calculate the slope of an EMA series to determine trend direction
 * Slope is positive when current EMA exceeds prior EMA by at least minSlopePercent
 * 
 * @param prices - Array of closing prices (most recent last)
 * @param period - EMA period
 * @param lookback - Number of periods to look back for slope calculation (default: 3)
 * @param minSlopePercent - Minimum percentage change to consider slope positive (default: 0.1)
 * @returns Slope value (positive, negative, or zero)
 */
export function calculateEMASlope(
  prices: number[], 
  period: number, 
  lookback: number = 3,
  minSlopePercent: number = 0.1
): number {
  if (prices.length < period + lookback) {
    throw new Error(`Insufficient data: need at least ${period + lookback} prices, got ${prices.length}`);
  }

  // Calculate current EMA
  const currentEMA = calculateEMA(prices, period);

  // Calculate EMA from lookback periods ago
  const priorPrices = prices.slice(0, prices.length - lookback);
  const priorEMA = calculateEMA(priorPrices, period);

  // Calculate percentage change
  const percentChange = ((currentEMA - priorEMA) / priorEMA) * 100;

  // Determine if slope is positive based on threshold
  if (percentChange >= minSlopePercent) {
    return percentChange; // Positive slope
  } else if (percentChange <= -minSlopePercent) {
    return percentChange; // Negative slope
  } else {
    return 0; // Flat
  }
}

/**
 * Check if EMA has a positive slope
 * 
 * @param prices - Array of closing prices (most recent last)
 * @param period - EMA period
 * @param lookback - Number of periods to look back (default: 3)
 * @param minSlopePercent - Minimum percentage change (default: 0.1)
 * @returns true if slope is positive
 */
export function hasPositiveSlope(
  prices: number[], 
  period: number, 
  lookback: number = 3,
  minSlopePercent: number = 0.1
): boolean {
  const slope = calculateEMASlope(prices, period, lookback, minSlopePercent);
  return slope > 0;
}
