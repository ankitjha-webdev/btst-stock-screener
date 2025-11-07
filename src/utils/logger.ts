/**
 * Log levels for the logger
 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3
}

/**
 * Logger utility for BTST Stock Screener
 * Provides structured logging with different log levels
 */
export class Logger {
  private static instance: Logger;
  private logLevel: LogLevel = LogLevel.INFO;
  private verboseMode: boolean = false;

  private constructor() {}

  /**
   * Get the singleton instance of the Logger
   */
  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  /**
   * Set the log level
   * @param level Log level to set
   */
  setLogLevel(level: LogLevel): void {
    this.logLevel = level;
  }

  /**
   * Enable or disable verbose mode
   * When enabled, sets log level to DEBUG
   * @param enabled Whether to enable verbose mode
   */
  setVerbose(enabled: boolean): void {
    this.verboseMode = enabled;
    if (enabled) {
      this.logLevel = LogLevel.DEBUG;
    } else {
      this.logLevel = LogLevel.INFO;
    }
  }

  /**
   * Check if verbose mode is enabled
   */
  isVerbose(): boolean {
    return this.verboseMode;
  }

  /**
   * Log a debug message (only shown in verbose mode)
   * @param message Message to log
   * @param data Optional data to log
   */
  debug(message: string, data?: any): void {
    if (this.logLevel <= LogLevel.DEBUG) {
      const timestamp = this.getTimestamp();
      console.log(`[${timestamp}] [DEBUG] ${message}`);
      if (data !== undefined) {
        console.log(JSON.stringify(data, null, 2));
      }
    }
  }

  /**
   * Log an info message
   * @param message Message to log
   * @param data Optional data to log
   */
  info(message: string, data?: any): void {
    if (this.logLevel <= LogLevel.INFO) {
      const timestamp = this.getTimestamp();
      console.log(`[${timestamp}] [INFO] ${message}`);
      if (data !== undefined && this.verboseMode) {
        console.log(JSON.stringify(data, null, 2));
      }
    }
  }

  /**
   * Log a warning message
   * @param message Message to log
   * @param data Optional data to log
   */
  warn(message: string, data?: any): void {
    if (this.logLevel <= LogLevel.WARN) {
      const timestamp = this.getTimestamp();
      console.warn(`[${timestamp}] [WARN] ${message}`);
      if (data !== undefined && this.verboseMode) {
        console.warn(JSON.stringify(data, null, 2));
      }
    }
  }

  /**
   * Log an error message
   * @param message Message to log
   * @param error Optional error object or data
   */
  error(message: string, error?: any): void {
    if (this.logLevel <= LogLevel.ERROR) {
      const timestamp = this.getTimestamp();
      console.error(`[${timestamp}] [ERROR] ${message}`);
      if (error !== undefined) {
        if (error instanceof Error) {
          console.error(`  Error: ${error.message}`);
          if (this.verboseMode && error.stack) {
            console.error(`  Stack: ${error.stack}`);
          }
        } else {
          console.error(JSON.stringify(error, null, 2));
        }
      }
    }
  }

  /**
   * Get formatted timestamp
   */
  private getTimestamp(): string {
    const now = new Date();
    return now.toISOString();
  }
}

/**
 * Export a singleton instance for convenience
 */
export const logger = Logger.getInstance();
