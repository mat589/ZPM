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
import { selfUpdateAction } from './commands/self-update';

// Get version from package.json
function getVersion(): string {
  try {
    const packageJsonPath = path.join(__dirname, '../../package.json');
    const packageJson = fs.readJSONSync(packageJsonPath);
    return packageJson.version;
  } catch {
    return '1.0.3';
  }
}

const program = new Command();

program
  .name('zpm')
  .description('ZPM - The Zeus Project Manager')
  .version(getVersion());

// Helper function to authenticate before running commands
async function withAuth(
  action: (...args: any[]) => Promise<void>,
  requireConfig: boolean = true
): Promise<(...args: any[]) => Promise<void>> {
  return async (...args: any[]) => {
    try {
      // Check for password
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

      if (requireConfig) {
        const isConfigured = await configManager.isConfigured();
        if (!isConfigured) {
          console.log(chalk.yellow('\n⚠ ZPM is not configured. Running setup...\n'));
          await setupCommand();
        }
      }

      await action(...args);
    } catch (error: any) {
      console.error(chalk.red(`\n✗ Error: ${error.message}\n`));
      process.exit(1);
    }
  };
}

// Register commands
program
  .command('setup')
  .description('Configure GitHub token and repository')
  .action(await withAuth(setupCommand, false));

program
  .command('list')
  .description('List available projects or versions')
  .argument('[project]', 'Optional project name to list versions')
  .action(await withAuth(listCommand));

program
  .command('search')
  .description('Search for projects')
  .argument('<query>', 'Search query')
  .action(await withAuth(searchCommand));

program
  .command('install')
  .description('Install a project')
  .argument('<project>', 'Project name')
  .action(await withAuth(installCommand));

program
  .command('upload')
  .description('Upload a project to GitHub')
  .argument('[path]', 'Local path to project', process.cwd())
  .action(await withAuth(uploadCommand));

program
  .command('uninstall')
  .description('Uninstall a project')
  .argument('<project>', 'Project name')
  .action(await withAuth(uninstallCommand));

program
  .command('update')
  .description('Update a project to a specific version')
  .argument('<project>', 'Project name')
  .action(await withAuth(updateCommand));

program
  .command('upgrade')
  .description('Alias for update')
  .argument('<project>', 'Project name')
  .action(await withAuth(upgradeCommand));

program
  .command('self-update')
  .description('Update zpm to the latest version from the official ZPM repository')
  .action(await withAuth(selfUpdateAction, false));

// Parse arguments
if (process.argv.length === 2) {
  program.outputHelp();
}

program.parse(process.argv);
