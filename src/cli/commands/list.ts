import chalk from 'chalk';
import { projectManager } from '../../utils/project';

export async function listCommand(projectName?: string): Promise<void> {
  if (projectName) {
    // List versions for a specific project
    console.log(chalk.cyan(`\n📦 Versions for ${projectName}:\n`));

    const versions = await projectManager.getProjectVersions(projectName);

    if (versions.length === 0) {
      console.log(chalk.yellow(`No versions found for project "${projectName}".`));
      return;
    }

    console.log(versions.map((v, i) => `  ${i + 1}. ${v}`).join('\n'));
    console.log(chalk.gray(`\n  Total: ${versions.length} version(s)\n`));
  } else {
    // List all projects
    console.log(chalk.cyan('\n📚 Available Projects:\n'));

    const projects = await projectManager.getAllProjects();

    if (projects.length === 0) {
      console.log(chalk.yellow('No projects found in the repository.'));
      console.log(chalk.gray('Use "zpm upload" to add your first project.\n'));
      return;
    }

    console.log(projects.map((p, i) => `  ${i + 1}. ${p}`).join('\n'));
    console.log(chalk.gray(`\n  Total: ${projects.length} project(s)\n`));
    console.log(chalk.gray('Use "zpm list <project-name>" to view versions.\n'));
  }
}
