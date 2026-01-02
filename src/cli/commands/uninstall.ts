import inquirer from 'inquirer';
import chalk from 'chalk';
import { installerManager } from '../../utils/installer';
import { configManager } from '../../utils/config';

export async function uninstallCommand(projectName: string): Promise<void> {
  console.log(chalk.cyan(`\n🗑️  Uninstalling ${projectName}...\n`));

  // Get installed versions
  const installedProjects = await configManager.getInstalledProjects(projectName);

  if (installedProjects.length === 0) {
    console.log(chalk.yellow(`No installed version of "${projectName}" found.`));
    console.log(chalk.gray('Use "zpm install <project>" to install a project.\n'));
    return;
  }

  console.log(chalk.gray('Installed version(s):'));
  installedProjects.forEach((p) => {
    console.log(`  - ${p.version} (${p.path})`);
  });

  // Let user select version(s) to uninstall
  const { selectedVersions } = await inquirer.prompt([
    {
      type: 'checkbox',
      name: 'selectedVersions',
      message: 'Select version(s) to uninstall:',
      choices: [
        new inquirer.Separator(''),
        { name: 'Uninstall all versions', value: 'ALL' },
        new inquirer.Separator(''),
        ...installedProjects.map((p) => ({ name: `${p.version} (${p.path})`, value: p.version })),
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

  const uninstallAll = selectedVersions.includes('ALL');
  const versionsToUninstall = uninstallAll
    ? installedProjects.map((p) => p.version)
    : selectedVersions.filter((v: string) => v !== 'ALL');

  // Confirm uninstallation
  const { confirm } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'confirm',
      message: `Are you sure you want to uninstall ${versionsToUninstall.length} version(s)?`,
      default: false
    }
  ]);

  if (!confirm) {
    console.log(chalk.yellow('\nUninstallation cancelled.\n'));
    return;
  }

  console.log(chalk.cyan('\nUninstalling...\n'));

  for (const version of versionsToUninstall) {
    try {
      await installerManager.uninstallProject(projectName, version);
    } catch (error) {
      console.error(chalk.red(`✗ Failed to uninstall ${version}:`), error);
    }
  }

  console.log(chalk.green('\n✓ Uninstallation complete!\n'));
}
