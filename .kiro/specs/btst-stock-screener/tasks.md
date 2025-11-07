# Implementation Plan

- [x] 1. Set up project structure and dependencies
  - Initialize Node.js TypeScript project with tsconfig.json
  - Install dependencies: stock-nse-india, commander, cli-table3, date-fns
  - Create directory structure: src/{cli,core,services,filters,indicators,types,config,utils,errors,output}
  - Set up package.json with scripts for build, dev, and start
  - _Requirements: 1.1, 11.1_

- [x] 2. Implement core data types and configuration
  - [x] 2.1 Create TypeScript interfaces for stock data models
    - Define StockData, PriceBar, IntradayBar interfaces in src/types/stock.types.ts
    - Define BTSTSignal interface in src/types/signal.types.ts
    - Define MarketIndices and FIIDIIData interfaces in src/types/market.types.ts
    - _Requirements: 1.2, 1.3, 9.1_

  - [x] 2.2 Create screener configuration file
    - Implement ScreenerConfig interface in src/config/screener.config.ts
    - Set default values for all configuration parameters (liquidity, delivery, technical, risk, sentiment, retry, timing)
    - _Requirements: 2.1, 2.3, 3.4, 5.1, 6.1, 8.2, 10.2, 10.4, 12.1_

- [x] 3. Implement NSE Data Service
  - [x] 3.1 Create NSE data fetching service
    - Implement NSEDataService class in src/services/nse-data.service.ts
    - Integrate stock-nse-india package for data fetching
    - Implement fetchStockData method to retrieve price, volume, and delivery data
    - Implement fetchNifty50Symbols and fetchFOSymbols methods
    - _Requirements: 1.1, 1.2, 2.1_

  - [x] 3.2 Implement retry logic and error handling
    - Create retryFetch method with exponential backoff (3 attempts, 2-second delays)
    - Implement timeout handling (5-second max per stock)
    - Add error logging for failed fetches
    - _Requirements: 1.4, 1.5, 12.1, 12.2_

  - [x] 3.3 Implement market indices and FII/DII data fetching
    - Implement fetchMarketIndices method for Nifty 50 data
    - Implement fetchFIIDIIData method for institutional activity
    - _Requirements: 10.1, 10.3_

- [x] 4. Implement technical indicator calculations
  - [x] 4.1 Create RSI calculator
    - Implement calculateRSI function in src/indicators/rsi.ts
    - Use 14-period default, calculate from closing prices
    - _Requirements: 5.1, 5.3, 5.5_

  - [x] 4.2 Create EMA calculator
    - Implement calculateEMA function in src/indicators/ema.ts
    - Implement calculateEMASlope function to determine trend direction
    - Support 20-period and 50-period calculations
    - _Requirements: 6.1, 6.3, 6.4_

  - [x] 4.3 Create VWAP calculator
    - Implement calculateVWAP function in src/indicators/vwap.ts
    - Implement calculateVWAPSupport function to check time above VWAP
    - Use cumulative (price × volume) / cumulative volume formula
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x] 4.4 Create candlestick pattern detectors
    - Implement detectMarubozu function in src/indicators/patterns.ts (body ≥ 90% of range)
    - Implement detectBullishEngulfing function
    - Verify candle closes in top 25% of range
    - _Requirements: 4.1, 4.2, 4.4, 4.5_

  - [x] 4.5 Create breakout detector
    - Implement calculateResistance function in src/indicators/breakout.ts (20-day high)
    - Implement detectBreakout function checking price and volume (1.5x average)
    - _Requirements: 3.1, 3.2, 3.3_

- [x] 5. Implement stock filter pipeline
  - [x] 5.1 Create base filter interface
    - Define abstract StockFilter class in src/filters/base.filter.ts
    - Define FilterResult interface with passed, reasons, and metadata fields
    - _Requirements: 9.2_

  - [x] 5.2 Implement liquidity filter
    - Create LiquidityFilter class in src/filters/liquidity.filter.ts
    - Check if stock is in Nifty 50 or F&O list
    - Verify average volume > 100,000 shares
    - _Requirements: 2.1, 2.2_

  - [x] 5.3 Implement delivery percentage filter
    - Create DeliveryPercentageFilter class in src/filters/delivery.filter.ts
    - Check delivery percentage is between 20% and 60%
    - Add exclusion reasons for out-of-range values
    - _Requirements: 2.3, 2.4, 2.5_

  - [x] 5.4 Implement technical analyzer
    - Create TechnicalAnalyzer class in src/filters/technical.analyzer.ts
    - Implement checkBreakout method using breakout indicator
    - Implement checkCandlestickPatterns method using pattern detectors
    - Implement checkRSI method (60 < RSI < 80)
    - Implement checkEMA method (20 EMA > 50 EMA, both positive slope)
    - Implement checkVWAP method (80% time above VWAP between 1:30-3:00 PM)
    - Validate entry timing (1:30 PM - 3:00 PM IST)
    - Aggregate all reasons into FilterResult
    - _Requirements: 3.3, 3.4, 3.5, 4.3, 5.2, 5.4, 6.2, 6.5, 7.2, 7.5_

