#!/usr/bin/env node

import { Command } from 'commander';
import { BTSTScreener } from '../core/screener';
import { NSEDataService } from '../services/nse-data.service';
import { MarketSentimentMonitor } from '../services/sentiment.service';
import { LiquidityFilter } from '../filters/liquidity.filter';
import { DeliveryPercentageFilter } from '../filters/delivery.filter';
import { TechnicalAnalyzer } from '../filters/technical.analyzer';
import { OutputFormatter } from '../output/formatter';
import { ConfigLoader } from '../utils/config-loader';
import { InsufficientDataError } from '../errors/screener.errors';
import { logger } from '../utils/logger';

/**
 * CLI options interface
 */
interface CLIOptions {
  export?: string;
  verbose?: boolean;
  symbols?: string;
}

/**
 * BTST CLI - Command-line interface for the BTST Stock Screener
 */
export class BTSTCli {
  private program: Command;
  private formatter: OutputFormatter;

  constructor() {
    this.program = new Command();
    this.formatter = new OutputFormatter();
    this.setupCommands();
  }

  /**
   * Set up CLI commands and options
   */
  private setupCommands(): void {
    this.program
      .name('btst-screener')
      .description('BTST Stock Screener for Indian NSE market')
      .version('1.0.0');

    this.program
      .command('scan')
      .description('Scan stocks for BTST opportunities')
      .option('-e, --export <filepath>', 'Export results to JSON file')
      .option('-v, --verbose', 'Enable detailed logging')
      .option('-s, --symbols <symbols>', 'Comma-separated list of specific symbols to scan')
      .action(async (options: CLIOptions) => {
        await this.handleScan(options);
      });
  }

  /**
   * Handle the scan command
   * @param options CLI options
   */
  private async handleScan(options: CLIOptions): Promise<void> {
    try {
      // Enable verbose logging if --verbose flag is set
      if (options.verbose) {
        logger.setVerbose(true);
      }

      // Load configuration from file or use defaults
      const config = ConfigLoader.load();

      logger.info('Starting BTST Stock Screener');
      
      if (ConfigLoader.configExists()) {
        logger.debug(`Loaded configuration from: ${ConfigLoader.getConfigPath()}`, config);
      } else {
        logger.debug('Using default configuration (no config file found)', config);
      }

      // Instantiate NSEDataService with retry configuration
      const dataService = new NSEDataService(config.retry);
      
      logger.info('Fetching market data');

      // Fetch Nifty 50 and F&O symbols for liquidity filter
      const [nifty50Symbols, foSymbols] = await Promise.all([
        dataService.fetchNifty50Symbols(),
        dataService.fetchFOSymbols()
      ]);

      logger.debug(`Fetched ${nifty50Symbols.length} Nifty 50 symbols`);
      logger.debug(`Fetched ${foSymbols.length} F&O symbols`);

      // Instantiate MarketSentimentMonitor with sentiment configuration
      const sentimentMonitor = new MarketSentimentMonitor(dataService, config.sentiment);
      
      // Create filters with proper initialization
      const liquidityFilter = new LiquidityFilter(config, nifty50Symbols, foSymbols);
      const deliveryFilter = new DeliveryPercentageFilter(config);
      const technicalAnalyzer = new TechnicalAnalyzer(config);

      const filters = [liquidityFilter, deliveryFilter, technicalAnalyzer];

      // Create BTSTScreener instance with all dependencies
      const screener = new BTSTScreener(dataService, filters, sentimentMonitor, config);

      logger.debug('Services initialized');
      logger.debug('Filters configured');

      // Run the scan
      logger.info('Scanning stocks');
      const result = await screener.scan();

      // Display warnings if any
      if (result.warnings.length > 0) {
        console.log(this.formatter.formatWarnings(result.warnings));
      }

      // Display results
      console.log('\n📈 BTST SIGNALS\n');
      console.log(this.formatter.formatTable(result.signals));

      // Display statistics
      console.log(this.formatter.formatStats(result.stats));

      // Handle export if --export flag is provided
      if (options.export) {
        this.formatter.exportJSON(result.signals, options.export);
        logger.info(`Results exported to ${options.export}`);
      }

      // Display error summary if errors occurred
      const errorHandler = screener.getErrorHandler();
      if (errorHandler.getErrorCount() > 0) {
        console.log('\n⚠️  ERRORS ENCOUNTERED\n');
        console.log(errorHandler.getSummary());
      }

      logger.info('Scan completed successfully');

      // Exit with success code
      process.exit(0);
    } catch (error) {
      this.handleError(error as Error);
    }
  }

  /**
   * Handle errors and display appropriate messages
   * @param error Error object
   */
  private handleError(error: Error): void {
    console.error('\n❌ ERROR\n');

    if (error instanceof InsufficientDataError) {
      console.error('Insufficient data available to complete scan.');
      console.error(`Failure rate: ${error.failureRate.toFixed(1)}%`);
      console.error('More than 50% of stocks failed to fetch data.');
      console.error('\nPossible causes:');
      console.error('  • Network connectivity issues');
      console.error('  • NSE API rate limiting');
      console.error('  • Market closed or data unavailable');
      console.error('\nPlease try again later.');
    } else {
      console.error('An unexpected error occurred:');
      console.error(error.message);
      
      if (error.stack) {
        console.error('\nStack trace:');
        console.error(error.stack);
      }
    }

    // Exit with error code
    process.exit(1);
  }

  /**
   * Run the CLI application
   */
  async run(): Promise<void> {
    await this.program.parseAsync(process.argv);
  }
}

// Run the CLI if this file is executed directly
if (require.main === module) {
  const cli = new BTSTCli();
  cli.run().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}
