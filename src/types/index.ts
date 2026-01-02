export interface ZpmConfig {
  githubToken: string;
  passwordHash: string;
  installedProjects: InstalledProject[];
  repository?: {
    owner: string;
    repo: string;
  };
}

export interface InstalledProject {
  name: string;
  version: string;
  path: string;
  installedAt: string;
}

export interface GitHubFile {
  name: string;
  path: string;
  type: 'file' | 'dir';
  sha: string;
  size?: number;
}

export interface ProjectInfo {
  name: string;
  versions: string[];
}

export interface VersionInfo {
  version: string;
  path: string;
}

export interface InstallOptions {
  project: string;
  version?: string;
  installPath: string;
}

export interface UploadOptions {
  localPath: string;
  projectName?: string;
}
