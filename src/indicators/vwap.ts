import { IntradayBar } from '../types/stock.types';

/**
 * Calculate the Volume Weighted Average Price (VWAP) for intraday bars
 * VWAP = Cumulative(Price × Volume) / Cumulative(Volume)
 * 
 * @param bars - Array of intraday bars with price and volume
 * @returns VWAP value
 */
export function calculateVWAP(bars: IntradayBar[]): number {
  if (bars.length === 0) {
    throw new Error('Cannot calculate VWAP: no intraday bars provided');
  }

  let cumulativePriceVolume = 0;
  let cumulativeVolume = 0;

  for (const bar of bars) {
    cumulativePriceVolume += bar.price * bar.volume;
    cumulativeVolume += bar.volume;
  }

  if (cumulativeVolume === 0) {
    throw new Error('Cannot calculate VWAP: total volume is zero');
  }

  return cumulativePriceVolume / cumulativeVolume;
}

/**
 * Calculate the percentage of time a stock traded above VWAP during a specific time window
 * 
 * @param bars - Array of intraday bars (sorted by timestamp)
 * @param vwap - The VWAP value to compare against
 * @param startTime - Start of the evaluation window
 * @param endTime - End of the evaluation window
 * @returns Percentage of time above VWAP (0-100)
 */
export function calculateVWAPSupport(
  bars: IntradayBar[],
  vwap: number,
  startTime: Date,
  endTime: Date
): number {
  // Filter bars within the time window
  const barsInWindow = bars.filter(bar => {
    const barTime = bar.timestamp.getTime();
    return barTime >= startTime.getTime() && barTime <= endTime.getTime();
  });

  if (barsInWindow.length === 0) {
    return 0;
  }

  // Count bars where price is above VWAP
  const barsAboveVWAP = barsInWindow.filter(bar => bar.price > vwap).length;

  // Calculate percentage
  return (barsAboveVWAP / barsInWindow.length) * 100;
}

/**
 * Check if a stock has strong VWAP support (trades above VWAP for threshold percentage of time)
 * 
 * @param bars - Array of intraday bars
 * @param startTime - Start of evaluation window
 * @param endTime - End of evaluation window
 * @param threshold - Minimum percentage of time above VWAP (default: 80)
 * @returns true if stock meets VWAP support threshold
 */
export function hasVWAPSupport(
  bars: IntradayBar[],
  startTime: Date,
  endTime: Date,
  threshold: number = 80
): boolean {
  if (bars.length === 0) {
    return false;
  }

  const vwap = calculateVWAP(bars);
  const supportPercentage = calculateVWAPSupport(bars, vwap, startTime, endTime);

  return supportPercentage >= threshold;
}
