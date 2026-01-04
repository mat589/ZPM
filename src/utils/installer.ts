import * as fs from 'fs-extra';
import * as path from 'path';
import { githubManager } from './github';
import { configManager } from './config';
import { InstalledProject } from '../types';

export class InstallerManager {
  async installProject(
    projectName: string,
    version: string,
    installPath: string
  ): Promise<void> {
    await fs.ensureDir(installPath);
    const remotePath = `projects/${projectName}/${version}`;

    console.log(`\nDownloading ${projectName} ${version}...`);
    await githubManager.downloadDirectory(remotePath, installPath, (file) => {
      console.log(`  Downloaded: ${file}`);
    });

    console.log(`\n✓ Installed ${projectName} ${version} to ${installPath}`);

    await configManager.addInstalledProject({
      name: projectName,
      version,
      path: installPath,
      installedAt: new Date().toISOString()
    });
  }

  async installAllVersions(
    projectName: string,
    installPath: string
  ): Promise<void> {
    const versions = await githubManager.getProjectVersions(projectName);

    for (const version of versions) {
      const versionPath = path.join(installPath, version);
      await this.installProject(projectName, version, versionPath);
    }
  }

  async uninstallProject(
    projectName: string,
    version?: string
  ): Promise<void> {
    const installedProjects = await configManager.getInstalledProjects(projectName);

    if (installedProjects.length === 0) {
      console.log(`No installed version of ${projectName} found.`);
      return;
    }

    for (const project of installedProjects) {
      if (version && project.version !== version) {
        continue;
      }

      try {
        await fs.remove(project.path);
        await configManager.removeInstalledProject(project.name, project.version);
        console.log(`✓ Uninstalled ${project.name} ${project.version} from ${project.path}`);
      } catch (error) {
        console.error(`✗ Failed to uninstall ${project.name} ${project.version}:`, error);
      }
    }
  }

  async updateProject(
    projectName: string,
    version?: string
  ): Promise<void> {
    const installedProjects = await configManager.getInstalledProjects(projectName);

    if (installedProjects.length === 0) {
      console.log(`No installed version of ${projectName} found.`);
      return;
    }

    const availableVersions = await githubManager.getProjectVersions(projectName);

    for (const installed of installedProjects) {
      if (version && installed.version !== version) {
        continue;
      }

      const currentIndex = availableVersions.indexOf(installed.version);
      const latestVersion = availableVersions[availableVersions.length - 1];

      if (currentIndex === availableVersions.length - 1) {
        console.log(`${installed.name} ${installed.version} is already up to date.`);
        continue;
      }

      console.log(`\nUpdating ${installed.name} from ${installed.version} to ${latestVersion}...`);
      await this.installProject(projectName, latestVersion, installed.path);
    }
  }

  async checkForUpdates(): Promise<void> {
    const installedProjects = await configManager.getInstalledProjects();
    const projectsWithUpdates: Array<{
      project: InstalledProject;
      availableVersions: string[];
      latestVersion: string;
    }> = [];

    for (const installed of installedProjects) {
      try {
        const availableVersions = await githubManager.getProjectVersions(installed.name);
        const latestVersion = availableVersions[availableVersions.length - 1];

        if (availableVersions.indexOf(installed.version) < availableVersions.length - 1) {
          projectsWithUpdates.push({
            project: installed,
            availableVersions,
            latestVersion
          });
        }
      } catch (error) {
        console.error(`Error checking updates for ${installed.name}:`, error);
      }
    }

    if (projectsWithUpdates.length === 0) {
      console.log('\n✓ All projects are up to date!');
    } else {
      console.log('\nAvailable updates:');
      for (const update of projectsWithUpdates) {
        console.log(
          `  ${update.project.name}: ${update.project.version} → ${update.latestVersion}`
        );
      }
    }
  }

  async isProjectInstalled(projectName: string): Promise<boolean> {
    const installed = await configManager.getInstalledProjects(projectName);
    return installed.length > 0;
  }

  async getInstalledProjectInfo(
    projectName: string
  ): Promise<InstalledProject[]> {
    return configManager.getInstalledProjects(projectName);
  }
}

export const installerManager = new InstallerManager();
