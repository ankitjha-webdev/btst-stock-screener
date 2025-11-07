#!/usr/bin/env node

/**
 * BTST Stock Screener - Main Entry Point
 * Identifies Buy Today, Sell Tomorrow trading opportunities in NSE stocks
 */

import { BTSTCli } from './cli/index';

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Run the CLI
const cli = new BTSTCli();
cli.run().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
