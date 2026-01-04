# ZPM - The Zeus Project Manager

A full-featured CLI package manager with GitHub integration for managing versioned projects.

## Features

- 🚀 **Easy Project Management**: Install, upload, update, and uninstall projects with simple commands
- 🔐 **Secure Authentication**: Password-protected CLI with GitHub token integration
- 📦 **Version Control**: Support for semver-style versioning (v1, v2, v2.5, v1.0.0, etc.)
- 🔄 **GitHub Integration**: Read from/write to GitHub repositories for project storage
- 🎯 **Interactive CLI**: Arrow key selection, confirmation prompts, and colored output
- 📁 **Smart Upload Logic**: Handles new projects and existing projects with new versions intelligently
- 🆙 **Self-Update**: Built-in command to update ZPM to the latest version with rollback support

## Installation

### From npm (when published)

```bash
npm install -g zpm
```

### From source

```bash
# Clone the repository
git clone <repository-url>
cd zpm

# Install dependencies
npm install

# Build the project
npm run build

# Link globally (for development)
npm link
```

## Quick Start

### 0. Check for Updates (Optional)

If you already have ZPM installed, check for updates:

```bash
zpm self-update
```

This will:
- Check the latest version available in the repository
- Prompt you if an update is available
- Download and install the update with backup support

### 1. Initial Setup

First time users need to configure ZPM with GitHub credentials and set a password:

```bash
zpm setup
```

You will be prompted for:
- GitHub access token (with repo permissions)
- Repository in format `owner/repo`
- ZPM password (for authentication before commands)

### 2. List Available Projects

View all projects available in your GitHub repository:

```bash
zpm list
```

### 3. Search for Projects

Search projects by name:

```bash
zpm search <query>
```

Example:
```bash
zpm search react
```

### 4. Install a Project

Install a specific project with version selection:

```bash
zpm install <project-name>
```

You will be prompted to:
- Select version(s) to install (including "Install all versions" option)
- Choose installation path

### 5. Upload a Project

Upload a local project to GitHub:

```bash
zpm upload
```

Requirements:
- Local folder must contain version subdirectories (v1, v2, v1.0.0, etc.)
- New projects: all versions uploaded
- Existing projects: only new versions uploaded (prevents duplicates)

### 6. Update Projects

Check for updates for all installed projects:

```bash
zpm update
```

Update a specific project:

```bash
zpm update <project-name>
```

### 7. Uninstall a Project

Remove installed project(s):

```bash
zpm uninstall <project-name>
```

## Command Reference

### `zpm setup`

Initial configuration for ZPM. This command is **not** password-protected and must be run first.

**Prompts:**
- GitHub access token (masked)
- Repository (format: owner/repo)
- Password (masked, minimum 6 characters)

**Example:**
```bash
$ zpm setup

🚀 Welcome to ZPM Setup!

? Enter your GitHub access token: *****
? Enter GitHub repository (format: owner/repo): username/projects-repo
? Set your ZPM password: ******

✓ Setup complete! ZPM is ready to use.
```

### `zpm list [project-name]`

List all projects or versions of a specific project.

**Arguments:**
- `project-name` (optional): Name of project to show versions for

**Examples:**
```bash
# List all projects
$ zpm list

📚 Available Projects:

  1. project-alpha
  2. project-beta
  3. utils-library

  Total: 3 project(s)

  Use "zpm list <project-name>" to view versions.

# List versions of a specific project
$ zpm list project-alpha

📦 Versions for project-alpha:

  1. v1.0.0
  2. v1.1.0
  3. v2.0.0

  Total: 3 version(s)
```

### `zpm search <query>`

Search for projects by name.

**Arguments:**
- `query`: Search query string

**Examples:**
```bash
$ zpm search util

🔍 Searching for "util":

Found 2 project(s):

  📦 utils-library
     Versions: v1.0.0, v1.1.0, v2.0.0
     Count: 3 version(s)

  📦 util-tools
     Versions: v1.0.0
     Count: 1 version(s)
```

### `zpm install <project-name>`

Install a project with interactive version selection.

**Arguments:**
- `project-name`: Name of project to install

**Features:**
- Arrow key selection for versions
- "Install all versions" option
- Custom installation path
- Progress feedback during download

**Example:**
```bash
$ zpm install project-alpha

📦 Installing project-alpha...

? Select version(s) to install:
  --- All versions ---
❯◯ Install all versions
  ---
  ◯ v1.0.0
  ◯ v1.1.0
  ◯ v2.0.0
  ---

? Enter installation path: ./my-app

Installing 3 version(s)...

Downloading project-alpha v1.0.0...
  Downloaded: package.json
  Downloaded: index.js
  Downloaded: README.md

✓ Installed project-alpha v1.0.0 to ./my-app/v1.0.0

✓ Installation complete!
```

### `zpm upload`

Upload a local project to GitHub.

**Requirements:**
- Local folder must contain version directories matching pattern: `v1`, `v2`, `v2.5`, `v1.0.0`, etc.
- Versions are automatically sorted using semver logic

