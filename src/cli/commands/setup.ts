import inquirer from 'inquirer';
import chalk from 'chalk';
import { configManager } from '../../utils/config';
import { AuthManager } from '../../utils/auth';

export async function setupCommand(): Promise<void> {
  console.log(chalk.cyan('\n🚀 Welcome to ZPM Setup!\n'));

  // Prompt for GitHub token
  const { githubToken } = await inquirer.prompt([
    {
      type: 'password',
      name: 'githubToken',
      message: 'Enter your GitHub access token:',
      mask: '*',
      validate: (input: string) => {
        if (!input || input.length < 10) {
          return 'Please enter a valid GitHub token';
        }
        return true;
      }
    }
  ]);

  await configManager.setGithubToken(githubToken);

  // Prompt for repository
  const { repository } = await inquirer.prompt([
    {
      type: 'input',
      name: 'repository',
      message: 'Enter GitHub repository (format: owner/repo):',
      validate: (input: string) => {
        const parts = input.split('/');
        if (parts.length !== 2 || !parts[0] || !parts[1]) {
          return 'Please enter in format: owner/repo';
        }
        return true;
      }
    }
  ]);

  const [owner, repo] = repository.split('/');
  await configManager.setRepository(owner, repo);

  // Prompt for password
  const { password } = await inquirer.prompt([
    {
      type: 'password',
      name: 'password',
      message: 'Set your ZPM password:',
      mask: '*',
      validate: (input: string) => {
        if (!input || input.length < 6) {
          return 'Password must be at least 6 characters';
        }
        return true;
      }
    }
  ]);

  await AuthManager.setPassword(password);

  console.log(chalk.green('\n✓ Setup complete! ZPM is ready to use.\n'));
}
