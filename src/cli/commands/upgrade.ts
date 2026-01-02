import { updateCommand } from './update';

export async function upgradeCommand(projectName?: string): Promise<void> {
  // Upgrade is an alias for update
  await updateCommand(projectName);
}
