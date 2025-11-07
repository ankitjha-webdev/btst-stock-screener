import { logger } from './logger';

/**
 * Utility for tracking and managing errors during stock screening
 * Monitors failure rates and determines when to abort the scan
 */
export class ErrorHandler {
  private errors: Map<string, Error[]> = new Map();

  /**
   * Record an error for a specific stock
   * @param symbol Stock symbol that encountered an error
   * @param error Error that occurred
   */
  recordError(symbol: string, error: Error): void {
    if (!this.errors.has(symbol)) {
      this.errors.set(symbol, []);
    }
    this.errors.get(symbol)!.push(error);
    logger.error(`Error recorded for ${symbol}: ${error.message}`);
  }

  /**
   * Calculate the failure rate as a percentage
   * @param totalStocks Total number of stocks attempted
   * @returns Failure rate as a percentage (0-100)
   */
  getFailureRate(totalStocks: number): number {
    if (totalStocks === 0) {
      return 0;
    }
    return (this.errors.size / totalStocks) * 100;
  }

  /**
   * Determine if the scan should be aborted due to high failure rate
   * @param totalStocks Total number of stocks attempted
   * @returns True if failure rate >= 50%
   */
  shouldAbort(totalStocks: number): boolean {
    return this.getFailureRate(totalStocks) >= 50;
  }

  /**
   * Get the total number of stocks that encountered errors
   * @returns Count of stocks with errors
   */
  getErrorCount(): number {
    return this.errors.size;
  }

  /**
   * Get all errors for a specific stock
   * @param symbol Stock symbol
   * @returns Array of errors for the stock, or empty array if none
   */
  getErrorsForStock(symbol: string): Error[] {
    return this.errors.get(symbol) || [];
  }

  /**
   * Generate a formatted error summary for display
   * @returns Formatted string summarizing all errors
   */
  getSummary(): string {
    if (this.errors.size === 0) {
      return 'No errors encountered';
    }

    const lines: string[] = [];
    lines.push(`\nError Summary: ${this.errors.size} stock(s) failed\n`);
    lines.push('─'.repeat(60));

    for (const [symbol, stockErrors] of this.errors.entries()) {
      lines.push(`\n${symbol}:`);
      for (const error of stockErrors) {
        lines.push(`  • ${error.message}`);
      }
    }

    lines.push('\n' + '─'.repeat(60));
    return lines.join('\n');
  }

  /**
   * Clear all recorded errors
   */
  clear(): void {
    this.errors.clear();
  }
}
