import { Octokit } from 'octokit';
import * as fs from 'fs-extra';
import * as path from 'path';
import { configManager } from './config';
import { GitHubFile, ProjectInfo } from '../types';

// Hardcoded ZPM repository information for self-updates
export const ZPM_REPO_OWNER = 'mat589'; 
export const ZPM_REPO_NAME = 'ZPM'; 

export interface GitHubContentResponse {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  html_url: string;
  git_url: string;
  download_url: string | null;
  type: string;
  content?: string;
  encoding?: string;
}

export interface UpdateVersion {
  version: string;
  path: string;
  downloadUrl: string;
}

interface GitHubItem {
  type: 'dir' | 'file';
  name: string;
  [key: string]: any;
}

// Get fetch function - use global fetch in Node.js 18+ or fallback to node-fetch
function getFetchFn() {
  if (typeof globalThis.fetch === 'function') {
    return globalThis.fetch;
  }
  
  try {
    // Dynamic import for node-fetch
    const nodeFetch = require('node-fetch');
    return nodeFetch.default || nodeFetch;
  } catch (error) {
    console.error('Node.js fetch not available and node-fetch not installed');
    throw new Error('Fetch API not available. Please upgrade to Node.js 18+ or install node-fetch.');
  }
}

// Fetch directory contents from ZPM repository (used for self-update)
export async function fetchDirectoryContents(path: string): Promise<GitHubContentResponse[]> {
  const url = `https://api.github.com/repos/${ZPM_REPO_OWNER}/${ZPM_REPO_NAME}/contents/${path}?ref=main`;
  console.log(`🔍 Calling GitHub API: ${url}`);
  const fetchFn = getFetchFn();
  
  try {
    const response = await fetchFn(url);
    
    if (response.status === 404) {
      console.warn(`⚠️ Path not found in repository: ${path} (404)`);
      return [];
    }
    
    if (!response.ok) {
      throw new Error(`GitHub API request failed: ${response.status} ${response.statusText}\nURL: ${url}`);
    }
    
    const data = await response.json();
    return data as GitHubContentResponse[];
  } catch (error) {
    console.error(`❌ Error fetching directory contents from ${url}:`, error);
    throw error;
  }
}

// Fetch file content from ZPM repository (used for self-update)
export async function fetchFileContent(path: string): Promise<string> {
  const url = `https://api.github.com/repos/${ZPM_REPO_OWNER}/${ZPM_REPO_NAME}/contents/${path}?ref=main`;
  console.log(`🔍 Calling GitHub API: ${url}`);
  const fetchFn = getFetchFn();
  
  try {
    const response = await fetchFn(url);
    
    if (!response.ok) {
      throw new Error(`GitHub API request failed: ${response.status} ${response.statusText}\nURL: ${url}`);
    }
    
    const data = await response.json() as GitHubContentResponse;
    
    if (!data.content) {
      throw new Error(`No content found in file response for ${path}`);
    }
    
    // Decode base64 content
    return Buffer.from(data.content, 'base64').toString('utf-8');
  } catch (error) {
    console.error(`❌ Error fetching file content from ${url}:`, error);
    throw error;
  }
}

// Download file from URL and save to path (used for self-update)
export async function downloadFile(url: string, filePath: string): Promise<void> {
  const fetchFn = getFetchFn();
  
  try {
    const response = await fetchFn(url);
    
    if (!response.ok) {
      throw new Error(`Download failed: ${response.status} ${response.statusText}`);
    }
    
    const content = await response.text();
    
    // Ensure directory exists
    const dir = path.dirname(filePath);
    await fs.ensureDir(dir);
    
    await fs.writeFile(filePath, content);
  } catch (error) {
    console.error('Error downloading file:', error);
    throw error;
  }
}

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
        return response.data.map((item: any) => ({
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

  async downloadFileFromRepo(filePath: string): Promise<string> {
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
        const content = await this.downloadFileFromRepo(file.path);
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
      return files.length > 0;
    } catch (error) {
      return false;
    }
  }

  async fileExists(filePath: string): Promise<boolean> {
    try {
      await this.downloadFileFromRepo(filePath);
      return true;
    } catch (error) {
      return false;
    }
  }

  async fetchDirectoryContents(path: string): Promise<any[]> {
    const octokit = await this.getOctokit();
    const { owner, repo } = await this.getRepository();

    try {
      const response = await octokit.rest.repos.getContent({
        owner: owner,
        repo: repo,
        path: path,
        ref: 'main'
      });
      
      if (!Array.isArray(response.data)) {
        return [];
      }
      
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch directory contents: ${error}`);
    }
  }

  async getLatestZpmVersion(): Promise<string | null> {
    try {
      const files = await this.fetchDirectoryContents('ZPM-updates');
      const versionDirs = files
        .filter((file: GitHubItem) => file.type === 'dir')
        .map((file: GitHubItem) => file.name);

      if (versionDirs.length === 0) {
        return null;
      }

      // Import here to avoid circular dependency
      const { VersionManager } = await import('./version');
      const sortedVersions = VersionManager.sortVersions(versionDirs);

      // Return the highest version
      return sortedVersions[sortedVersions.length - 1] || null;
    } catch (error) {
      return null;
    }
  }

  async downloadZpmPackage(version: string, localPath: string): Promise<void> {
    // This is used by an older update mechanism, we might want to keep it or update it
    const remotePath = `ZPM-updates/${version}`;
    await this.downloadDirectory(remotePath, localPath);
  }
}

export const githubManager = new GitHubManager();