- [x] 6. Implement market sentiment monitor
  - [x] 6.1 Create sentiment monitoring service
    - Implement MarketSentimentMonitor class in src/services/sentiment.service.ts
    - Implement checkSentiment method to analyze market conditions
    - Check Nifty 50 decline > 1% and generate warning
    - Check FII net selling > 1000 crores and generate warning
    - Return array of warning messages
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 7. Implement signal generator
  - [x] 7.1 Create BTST signal generator
    - Implement SignalGenerator class in src/core/signal-generator.ts
    - Implement generate method to create BTSTSignal from stock data and filter results
    - Calculate entry price (current market price)
    - Calculate stop loss (2% below entry)
    - Calculate target price (1.5% above entry)
    - Aggregate all reasons from filter results
    - Count criteria met for ranking
    - _Requirements: 8.1, 8.2, 8.4, 8.5, 9.1, 9.2, 9.5_

  - [x] 7.2 Implement signal sorting and ranking
    - Implement sortSignals method to rank by criteria count
    - Sort signals in descending order by criteriaCount
    - _Requirements: 9.3_

- [x] 8. Implement BTST screener orchestrator
  - [x] 8.1 Create main screener class
    - Implement BTSTScreener class in src/core/screener.ts
    - Inject NSEDataService, filters array, and MarketSentimentMonitor
    - Implement scan method to orchestrate the screening process
    - Fetch Nifty 50 and F&O symbols
    - Process stocks in parallel using Promise.allSettled
    - _Requirements: 1.1, 2.1, 11.3_

  - [x] 8.2 Implement stock processing pipeline
    - Implement processStock method to run filters sequentially
    - Fetch stock data via NSEDataService
    - Apply LiquidityFilter, DeliveryPercentageFilter, TechnicalAnalyzer
    - Generate signal if any technical criteria are met
    - Handle errors gracefully and continue processing
    - _Requirements: 12.2, 12.3_

  - [x] 8.3 Implement error tracking and abort logic
    - Create ErrorHandler utility in src/utils/error-handler.ts
    - Track errors per stock
    - Calculate failure rate
    - Abort scan if > 50% of stocks fail
    - Generate error summary
    - _Requirements: 12.1, 12.2, 12.4, 12.5_

  - [x] 8.4 Integrate market sentiment monitoring
    - Call MarketSentimentMonitor.checkSentiment before processing stocks
    - Include warnings in ScreenerResult
    - Continue generating signals even with warnings present
    - _Requirements: 10.5_

- [x] 9. Implement output formatting
  - [x] 9.1 Create console table formatter
    - Implement OutputFormatter class in src/output/formatter.ts
    - Implement formatTable method using cli-table3
    - Display columns: Symbol, Entry, Stop Loss, Target, Delivery %, Criteria Count, Reasons
    - Format prices with 2 decimal places
    - _Requirements: 9.1, 9.4, 9.5, 11.2_

  - [x] 9.2 Implement warning and stats display
    - Implement formatWarnings method with color coding
    - Implement formatStats method showing total scanned, signals generated, errors, execution time
    - _Requirements: 10.2, 10.4, 11.4_

  - [x] 9.3 Implement JSON export
    - Implement exportJSON method to write signals to file
    - Format as pretty-printed JSON
    - Include timestamp and metadata
    - _Requirements: 11.5_

- [x] 10. Implement CLI interface
  - [x] 10.1 Create command-line interface
    - Implement BTSTCli class in src/cli/index.ts
    - Use Commander.js to define scan command
    - Add --export flag for JSON output
    - Add --verbose flag for detailed logging
    - Add --symbols flag for specific stock scanning
    - _Requirements: 11.1, 11.5_

  - [x] 10.2 Wire up screener orchestration
    - Instantiate NSEDataService, filters, MarketSentimentMonitor, SignalGenerator
    - Create BTSTScreener instance with dependencies
    - Call screener.scan() and handle results
    - Display results using OutputFormatter
    - Handle export if --export flag is provided
    - _Requirements: 11.2, 11.3_

  - [x] 10.3 Implement error display and exit codes
    - Display error summary if errors occurred
    - Show abort message if insufficient data
    - Set appropriate exit codes (0 for success, 1 for errors)
    - _Requirements: 12.4, 12.5_

- [x] 11. Create entry point and build configuration
  - [x] 11.1 Create main entry point
    - Create src/index.ts as main entry point
    - Export BTSTCli and call run method
    - Handle uncaught exceptions
    - _Requirements: 11.1_

  - [x] 11.2 Configure build and packaging
    - Update package.json with bin field pointing to compiled CLI
    - Add build script to compile TypeScript
    - Add start script to run compiled code
    - Configure tsconfig.json for Node.js target
    - _Requirements: 11.1, 11.3_

- [x] 12. Add configuration file support
  - [x] 12.1 Implement configuration loader
    - Create ConfigLoader utility in src/utils/config-loader.ts
    - Load configuration from ~/.btst-screener/config.json if exists
    - Merge with default configuration
    - Validate configuration values
    - _Requirements: 2.3, 5.1, 6.1, 8.2_

  - [x] 12.2 Update screener to use loaded configuration
    - Pass configuration to all filters and analyzers
    - Use configuration values for thresholds and parameters
    - _Requirements: 2.3, 3.4, 5.2, 6.2, 7.2, 8.2_

- [x] 13. Add logging and debugging support
  - [x] 13.1 Implement logger utility
    - Create Logger utility in src/utils/logger.ts
    - Support different log levels (info, warn, error, debug)
    - Enable debug logging when --verbose flag is used
    - Log data fetch operations, filter results, and errors
    - _Requirements: 12.2, 12.4_

- [x] 14. Create README and documentation
  - [x] 14.1 Write README.md
    - Document installation instructions
    - Provide usage examples
    - Explain configuration options
    - Describe output format
    - Include troubleshooting section
    - _Requirements: 11.1, 11.5_

  - [x] 14.2 Add inline code documentation
    - Add JSDoc comments to all public methods
    - Document parameters and return types
    - Include usage examples in comments
    - _Requirements: 9.4_
