import { Octokit } from 'octokit';
import * as fs from 'fs-extra';
import * as path from 'path';
import { configManager } from './config';
import { GitHubFile, ProjectInfo } from '../types';

export class GitHubManager {
  private octokit: Octokit | null = null;

  private async getOctokit(): Promise<Octokit> {
    if (!this.octokit) {
      const token = await configManager.getGithubToken();
      if (!token) {
        throw new Error('GitHub token not configured. Please run zpm setup.');
      }
      this.octokit = new Octokit({
        auth: token
      });
    }
    return this.octokit;
  }

  async getRepository(): Promise<{ owner: string; repo: string }> {
    const repo = await configManager.getRepository();
    if (!repo) {
      throw new Error('Repository not configured. Please run zpm setup.');
    }
    return repo;
  }

  async listDirectory(dirPath: string): Promise<GitHubFile[]> {
    const octokit = await this.getOctokit();
    const { owner, repo } = await this.getRepository();

    try {
      const response = await octokit.request('GET /repos/{owner}/{repo}/contents/{path}', {
        owner,
        repo,
        path: dirPath,
        ref: 'main'
      });

      if (Array.isArray(response.data)) {
        return response.data.map((item) => ({
          name: item.name,
          path: item.path,
          type: item.type === 'dir' ? 'dir' : 'file',
          sha: item.sha,
          size: item.size
        }));
      }

      return [];
    } catch (error: any) {
      if (error.status === 404) {
        return [];
      }
      throw new Error(`Failed to list directory: ${error.message}`);
    }
  }

  async getProjects(): Promise<string[]> {
    try {
      const files = await this.listDirectory('projects');
      return files
        .filter((file) => file.type === 'dir')
        .map((file) => file.name);
    } catch (error) {
      console.error('Error fetching projects:', error);
      return [];
    }
  }

  async getProjectVersions(projectName: string): Promise<string[]> {
    try {
      const files = await this.listDirectory(`projects/${projectName}`);
      return files
        .filter((file) => file.type === 'dir')
        .map((file) => file.name);
    } catch (error) {
      console.error(`Error fetching versions for ${projectName}:`, error);
      return [];
    }
  }

  async getProjectInfo(projectName: string): Promise<ProjectInfo> {
    const versions = await this.getProjectVersions(projectName);
    return {
      name: projectName,
      versions
    };
  }

  async downloadFile(filePath: string): Promise<string> {
    const octokit = await this.getOctokit();
    const { owner, repo } = await this.getRepository();

    try {
      const response = await octokit.request('GET /repos/{owner}/{repo}/contents/{path}', {
        owner,
        repo,
        path: filePath,
        ref: 'main'
      });

      const data = response.data as any;
      if (data.type === 'file' && 'content' in data) {
        return Buffer.from(data.content, 'base64').toString('utf-8');
      }

      throw new Error('Not a file');
    } catch (error: any) {
      throw new Error(`Failed to download file: ${error.message}`);
    }
  }

  async downloadDirectory(
    remotePath: string,
    localPath: string,
    onProgress?: (file: string) => void
  ): Promise<void> {
    await fs.ensureDir(localPath);
    const files = await this.listDirectory(remotePath);

    for (const file of files) {
      const localFilePath = path.join(localPath, file.name);

      if (file.type === 'dir') {
        await this.downloadDirectory(file.path, localFilePath, onProgress);
      } else {
        const content = await this.downloadFile(file.path);
        await fs.writeFile(localFilePath, content);
        if (onProgress) {
          onProgress(file.name);
        }
      }
    }
  }

  async createFile(
    filePath: string,
    content: string,
    message: string
  ): Promise<void> {
    const octokit = await this.getOctokit();
    const { owner, repo } = await this.getRepository();

    try {
      await octokit.request('PUT /repos/{owner}/{repo}/contents/{path}', {
        owner,
        repo,
        path: filePath,
        message,
        content: Buffer.from(content).toString('base64')
      });
    } catch (error: any) {
      throw new Error(`Failed to create file: ${error.message}`);
    }
  }

  async createDirectory(dirPath: string): Promise<void> {
    const octokit = await this.getOctokit();
    const { owner, repo } = await this.getRepository();

    try {
      await octokit.request('PUT /repos/{owner}/{repo}/contents/{path}', {
        owner,
        repo,
        path: dirPath,
        message: `Create directory ${dirPath}`,
        content: Buffer.from('').toString('base64')
      });
    } catch (error: any) {
      if (error.status !== 409 && error.status !== 422) {
        throw new Error(`Failed to create directory: ${error.message}`);
      }
    }
  }

  async uploadDirectory(
    localPath: string,
    remotePath: string,
    onProgress?: (file: string) => void
  ): Promise<void> {
    const files = await fs.readdir(localPath);

    for (const file of files) {
      const localFilePath = path.join(localPath, file);
      const remoteFilePath = path.posix.join(remotePath, file);
      const stat = await fs.stat(localFilePath);

      if (stat.isDirectory()) {
        await this.uploadDirectory(localFilePath, remoteFilePath, onProgress);
      } else {
        const content = await fs.readFile(localFilePath, 'utf-8');
        await this.createFile(remoteFilePath, content, `Upload ${file}`);
        if (onProgress) {
          onProgress(file);
        }
      }
    }
  }

  async searchProjects(query: string): Promise<ProjectInfo[]> {
    const projects = await this.getProjects();
    const lowerQuery = query.toLowerCase();

    const matchingProjects = projects.filter((project) =>
      project.toLowerCase().includes(lowerQuery)
    );

    const projectInfos: ProjectInfo[] = [];
    for (const project of matchingProjects) {
      projectInfos.push(await this.getProjectInfo(project));
    }

    return projectInfos;
  }

  async directoryExists(dirPath: string): Promise<boolean> {
    try {
      const files = await this.listDirectory(dirPath);
      return true;
    } catch (error) {
      return false;
    }
  }

  async fileExists(filePath: string): Promise<boolean> {
    try {
      await this.downloadFile(filePath);
      return true;
    } catch (error) {
      return false;
    }
  }
}

export const githubManager = new GitHubManager();
