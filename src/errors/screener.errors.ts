/**
 * Error thrown when data fetching fails for a stock
 */
export class DataFetchError extends Error {
  constructor(public symbol: string, public cause: Error) {
    super(`Failed to fetch data for ${symbol}: ${cause.message}`);
    this.name = 'DataFetchError';
  }
}

/**
 * Error thrown when data validation fails
 */
export class ValidationError extends Error {
  constructor(public symbol: string, public field: string) {
    super(`Invalid data for ${symbol}: ${field}`);
    this.name = 'ValidationError';
  }
}

/**
 * Error thrown when insufficient data is available
 */
export class InsufficientDataError extends Error {
  constructor(public failureRate: number) {
    super(`Insufficient data: ${failureRate}% of stocks failed`);
    this.name = 'InsufficientDataError';
  }
}
