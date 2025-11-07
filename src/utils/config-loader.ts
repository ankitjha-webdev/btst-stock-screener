import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { ScreenerConfig, DEFAULT_CONFIG } from '../config/screener.config';

/**
 * Configuration loader utility
 * Loads configuration from ~/.btst-screener/config.json if exists
 * Merges with default configuration and validates values
 * Requirements: 2.3, 5.1, 6.1, 8.2
 */
export class ConfigLoader {
  private static readonly CONFIG_DIR = path.join(os.homedir(), '.btst-screener');
  private static readonly CONFIG_FILE = path.join(ConfigLoader.CONFIG_DIR, 'config.json');

  /**
   * Load configuration from file system
   * Merges user configuration with default configuration
   * @returns Merged and validated ScreenerConfig
   */
  static load(): ScreenerConfig {
    try {
      // Check if config file exists
      if (!fs.existsSync(ConfigLoader.CONFIG_FILE)) {
        return DEFAULT_CONFIG;
      }

      // Read and parse config file
      const fileContent = fs.readFileSync(ConfigLoader.CONFIG_FILE, 'utf-8');
      const userConfig = JSON.parse(fileContent);

      // Merge with default config (deep merge)
      const mergedConfig = ConfigLoader.mergeConfig(DEFAULT_CONFIG, userConfig);

      // Validate configuration
      ConfigLoader.validate(mergedConfig);

      return mergedConfig;
    } catch (error) {
      console.warn(`Warning: Failed to load configuration from ${ConfigLoader.CONFIG_FILE}`);
      console.warn(`Error: ${(error as Error).message}`);
      console.warn('Using default configuration instead.');
      return DEFAULT_CONFIG;
    }
  }

  /**
   * Deep merge user configuration with default configuration
   * User config values override defaults
   * @param defaultConfig Default configuration
   * @param userConfig User-provided configuration
   * @returns Merged configuration
   */
  private static mergeConfig(
    defaultConfig: ScreenerConfig,
    userConfig: Partial<ScreenerConfig>
  ): ScreenerConfig {
    const merged = JSON.parse(JSON.stringify(defaultConfig)) as ScreenerConfig;

    // Merge liquidity config
    if (userConfig.liquidity) {
      merged.liquidity = { ...merged.liquidity, ...userConfig.liquidity };
    }

    // Merge delivery config
    if (userConfig.delivery) {
      merged.delivery = { ...merged.delivery, ...userConfig.delivery };
    }

    // Merge technical config
    if (userConfig.technical) {
      if (userConfig.technical.rsi) {
        merged.technical.rsi = { ...merged.technical.rsi, ...userConfig.technical.rsi };
      }
      if (userConfig.technical.ema) {
        merged.technical.ema = { ...merged.technical.ema, ...userConfig.technical.ema };
      }
      if (userConfig.technical.breakout) {
        merged.technical.breakout = { ...merged.technical.breakout, ...userConfig.technical.breakout };
      }
      if (userConfig.technical.vwap) {
        merged.technical.vwap = { ...merged.technical.vwap, ...userConfig.technical.vwap };
      }
    }

    // Merge risk config
    if (userConfig.risk) {
      merged.risk = { ...merged.risk, ...userConfig.risk };
    }

    // Merge sentiment config
    if (userConfig.sentiment) {
      merged.sentiment = { ...merged.sentiment, ...userConfig.sentiment };
    }

    // Merge retry config
    if (userConfig.retry) {
      merged.retry = { ...merged.retry, ...userConfig.retry };
    }

    // Merge timing config
    if (userConfig.timing) {
      merged.timing = { ...merged.timing, ...userConfig.timing };
    }

    return merged;
  }

