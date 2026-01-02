import * as crypto from 'crypto';
import { configManager } from './config';

const CORRECT_PASSWORD = 'matin123';

export class AuthManager {
  private static hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password).digest('hex');
  }

  static async verifyPassword(password: string): Promise<boolean> {
    const storedHash = await configManager.getPasswordHash();
    if (!storedHash) {
      return password === CORRECT_PASSWORD;
    }
    const inputHash = this.hashPassword(password);
    return inputHash === storedHash;
  }

  static async setPassword(password: string): Promise<void> {
    const hash = this.hashPassword(password);
    await configManager.setPasswordHash(hash);
  }

  static isPasswordSet(): Promise<boolean> {
    return configManager.getPasswordHash().then((hash) => !!hash);
  }
}

export class AuthRequiredError extends Error {
  constructor() {
    super('Authentication required. Please run zpm setup first.');
    this.name = 'AuthRequiredError';
  }
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid password. Access denied.');
    this.name = 'InvalidCredentialsError';
  }
}
