import { Command } from 'commander';
import { 
  fetchDirectoryContents, 
  fetchFileContent, 
  downloadFile, 
  UpdateVersion 
} from '../../utils/github';
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

// Helper function to compare semantic versions
function compareVersions(a: string, b: string): number {
  const parseVersion = (version: string) => {
    const parts = version.replace('v', '').split('.').map(Number);
    return { major: parts[0] || 0, minor: parts[1] || 0, patch: parts[2] || 0 };
  };
  
  const versionA = parseVersion(a);
  const versionB = parseVersion(b);
  
  if (versionA.major !== versionB.major) {
    return versionA.major - versionB.major;
  }
  if (versionA.minor !== versionB.minor) {
    return versionA.minor - versionB.minor;
  }
  if (versionA.patch !== versionB.patch) {
    return versionA.patch - versionB.patch;
  }
  return 0;
}

export async function selfUpdateAction() {
  console.log('🔄 Checking for updates from ZPM repository...');
  
  try {
    // Fetch directory contents from ZPM-updates folder
    console.log('📁 Fetching available versions from ZPM repository...');
    const updates = await fetchDirectoryContents('ZPM-updates');
    
    // Filter directories that match version pattern (v1.0.2, v1.0.3, etc.)
    const versionDirs = updates.filter(item => 
      item.type === 'dir' && /^v\d+\.\d+\.\d+$/.test(item.name)
    );
    
    if (versionDirs.length === 0) {
      console.log('❌ No versions found in ZPM-updates folder');
      console.log('💡 Suggestion: Ensure the ZPM-updates folder exists and contains version subdirectories (e.g., v1.0.3)');
      return;
    }
    
    // Parse versions and find the latest
    const versions: UpdateVersion[] = versionDirs.map(dir => ({
      version: dir.name,
      path: `ZPM-updates/${dir.name}`,
      downloadUrl: '' // Will be constructed as needed
    }));
    
    // Sort versions to find the latest
    versions.sort((a, b) => compareVersions(b.version, a.version));
    const latestVersion = versions[0];
    
    console.log(`📦 Latest available version: ${latestVersion.version}`);
    
    // Get current version from package.json
    let currentVersion = '1.0.3';
    try {
      const pkgPath = path.join(__dirname, '..', '..', '..', 'package.json');
      if (fs.existsSync(pkgPath)) {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
        currentVersion = pkg.version;
      }
    } catch (e) {
      console.warn('⚠️ Could not read current version from package.json, using default.');
    }
    
    console.log(`🔍 Current version: v${currentVersion}`);
    
    if (compareVersions(latestVersion.version, `v${currentVersion}`) <= 0) {
      console.log('✅ You are already running the latest version!');
      return;
    }
    
    console.log(`🚀 Updating from v${currentVersion} to ${latestVersion.version}...`);
    
    // Fetch contents of the latest version directory
    const versionContents = await fetchDirectoryContents(latestVersion.path);
    
    // Download package.json first
    const packageJsonFile = versionContents.find(item => item.name === 'package.json');
    if (!packageJsonFile) {
      throw new Error('package.json not found in version directory');
    }
    
    console.log('📋 Downloading package.json...');
    const packageJsonContent = await fetchFileContent(`${latestVersion.path}/package.json`);
    
    // Download dist folder contents
    const distDir = versionContents.find(item => item.name === 'dist' && item.type === 'dir');
    if (!distDir) {
      throw new Error('dist directory not found in version directory');
    }
    
    console.log('📦 Downloading dist files...');
    const distContents = await fetchDirectoryContents(`${latestVersion.path}/dist`);
    
    // Get zpm installation directory
    const zpmBinPath = process.argv[1]; // Path to the running zpm binary
    const zpmDir = path.dirname(zpmBinPath);
    const zpmParentDir = path.dirname(zpmDir);
    
    console.log(`📍 ZPM installation directory: ${zpmParentDir}`);
    
    // Create backup of current installation
    const backupDir = path.join(zpmParentDir, 'zpm-backup');
    if (fs.existsSync(backupDir)) {
      fs.rmSync(backupDir, { recursive: true });
    }
    
    console.log('💾 Creating backup...');
    // Copy current dist folder to backup
    const currentDistDir = path.join(zpmDir, 'dist');
    if (fs.existsSync(currentDistDir)) {
      copyDirectory(currentDistDir, backupDir);
    }
    
    // Update the files
    console.log('🔧 Installing new version...');
    
    // Clear current dist directory
    if (fs.existsSync(currentDistDir)) {
      fs.rmSync(currentDistDir, { recursive: true });
    }
    
    // Download all dist files
    for (const file of distContents) {
      if (file.type === 'file') {
        const filePath = path.join(zpmDir, 'dist', file.name);
        console.log(`⬇️ Downloading ${file.name}...`);
        await downloadFile(file.download_url!, filePath);
      } else if (file.type === 'dir') {
        // Handle subdirectories recursively
        const subdirContents = await fetchDirectoryContents(`${latestVersion.path}/dist/${file.name}`);
        for (const subfile of subdirContents) {
          if (subfile.type === 'file') {
            const subfilePath = path.join(zpmDir, 'dist', file.name, subfile.name);
            console.log(`⬇️ Downloading ${file.name}/${subfile.name}...`);
            await downloadFile(subfile.download_url!, subfilePath);
          }
        }
      }
    }
    
    // Update package.json in the installation directory if it exists
    const installPackageJson = path.join(zpmDir, 'package.json');
    if (fs.existsSync(installPackageJson)) {
      fs.writeFileSync(installPackageJson, packageJsonContent);
    }
    
    // Ensure execute permissions are set
    const newBinPath = path.join(zpmDir, 'dist', 'cli', 'index.js');
    if (fs.existsSync(newBinPath)) {
      try {
        execSync(`chmod +x "${newBinPath}"`);
        console.log('✅ Set execute permissions on new binary');
      } catch (error) {
        console.warn('⚠️ Could not set execute permissions:', error);
      }
    }
    
    console.log('🎉 Update completed successfully!');
    console.log(`✅ Updated from v${currentVersion} to ${latestVersion.version}`);
    console.log('💡 Restart your terminal or run "source ~/.bashrc" to use the updated version');
    
  } catch (error) {
    console.error('❌ Update failed:', error);
    console.error('Please check your internet connection and try again.');
    process.exit(1);
  }
}

const selfUpdateCommand = new Command('self-update')
  .description('Update zpm to the latest version from the official ZPM repository')
  .action(selfUpdateAction);

// Helper function to copy directory recursively
function copyDirectory(src: string, dest: string): void {
  if (!fs.existsSync(src)) {
    return;
  }
  
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  const items = fs.readdirSync(src);
  
  for (const item of items) {
    const srcPath = path.join(src, item);
    const destPath = path.join(dest, item);
    
    const stat = fs.statSync(srcPath);
    
    if (stat.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

export default selfUpdateCommand;