**Upload Logic:**
1. **New Project**: Upload all versions
2. **Existing Project with Same Versions**: Upload denied (prevent duplicates)
3. **Existing Project with New Versions**: Upload only new versions

**Example:**
```bash
$ zpm upload

📤 Upload Project to GitHub

? Enter local project path: ./my-project

Detecting version directories...

Found 3 version(s):
  - v1.0.0
  - v1.1.0
  - v2.0.0

? Project name: my-project

New project "my-project" with all versions? Yes

Uploading project...

  Uploaded: package.json
  ✓ Uploaded v1.0.0

  Uploaded: package.json
  ✓ Uploaded v1.1.0

  Uploaded: package.json
  ✓ Uploaded v2.0.0

✓ Project uploaded successfully!
```

### `zpm uninstall <project-name>`

Uninstall installed project(s).

**Arguments:**
- `project-name`: Name of project to uninstall

**Features:**
- List installed versions with paths
- Select specific versions or uninstall all
- Confirmation prompt before uninstallation

**Example:**
```bash
$ zpm uninstall project-alpha

🗑️  Uninstalling project-alpha...

Installed version(s):
  - v1.0.0 (/home/user/projects/project-alpha)
  - v2.0.0 (/home/user/projects/project-alpha-v2)

? Select version(s) to uninstall:
  --- All versions ---
❯◯ Uninstall all versions
  ---
  ◯ v1.0.0 (/home/user/projects/project-alpha)
  ◯ v2.0.0 (/home/user/projects/project-alpha-v2)
  ---

? Are you sure you want to uninstall 2 version(s)? No

Uninstallation cancelled.
```

### `zpm update [project-name]`

Update installed projects to their latest versions.

**Arguments:**
- `project-name` (optional): Name of project to update

**Without arguments**: Checks all installed projects for updates
**With argument**: Updates only the specified project

**Example:**
```bash
# Check all projects for updates
$ zpm update

🔄 Checking for updates...

Updates available:

  📦 project-alpha
     Current: v1.0.0 → Latest: v2.0.0

  📦 utils-library
     Current: v1.1.0 → Latest: v2.5.0

? Update all projects? Yes

Updating project-alpha...
Downloading project-alpha v2.0.0...
✓ Installed project-alpha v2.0.0 to /home/user/projects/project-alpha

Updating utils-library...
Downloading utils-library v2.5.0...
✓ Installed utils-library v2.5.0 to /home/user/projects/utils-library

✓ All updates complete!

# Update specific project
$ zpm update project-alpha

🔄 Updating project-alpha...

Installed version(s):
  - v1.0.0 → v2.0.0
  - v1.1.0 → v2.0.0

? Select installation(s) to update:
❯◯ Update all
  ---
  ◯ v1.0.0 (/home/user/projects/project-alpha)
  ---

Updating...

✓ Update complete!
```

### `zpm upgrade [project-name]`

Alias for `zpm update`. Same behavior and functionality.

### `zpm self-update`

Update ZPM to the latest version from the GitHub repository.

**Features:**
- Checks for new versions in `projects/zpm-cli/` directory
- Compares current version with latest available
- Prompts for confirmation before updating
- Downloads and installs the new version
- Creates backup before update (rollback if update fails)
- Provides clear error messages and retry options
- Displays update success with version bump information

**Examples:**
```bash
# Update to latest version
$ zpm self-update

🔄 ZPM Self-Update

Current version: v1.0.0
Checking for updates...

Latest version: v1.0.1

⬆️  Update available: v1.0.1

? Update from v1.0.0 to v1.0.1? Yes

🔄 Updating to v1.0.1...

Creating backup...
✓ Backup created

Downloading update package...
  Downloading: 100%
  ✓ Download complete

Extracting package...
  ✓ Package extracted

✓ Update successful!

✓ Successfully updated from v1.0.0 to v1.0.1
```

**Already on latest version:**
```bash
$ zpm self-update

🔄 ZPM Self-Update

Current version: v1.0.1
Checking for updates...

Latest version: v1.0.1

✓ You're already on the latest version: v1.0.1
```

**Update failure with rollback:**
```bash
$ zpm self-update

🔄 ZPM Self-Update

Current version: v1.0.0
Checking for updates...

Latest version: v1.0.1

⬆️  Update available: v1.0.1

? Update from v1.0.0 to v1.0.1? Yes

🔄 Updating to v1.0.1...

Creating backup...
✓ Backup created

Downloading update package...
  ✗ Update failed after 3 attempts

? Restore previous version? Yes

  Restoring backup...
  ✓ Backup restored

✗ Update failed. Please try again or install manually.
```

**Command alias:**
```bash
zpm update-self
```

## Authentication

ZPM requires password authentication before executing any command (except `setup`).

**Default Password:** `matin123`

**Setting a Custom Password:**
Run `zpm setup` to set your own password. The password is stored as a hash in `~/.zpm/config.json`.

**Authentication Flow:**
```bash
$ zpm list

? Enter your ZPM password: ******

📚 Available Projects:
  ...
```

## Configuration

ZPM stores configuration in `~/.zpm/config.json`:

