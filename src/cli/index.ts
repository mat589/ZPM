#!/usr/bin/env node

import { Command } from 'commander';
import selfUpdateCommand from './commands/self-update';

const program = new Command();

program
  .name('zpm')
  .description('The Zeus Project Manager')
  .version('1.0.2');

// Add self-update command
program.addCommand(selfUpdateCommand);

// Default help command
if (process.argv.length === 2) {
  program.outputHelp();
}

// Parse arguments
program.parse(process.argv);