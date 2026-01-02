import inquirer from 'inquirer';
import chalk from 'chalk';
import path from 'path';
import { projectManager } from '../../utils/project';
import { installerManager } from '../../utils/installer';

export async function installCommand(projectName: string): Promise<void> {
  console.log(chalk.cyan(`\n📦 Installing ${projectName}...\n`));

  // Check if project exists
  const exists = await projectManager.projectExists(projectName);
  if (!exists) {
    console.log(chalk.red(`✗ Project "${projectName}" not found.`));
    console.log(chalk.gray('Use "zpm list" to see available projects.\n'));
    return;
  }

  // Get available versions
  const versions = await projectManager.getProjectVersions(projectName);

  if (versions.length === 0) {
    console.log(chalk.yellow(`No versions available for "${projectName}".\n`));
    return;
  }

  // Let user select version(s)
  const { selectedVersions } = await inquirer.prompt([
    {
      type: 'checkbox',
      name: 'selectedVersions',
      message: 'Select version(s) to install:',
      choices: [
        new inquirer.Separator(''),
        { name: 'Install all versions', value: 'ALL' },
        new inquirer.Separator(''),
        ...versions.map((v) => ({ name: v, value: v })),
        new inquirer.Separator('')
      ],
      validate: (input: string[]) => {
        if (!input || input.length === 0) {
          return 'Please select at least one version';
        }
        return true;
      }
    }
  ]);

  // Prompt for installation path
  const { installPath } = await inquirer.prompt([
    {
      type: 'input',
      name: 'installPath',
      message: 'Enter installation path:',
      default: path.join(process.cwd(), projectName),
      validate: (input: string) => {
        if (!input || input.trim().length === 0) {
          return 'Please enter a valid path';
        }
        return true;
      }
    }
  ]);

  // Install selected versions
  const installAll = selectedVersions.includes('ALL');
  const versionsToInstall = installAll ? versions : selectedVersions.filter((v: string) => v !== 'ALL');

  console.log(chalk.cyan(`\nInstalling ${versionsToInstall.length} version(s)...\n`));

  for (const version of versionsToInstall) {
    const versionInstallPath = installAll
      ? path.join(installPath, version)
      : installPath;

    try {
      await installerManager.installProject(projectName, version, versionInstallPath);
    } catch (error) {
      console.error(chalk.red(`✗ Failed to install ${projectName} ${version}:`), error);
    }
  }

  console.log(chalk.green('\n✓ Installation complete!\n'));
}
