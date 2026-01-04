#!/usr/bin/env node

import { Command } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import * as fs from 'fs-extra';
import * as path from 'path';
import { AuthManager } from '../utils/auth';
import { configManager } from '../utils/config';
import { setupCommand } from './commands/setup';
import { listCommand } from './commands/list';
import { searchCommand } from './commands/search';
import { installCommand } from './commands/install';
import { uploadCommand } from './commands/upload';
import { uninstallCommand } from './commands/uninstall';
import { updateCommand } from './commands/update';
import { upgradeCommand } from './commands/upgrade';
import { selfUpdateCommand, checkForUpdates } from './commands/self-update';

// Get version from package.json
function getVersion(): string {
  try {
    const packageJsonPath = path.join(__dirname, '../../package.json');
    const packageJson = fs.readJSONSync(packageJsonPath);
    return packageJson.version;
  } catch {
    return '1.0.1';
  }
}

const program = new Command();

program
  .name('zpm')
  .description('ZPM - The Zeus Project Manager')
  .version(getVersion());

// Helper function to authenticate before running commands
async function withAuth(
  action: () => Promise<void>,
  requireConfig: boolean = true
): Promise<void> {
  try {
    // Check if password is required
    const passwordSet = await AuthManager.isPasswordSet();

    if (passwordSet) {
      const { password } = await inquirer.prompt([
        {
          type: 'password',
          name: 'password',
          message: 'Enter your ZPM password:',
          mask: '*'
        }
      ]);

      const isValid = await AuthManager.verifyPassword(password);
      if (!isValid) {
        console.error(chalk.red('\n✗ Invalid password. Access denied.\n'));
        process.exit(1);
      }
    }

    if (requireConfig) {
      const isConfigured = await configManager.isConfigured();
      if (!isConfigured) {
        console.error(chalk.red('\n✗ ZPM is not configured.'));
        console.error(chalk.yellow('Please run "zpm setup" first.\n'));
        process.exit(1);
      }
    }

    await action();
  } catch (error) {
    if (error instanceof Error) {
      console.error(chalk.red(`\n✗ Error: ${error.message}\n`));
    } else {
      console.error(chalk.red('\n✗ An unexpected error occurred.\n'));
    }
    process.exit(1);
  }
}

// Setup command (no authentication required)
program
  .command('setup')
  .description('Initial setup for ZPM')
  .action(async () => {
    try {
      await setupCommand();
    } catch (error) {
      if (error instanceof Error) {
        console.error(chalk.red(`\n✗ Error: ${error.message}\n`));
      } else {
        console.error(chalk.red('\n✗ An unexpected error occurred.\n'));
      }
      process.exit(1);
    }
  });

// List command
program
  .command('list')
  .description('List all projects or versions of a specific project')
  .argument('[project-name]', 'Name of the project to list versions for')
  .action((projectName?: string) => {
    withAuth(() => listCommand(projectName));
  });

// Search command
program
  .command('search')
  .description('Search for projects')
  .argument('<query>', 'Search query')
  .action((query: string) => {
    withAuth(() => searchCommand(query));
  });

// Install command
program
  .command('install')
  .description('Install a project')
  .argument('<project-name>', 'Name of the project to install')
  .action((projectName: string) => {
    withAuth(() => installCommand(projectName));
  });

// Upload command
program
  .command('upload')
  .description('Upload a project to GitHub')
  .action(() => {
    withAuth(() => uploadCommand());
  });

// Uninstall command
program
  .command('uninstall')
  .description('Uninstall a project')
  .argument('<project-name>', 'Name of the project to uninstall')
  .action((projectName: string) => {
    withAuth(() => uninstallCommand(projectName));
  });

// Update command
program
  .command('update')
  .description('Update projects to their latest versions')
  .argument('[project-name]', 'Name of the project to update (optional)')
  .action((projectName?: string) => {
    withAuth(() => updateCommand(projectName));
  });

// Upgrade command (alias for update)
program
  .command('upgrade')
  .description('Upgrade projects (alias for update)')
  .argument('[project-name]', 'Name of the project to upgrade (optional)')
  .action((projectName?: string) => {
    withAuth(() => upgradeCommand(projectName));
  });

// Self-update command
program
  .command('self-update')
  .alias('update-self')
  .description('Update ZPM to the latest version')
  .action(async () => {
    try {
      await selfUpdateCommand();
    } catch (error) {
      if (error instanceof Error) {
        console.error(chalk.red(`\n✗ Error: ${error.message}\n`));
      } else {
        console.error(chalk.red('\n✗ An unexpected error occurred.\n'));
      }
      process.exit(1);
    }
  });

// Check for ZPM updates on startup
async function checkUpdates(): Promise<void> {
  const hasUpdate = await checkForUpdates();
  if (hasUpdate) {
    console.log(
      chalk.yellow('\n⚠ A new version of ZPM is available!')
    );
    console.log(chalk.gray('  Run "zpm self-update" to update.\n'));
  }
}

// Parse and execute
if (process.argv.length === 2 || (process.argv.length === 3 && process.argv[2] === '--help')) {
  // Show help if no command provided
  program.help();
} else {
  // Check for updates in background
  checkUpdates().catch(() => {
    // Silently ignore update check errors
  });

  program.parse(process.argv);
}
