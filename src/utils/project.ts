import * as fs from 'fs-extra';
import * as path from 'path';
import { githubManager } from './github';
import { VersionManager } from './version';
import { ProjectInfo } from '../types';

export class ProjectManager {
  async getAllProjects(): Promise<string[]> {
    return githubManager.getProjects();
  }

  async searchProjects(query: string): Promise<ProjectInfo[]> {
    return githubManager.searchProjects(query);
  }

  async getProjectVersions(projectName: string): Promise<string[]> {
    const versions = await githubManager.getProjectVersions(projectName);
    return VersionManager.sortVersions(versions);
  }

  async getProjectInfo(projectName: string): Promise<ProjectInfo> {
    const versions = await this.getProjectVersions(projectName);
    return {
      name: projectName,
      versions
    };
  }

  async projectExists(projectName: string): Promise<boolean> {
    const projects = await this.getAllProjects();
    return projects.includes(projectName);
  }

  async detectLocalProjectVersions(localPath: string): Promise<string[]> {
    return VersionManager.detectLocalVersionDirectories(localPath);
  }

  async getNewVersionsToUpload(
    localPath: string,
    projectName: string
  ): Promise<string[]> {
    const localVersions = await this.detectLocalProjectVersions(localPath);

    if (!(await this.projectExists(projectName))) {
      return localVersions;
    }

    const remoteVersions = await this.getProjectVersions(projectName);
    return VersionManager.getNewVersions(localVersions, remoteVersions);
  }

  async validateLocalProject(localPath: string): Promise<boolean> {
    try {
      const exists = await fs.pathExists(localPath);
      if (!exists) {
        return false;
      }

      const stat = await fs.stat(localPath);
      if (!stat.isDirectory()) {
        return false;
      }

      const versions = await this.detectLocalProjectVersions(localPath);
      return versions.length > 0;
    } catch (error) {
      return false;
    }
  }

  async getProjectNameFromPath(localPath: string): Promise<string> {
    return path.basename(localPath);
  }

  async formatProjectList(projects: string[]): Promise<string> {
    if (projects.length === 0) {
      return 'No projects found.';
    }

    return projects.map((p, i) => `${i + 1}. ${p}`).join('\n');
  }

  async formatVersionList(versions: string[]): Promise<string> {
    if (versions.length === 0) {
      return 'No versions found.';
    }

    return versions.map((v, i) => `${i + 1}. ${v}`).join('\n');
  }
}

export const projectManager = new ProjectManager();
