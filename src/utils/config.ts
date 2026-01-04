import * as fs from 'fs-extra';
import * as path from 'path';
import * as os from 'os';
import { ZpmConfig, InstalledProject } from '../types';

const CONFIG_DIR = path.join(os.homedir(), '.zpm');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

const DEFAULT_CONFIG: ZpmConfig = {
  githubToken: '',
  passwordHash: '',
  installedProjects: [],
  repository: undefined
};

export class ConfigManager {
  private configPath: string;
  private configDir: string;

  constructor() {
    this.configDir = CONFIG_DIR;
    this.configPath = CONFIG_FILE;
  }

  async ensureConfigDir(): Promise<void> {
    await fs.ensureDir(this.configDir);
  }

  async loadConfig(): Promise<ZpmConfig> {
    try {
      const exists = await fs.pathExists(this.configPath);
      if (!exists) {
        await this.saveConfig(DEFAULT_CONFIG);
        return DEFAULT_CONFIG;
      }

      const data = await fs.readJson(this.configPath);
      return { ...DEFAULT_CONFIG, ...data };
    } catch (error) {
      console.error('Error loading config:', error);
      return DEFAULT_CONFIG;
    }
  }

  async saveConfig(config: ZpmConfig): Promise<void> {
    await this.ensureConfigDir();
    await fs.writeJson(this.configPath, config, { spaces: 2 });
  }

  async getGithubToken(): Promise<string | null> {
    const config = await this.loadConfig();
    return config.githubToken || null;
  }

  async setGithubToken(token: string): Promise<void> {
    const config = await this.loadConfig();
    config.githubToken = token;
    await this.saveConfig(config);
  }

  async getPasswordHash(): Promise<string | null> {
    const config = await this.loadConfig();
    return config.passwordHash || null;
  }

  async setPasswordHash(hash: string): Promise<void> {
    const config = await this.loadConfig();
    config.passwordHash = hash;
    await this.saveConfig(config);
  }

  async addInstalledProject(project: InstalledProject): Promise<void> {
    const config = await this.loadConfig();
    const existingIndex = config.installedProjects.findIndex(
      (p) => p.name === project.name && p.version === project.version
    );

    if (existingIndex >= 0) {
      config.installedProjects[existingIndex] = project;
    } else {
      config.installedProjects.push(project);
    }

    await this.saveConfig(config);
  }

  async removeInstalledProject(projectName: string, version?: string): Promise<void> {
    const config = await this.loadConfig();
    config.installedProjects = config.installedProjects.filter((p) => {
      if (version) {
        return !(p.name === projectName && p.version === version);
      }
      return p.name !== projectName;
    });
    await this.saveConfig(config);
  }

  async getInstalledProjects(projectName?: string): Promise<InstalledProject[]> {
    const config = await this.loadConfig();
    if (projectName) {
      return config.installedProjects.filter((p) => p.name === projectName);
    }
    return config.installedProjects;
  }

  async setRepository(owner: string, repo: string): Promise<void> {
    const config = await this.loadConfig();
    config.repository = { owner, repo };
    await this.saveConfig(config);
  }

  async getRepository(): Promise<{ owner: string; repo: string } | undefined> {
    const config = await this.loadConfig();
    return config.repository;
  }

  async isConfigured(): Promise<boolean> {
    const config = await this.loadConfig();
    return !!(config.githubToken && config.passwordHash && config.repository);
  }
}

export const configManager = new ConfigManager();
