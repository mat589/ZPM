import inquirer from 'inquirer';
import chalk from 'chalk';
import path from 'path';
import { projectManager } from '../../utils/project';
import { githubManager } from '../../utils/github';
import { VersionManager } from '../../utils/version';

export async function uploadCommand(): Promise<void> {
  console.log(chalk.cyan('\n📤 Upload Project to GitHub\n'));

  // Prompt for local project path
  const { localPath } = await inquirer.prompt([
    {
      type: 'input',
      name: 'localPath',
      message: 'Enter local project path:',
      default: process.cwd(),
      validate: async (input: string) => {
        if (!input || input.trim().length === 0) {
          return 'Please enter a valid path';
        }

        const isValid = await projectManager.validateLocalProject(input);
        if (!isValid) {
          return 'Path must contain valid version directories (e.g., v1, v2, v1.0.0, v2.5, etc.)';
        }

        return true;
      }
    }
  ]);

  // Detect version directories
  console.log(chalk.cyan('\nDetecting version directories...\n'));
  const localVersions = await projectManager.detectLocalProjectVersions(localPath);

  if (localVersions.length === 0) {
    console.log(chalk.yellow('No valid version directories found.'));
    console.log(chalk.gray('Make sure your project has version folders like v1, v2, v1.0.0, v2.5, etc.'));
    console.log(chalk.gray('Valid patterns: v1, v2, v1.0, v2.5, v1.0.0, v2.5.1\n'));
    return;
  }

  console.log(chalk.gray(`Found ${localVersions.length} version(s):`));
  localVersions.forEach((v) => {
    const versionNumber = VersionManager.extractVersionNumber(v);
    console.log(`  - ${v} (${versionNumber})`);
  });

  // Prompt for project name
  const defaultName = await projectManager.getProjectNameFromPath(localPath);
  const { projectName } = await inquirer.prompt([
    {
      type: 'input',
      name: 'projectName',
      message: 'Project name:',
      default: defaultName,
      validate: (input: string) => {
        if (!input || input.trim().length === 0) {
          return 'Please enter a project name';
        }
        return true;
      }
    }
  ]);

  // Check if project exists
  const projectExists = await projectManager.projectExists(projectName);

  if (projectExists) {
    console.log(chalk.yellow(`\nProject "${projectName}" already exists in the repository.`));

    const remoteVersions = await projectManager.getProjectVersions(projectName);
    const newVersions = await projectManager.getNewVersionsToUpload(localPath, projectName);

    if (newVersions.length === 0) {
      console.log(chalk.red('\n✗ Upload denied: No new versions to upload.'));
      console.log(chalk.gray('The project already has all the versions you are trying to upload.\n'));
      return;
    }

    console.log(chalk.cyan(`\nNew versions to upload (${newVersions.length}):`));
    newVersions.forEach((v) => console.log(`  - ${v}`));

    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: 'Continue with uploading only new versions?',
        default: true
      }
    ]);

    if (!confirm) {
      console.log(chalk.yellow('\nUpload cancelled.\n'));
      return;
    }

    // Upload only new versions
    console.log(chalk.cyan('\nUploading new versions...\n'));
    for (const version of newVersions) {
      const versionLocalPath = path.join(localPath, version);
      const versionRemotePath = `projects/${projectName}/${version}`;

      try {
        await githubManager.uploadDirectory(
          versionLocalPath,
          versionRemotePath,
          (file) => {
            console.log(chalk.gray(`  Uploaded: ${file}`));
          }
        );
        console.log(chalk.green(`  ✓ Uploaded ${version}`));
      } catch (error) {
        console.error(chalk.red(`  ✗ Failed to upload ${version}:`), error);
      }
    }

    console.log(chalk.green('\n✓ New versions uploaded successfully!\n'));
  } else {
    // Upload all versions (new project)
    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: `Create new project "${projectName}" with all versions?`,
        default: true
      }
    ]);

    if (!confirm) {
      console.log(chalk.yellow('\nUpload cancelled.\n'));
      return;
    }

    console.log(chalk.cyan('\nUploading project...\n'));

    for (const version of localVersions) {
      const versionLocalPath = path.join(localPath, version);
      const versionRemotePath = `projects/${projectName}/${version}`;

      try {
        await githubManager.uploadDirectory(
          versionLocalPath,
          versionRemotePath,
          (file) => {
            console.log(chalk.gray(`  Uploaded: ${file}`));
          }
        );
        console.log(chalk.green(`  ✓ Uploaded ${version}`));
      } catch (error) {
        console.error(chalk.red(`  ✗ Failed to upload ${version}:`), error);
      }
    }

    console.log(chalk.green('\n✓ Project uploaded successfully!\n'));
  }
}