  /**
   * Validate configuration values
   * Throws error if configuration is invalid
   * @param config Configuration to validate
   */
  private static validate(config: ScreenerConfig): void {
    // Validate liquidity config
    if (config.liquidity.minVolume <= 0) {
      throw new Error('liquidity.minVolume must be greater than 0');
    }
    if (!Array.isArray(config.liquidity.allowedLists) || config.liquidity.allowedLists.length === 0) {
      throw new Error('liquidity.allowedLists must be a non-empty array');
    }

    // Validate delivery config
    if (config.delivery.minPercentage < 0 || config.delivery.minPercentage > 100) {
      throw new Error('delivery.minPercentage must be between 0 and 100');
    }
    if (config.delivery.maxPercentage < 0 || config.delivery.maxPercentage > 100) {
      throw new Error('delivery.maxPercentage must be between 0 and 100');
    }
    if (config.delivery.minPercentage >= config.delivery.maxPercentage) {
      throw new Error('delivery.minPercentage must be less than delivery.maxPercentage');
    }

    // Validate technical.rsi config
    if (config.technical.rsi.period <= 0) {
      throw new Error('technical.rsi.period must be greater than 0');
    }
    if (config.technical.rsi.minValue < 0 || config.technical.rsi.minValue > 100) {
      throw new Error('technical.rsi.minValue must be between 0 and 100');
    }
    if (config.technical.rsi.maxValue < 0 || config.technical.rsi.maxValue > 100) {
      throw new Error('technical.rsi.maxValue must be between 0 and 100');
    }
    if (config.technical.rsi.minValue >= config.technical.rsi.maxValue) {
      throw new Error('technical.rsi.minValue must be less than technical.rsi.maxValue');
    }

    // Validate technical.ema config
    if (config.technical.ema.shortPeriod <= 0) {
      throw new Error('technical.ema.shortPeriod must be greater than 0');
    }
    if (config.technical.ema.longPeriod <= 0) {
      throw new Error('technical.ema.longPeriod must be greater than 0');
    }
    if (config.technical.ema.shortPeriod >= config.technical.ema.longPeriod) {
      throw new Error('technical.ema.shortPeriod must be less than technical.ema.longPeriod');
    }
    if (config.technical.ema.minSlope < 0) {
      throw new Error('technical.ema.minSlope must be non-negative');
    }

    // Validate technical.breakout config
    if (config.technical.breakout.resistancePeriod <= 0) {
      throw new Error('technical.breakout.resistancePeriod must be greater than 0');
    }
    if (config.technical.breakout.volumeMultiplier <= 0) {
      throw new Error('technical.breakout.volumeMultiplier must be greater than 0');
    }

    // Validate technical.vwap config
    if (config.technical.vwap.supportThreshold < 0 || config.technical.vwap.supportThreshold > 100) {
      throw new Error('technical.vwap.supportThreshold must be between 0 and 100');
    }
    ConfigLoader.validateTimeFormat(config.technical.vwap.startTime, 'technical.vwap.startTime');
    ConfigLoader.validateTimeFormat(config.technical.vwap.endTime, 'technical.vwap.endTime');

    // Validate risk config
    if (config.risk.stopLossPercent <= 0) {
      throw new Error('risk.stopLossPercent must be greater than 0');
    }
    if (config.risk.targetPercent <= 0) {
      throw new Error('risk.targetPercent must be greater than 0');
    }

    // Validate sentiment config
    if (config.sentiment.niftyDeclineThreshold > 0) {
      throw new Error('sentiment.niftyDeclineThreshold must be negative or zero');
    }
    if (config.sentiment.fiiSellingThreshold <= 0) {
      throw new Error('sentiment.fiiSellingThreshold must be greater than 0');
    }

    // Validate retry config
    if (config.retry.maxAttempts <= 0) {
      throw new Error('retry.maxAttempts must be greater than 0');
    }
    if (config.retry.delayMs < 0) {
      throw new Error('retry.delayMs must be non-negative');
    }

    // Validate timing config
    ConfigLoader.validateTimeFormat(config.timing.validEntryStart, 'timing.validEntryStart');
    ConfigLoader.validateTimeFormat(config.timing.validEntryEnd, 'timing.validEntryEnd');
    ConfigLoader.validateTimeFormat(config.timing.exitWindowStart, 'timing.exitWindowStart');
    ConfigLoader.validateTimeFormat(config.timing.exitWindowEnd, 'timing.exitWindowEnd');
  }

  /**
   * Validate time format (HH:MM)
   * @param time Time string to validate
   * @param fieldName Field name for error messages
   */
  private static validateTimeFormat(time: string, fieldName: string): void {
    const timeRegex = /^([0-1][0-9]|2[0-3]):([0-5][0-9])$/;
    if (!timeRegex.test(time)) {
      throw new Error(`${fieldName} must be in HH:MM format (e.g., "13:30")`);
    }
  }

  /**
   * Get the path to the configuration file
   * @returns Path to config file
   */
  static getConfigPath(): string {
    return ConfigLoader.CONFIG_FILE;
  }

  /**
   * Check if a configuration file exists
   * @returns true if config file exists
   */
  static configExists(): boolean {
    return fs.existsSync(ConfigLoader.CONFIG_FILE);
  }

  /**
   * Create a sample configuration file
   * Useful for first-time setup
   * @param config Configuration to save (defaults to DEFAULT_CONFIG)
   */
  static createSampleConfig(config: ScreenerConfig = DEFAULT_CONFIG): void {
    try {
      // Create directory if it doesn't exist
      if (!fs.existsSync(ConfigLoader.CONFIG_DIR)) {
        fs.mkdirSync(ConfigLoader.CONFIG_DIR, { recursive: true });
      }

      // Write config file
      const configJson = JSON.stringify(config, null, 2);
      fs.writeFileSync(ConfigLoader.CONFIG_FILE, configJson, 'utf-8');

      console.log(`Sample configuration created at: ${ConfigLoader.CONFIG_FILE}`);
    } catch (error) {
      throw new Error(`Failed to create sample config: ${(error as Error).message}`);
    }
  }
}
