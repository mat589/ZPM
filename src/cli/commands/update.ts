import inquirer from 'inquirer';
import chalk from 'chalk';
import { projectManager } from '../../utils/project';
import { installerManager } from '../../utils/installer';
import { configManager } from '../../utils/config';

export async function updateCommand(projectName?: string): Promise<void> {
  if (projectName) {
    // Update specific project
    console.log(chalk.cyan(`\n🔄 Updating ${projectName}...\n`));

    // Check if project is installed
    const installedProjects = await configManager.getInstalledProjects(projectName);

    if (installedProjects.length === 0) {
      console.log(chalk.yellow(`"${projectName}" is not installed.`));
      console.log(chalk.gray('Use "zpm install <project>" to install it.\n'));
      return;
    }

    // Get available versions
    const exists = await projectManager.projectExists(projectName);
    if (!exists) {
      console.log(chalk.red(`✗ Project "${projectName}" not found in repository.\n`));
      return;
    }

    const availableVersions = await projectManager.getProjectVersions(projectName);

    // Show current versions and available updates
    console.log(chalk.gray('Installed version(s):'));
    const hasUpdates = [];
    for (const installed of installedProjects) {
      const currentIndex = availableVersions.indexOf(installed.version);
      const latestVersion = availableVersions[availableVersions.length - 1];

      if (currentIndex < availableVersions.length - 1) {
        console.log(chalk.yellow(`  - ${installed.version} → ${latestVersion}`));
        hasUpdates.push(installed);
      } else {
        console.log(chalk.green(`  - ${installed.version} (up to date)`));
      }
    }

    if (hasUpdates.length === 0) {
      console.log(chalk.green('\n✓ All versions are up to date!\n'));
      return;
    }

    // Let user select which installations to update
    const { selections } = await inquirer.prompt([
      {
        type: 'checkbox',
        name: 'selections',
        message: 'Select installation(s) to update:',
        choices: [
          new inquirer.Separator(''),
          { name: 'Update all', value: 'ALL' },
          new inquirer.Separator(''),
          ...hasUpdates.map((p) => ({ name: `${p.version} (${p.path})`, value: p.version })),
          new inquirer.Separator('')
        ],
        validate: (input: string[]) => {
          if (!input || input.length === 0) {
            return 'Please select at least one installation to update';
          }
          return true;
        }
      }
    ]);

    const updateAll = selections.includes('ALL');
    const versionsToUpdate = updateAll
      ? hasUpdates.map((p) => p.version)
      : selections.filter((v: string) => v !== 'ALL');

    console.log(chalk.cyan('\nUpdating...\n'));

    for (const version of versionsToUpdate) {
      try {
        await installerManager.updateProject(projectName, version);
      } catch (error) {
        console.error(chalk.red(`✗ Failed to update ${version}:`), error);
      }
    }

    console.log(chalk.green('\n✓ Update complete!\n'));
  } else {
    // Check all installed projects for updates
    console.log(chalk.cyan('\n🔄 Checking for updates...\n'));

    const installedProjects = await configManager.getInstalledProjects();
    const uniqueProjects = [...new Set(installedProjects.map((p) => p.name))];

    if (uniqueProjects.length === 0) {
      console.log(chalk.yellow('No projects installed.'));
      console.log(chalk.gray('Use "zpm install <project>" to install a project.\n'));
      return;
    }

    const projectsWithUpdates: Array<{
      name: string;
      current: string[];
      latest: string;
    }> = [];

    for (const project of uniqueProjects) {
      const projectInstalled = await configManager.getInstalledProjects(project);
      const exists = await projectManager.projectExists(project);

      if (!exists) {
        console.log(chalk.yellow(`⚠ ${project}: Not found in repository`));
        continue;
      }

      const availableVersions = await projectManager.getProjectVersions(project);
      const latestVersion = availableVersions[availableVersions.length - 1];

      for (const installed of projectInstalled) {
        if (availableVersions.indexOf(installed.version) < availableVersions.length - 1) {
          if (!projectsWithUpdates.find((p) => p.name === project)) {
            projectsWithUpdates.push({
              name: project,
              current: [],
              latest: latestVersion
            });
          }
          const entry = projectsWithUpdates.find((p) => p.name === project)!;
          if (!entry.current.includes(installed.version)) {
            entry.current.push(installed.version);
          }
        }
      }
    }

    if (projectsWithUpdates.length === 0) {
      console.log(chalk.green('✓ All projects are up to date!\n'));
    } else {
      console.log(chalk.yellow('Updates available:\n'));

      for (const project of projectsWithUpdates) {
        console.log(chalk.white(`  📦 ${project.name}`));
        console.log(
          chalk.gray(
            `     Current: ${project.current.join(', ')} → Latest: ${project.latest}`
          )
        );
        console.log('');
      }

      const { confirm } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'confirm',
          message: 'Update all projects?',
          default: true
        }
      ]);

      if (confirm) {
        for (const project of projectsWithUpdates) {
          console.log(chalk.cyan(`\nUpdating ${project.name}...`));
          try {
            await installerManager.updateProject(project.name);
          } catch (error) {
            console.error(chalk.red(`✗ Failed to update ${project.name}:`), error);
          }
        }

        console.log(chalk.green('\n✓ All updates complete!\n'));
      } else {
        console.log(chalk.yellow('\nUpdate cancelled.\n'));
      }
    }
  }
}

export async function checkSelfUpdate(): Promise<boolean> {
  try {
    const exists = await projectManager.projectExists('update');
    if (!exists) {
      return false;
    }

    const versions = await projectManager.getProjectVersions('update');
    return versions.length > 0;
  } catch (error) {
    return false;
  }
}
