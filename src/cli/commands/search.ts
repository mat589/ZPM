import chalk from 'chalk';
import { projectManager } from '../../utils/project';

export async function searchCommand(query: string): Promise<void> {
  if (!query || query.trim().length === 0) {
    console.log(chalk.red('✗ Please provide a search query.'));
    console.log(chalk.gray('Usage: zpm search <query>\n'));
    return;
  }

  console.log(chalk.cyan(`\n🔍 Searching for "${query}":\n`));

  const results = await projectManager.searchProjects(query);

  if (results.length === 0) {
    console.log(chalk.yellow(`No projects found matching "${query}".\n`));
    return;
  }

  console.log(chalk.gray(`Found ${results.length} project(s):\n`));

  for (const project of results) {
    console.log(chalk.white(`  📦 ${project.name}`));
    console.log(chalk.gray(`     Versions: ${project.versions.join(', ') || 'None'}`));
    console.log(chalk.gray(`     Count: ${project.versions.length} version(s)\n`));
  }
}
