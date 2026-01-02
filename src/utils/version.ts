import * as semver from 'semver';
import * as fs from 'fs-extra';
import * as path from 'path';
import { VersionInfo } from '../types';

export class VersionManager {
  private static VERSION_PATTERN = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:[-+].*)?$/i;

  static normalizeVersion(version: string): string {
    let normalized = version.toLowerCase();

    if (!normalized.startsWith('v')) {
      normalized = 'v' + normalized;
    }

    return normalized;
  }

  static parseVersion(version: string): semver.SemVer | null {
    const normalized = this.normalizeVersion(version);
    const withoutV = normalized.replace(/^v/, '');

    try {
      return semver.parse(withoutV);
    } catch {
      return null;
    }
  }

  static sortVersions(versions: string[]): string[] {
    const validVersions: Array<{ version: string; semver: semver.SemVer }> = [];

    for (const version of versions) {
      const parsed = this.parseVersion(version);
      if (parsed) {
        validVersions.push({ version, semver: parsed });
      }
    }

    validVersions.sort((a, b) => semver.compare(a.semver, b.semver));

    return validVersions.map((v) => v.version);
  }

  static isVersionDirectory(dirName: string): boolean {
    return this.VERSION_PATTERN.test(dirName);
  }

  static async detectVersionDirectories(basePath: string): Promise<VersionInfo[]> {
    const entries = await fs.readdir(basePath);
    const versions: VersionInfo[] = [];

    for (const entry of entries) {
      const entryPath = path.join(basePath, entry);
      const stat = await fs.stat(entryPath);

      if (stat.isDirectory() && this.isVersionDirectory(entry)) {
        versions.push({
          version: this.normalizeVersion(entry),
          path: entryPath
        });
      }
    }

    const sortedVersions = this.sortVersions(versions.map((v) => v.version));
    const versionMap = new Map(versions.map((v) => [v.version, v]));

    return sortedVersions.map((version) => versionMap.get(version)!);
  }

  static async detectLocalVersionDirectories(localPath: string): Promise<string[]> {
    try {
      const versions = await this.detectVersionDirectories(localPath);
      return versions.map((v) => v.version);
    } catch (error) {
      console.error('Error detecting versions:', error);
      return [];
    }
  }

  static getNewVersions(
    localVersions: string[],
    remoteVersions: string[]
  ): string[] {
    const normalizedLocal = localVersions.map((v) => this.normalizeVersion(v));
    const normalizedRemote = remoteVersions.map((v) => this.normalizeVersion(v));

    return normalizedLocal.filter((v) => !normalizedRemote.includes(v));
  }

  static compareVersions(v1: string, v2: string): number {
    const parsed1 = this.parseVersion(v1);
    const parsed2 = this.parseVersion(v2);

    if (!parsed1 || !parsed2) {
      return v1.localeCompare(v2);
    }

    return semver.compare(parsed1, parsed2);
  }

  static getLatestVersion(versions: string[]): string | null {
    const sorted = this.sortVersions(versions);
    return sorted.length > 0 ? sorted[sorted.length - 1] : null;
  }
}

export const versionManager = new VersionManager();