```json
{
  "githubToken": "ghp_xxxxxxxxxxxx",
  "passwordHash": "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8",
  "installedProjects": [
    {
      "name": "project-alpha",
      "version": "v2.0.0",
      "path": "/home/user/projects/project-alpha",
      "installedAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "repository": {
    "owner": "username",
    "repo": "projects-repo"
  }
}
```

## Project Structure

### Local Project Format

For uploading projects, organize your project with version directories:

```
my-project/
├── v1.0.0/
│   ├── package.json
│   ├── index.js
│   └── README.md
├── v1.1.0/
│   ├── package.json
│   ├── index.js
│   └── CHANGELOG.md
└── v2.0.0/
    ├── package.json
    ├── index.js
    ├── dist/
    └── README.md
```

### GitHub Repository Structure

Projects are stored in the repository under a `projects/` directory:

```
repository/
└── projects/
    ├── project-alpha/
    │   ├── v1.0.0/
    │   ├── v1.1.0/
    │   └── v2.0.0/
    ├── project-beta/
    │   └── v1.0.0/
    └── utils-library/
        ├── v1.0.0/
        └── v2.5.0/
```

## Version Detection & Sorting

ZPM automatically detects version directories matching these patterns:
- `v1`, `v2`, `v3`
- `v1.0`, `v2.5`, `v3.10`
- `v1.0.0`, `v2.5.1`, `v3.10.12`
- `v1.0.0-alpha`, `v2.0.0-beta`, `v3.0.0-rc.1`

Versions are sorted using semantic versioning (semver) logic:
- `v1 < v2 < v2.5 < v2.5.1 < v3.0.0`

## Troubleshooting

### "GitHub token not configured"

Run `zpm setup` to configure your GitHub access token.

### "Invalid password"

Ensure you're using the correct password. Default is `matin123` unless you changed it.

### "No version directories found"

Make sure your local project folder contains version subdirectories (v1, v2, v1.0.0, etc.).

### "Project not found"

Run `zpm list` to see available projects, or `zpm search <query>` to search.

### Upload fails with "No new versions to upload"

The project already exists in the repository with all the versions you're trying to upload. Either:
- Delete the project from the repository and re-upload
- Add new versions to your local project and upload again

### "Failed to download file"

Check your internet connection and GitHub token permissions. The token needs `repo` scope.

### Permission denied errors

Ensure the installation path is writable and you have sufficient permissions.

## Example Workflows

### Upload a new project

```bash
# 1. Create project structure
mkdir my-app
cd my-app
mkdir v1.0.0
echo "console.log('Hello v1');" > v1.0.0/index.js

# 2. Upload to ZPM
zpm upload
# Follow prompts to select path and project name

# 3. Verify upload
zpm list
zpm list my-app
```

### Install and update a project

```bash
# Install specific version
zpm install my-app
# Select v1.0.0
# Installation path: ./installed

# Later, new version is available in repo
zpm update my-app
# Select which installation to update

# Or check all projects for updates
zpm update
```

### Search and install

```bash
# Search for projects
zpm search ui

# Install found project
zpm install ui-library
# Install all versions
# Path: ./libs/ui-library
```

### Uninstall project

```bash
# List installed projects (check config or use zpm list to see what's available)
# Then uninstall
zpm uninstall my-app
# Select versions to remove
# Confirm uninstallation
```

## Development

### Project Structure

```
zpm/
├── src/
│   ├── cli/
│   │   ├── index.ts           # Main CLI entry point
│   │   └── commands/
│   │       ├── list.ts        # List command
│   │       ├── search.ts      # Search command
│   │       ├── install.ts     # Install command
│   │       ├── upload.ts      # Upload command
│   │       ├── uninstall.ts   # Uninstall command
│   │       ├── update.ts      # Update command
│   │       ├── upgrade.ts     # Upgrade command (alias)
│   │       └── self-update.ts # Self-update command
│   ├── utils/
│   │   ├── auth.ts           # Authentication & password handling
│   │   ├── config.ts         # Config file management
│   │   ├── github.ts         # GitHub API wrapper
│   │   ├── version.ts        # Version sorting/detection
│   │   ├── project.ts        # Project operations
│   │   └── installer.ts      # Installation logic
│   └── types/
│       └── index.ts          # TypeScript interfaces
├── dist/                      # Compiled output
├── package.json
├── tsconfig.json
├── README.md
└── .gitignore
```

### Building

```bash
npm run build
```

### Development mode

```bash
npm run dev <args>
```

### Running tests (when implemented)

```bash
npm test
```

## Requirements

- Node.js >= 16.0.0
- npm >= 8.0.0
- GitHub account with personal access token (repo permissions)
- Git repository configured as ZPM project storage

## Dependencies

- `commander` - CLI framework
- `inquirer` - Interactive prompts
- `chalk` - Colored terminal output
- `octokit` - GitHub API client
- `semver` - Semantic versioning
- `fs-extra` - Enhanced filesystem operations
- `axios` - HTTP client
- `dotenv` - Environment variables

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## Support

For issues, questions, or feature requests, please open an issue on GitHub.
