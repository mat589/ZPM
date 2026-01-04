# ZPM (The Zeus Project Manager)

ZPM is a modern command-line project management tool designed to streamline your development workflow.

## Features

- **Self-Updating**: Automatically updates to the latest version from the official repository
- **Permission Fixed**: Proper execute permissions set for global installation
- **Modern CLI**: Built with Commander.js for a clean, intuitive interface

## Installation

Install ZPM globally using npm:

```bash
npm install -g zpm
```

Or link for development:

```bash
npm link
```

## Usage

Run ZPM with the help command to see available options:

```bash
zpm --help
```

### Self-Update Command

Update ZPM to the latest version:

```bash
zpm self-update
```

The self-update command:
- Fetches updates from the official ZPM repository
- Checks the `ZPM-updates/` folder in the main branch
- Automatically downloads and installs the latest version
- Creates backups before updating
- Works without requiring your GitHub token (uses public access)

## ZPM-updates Structure

The ZPM repository maintains an `ZPM-updates/` folder in the main branch containing all released versions:

```
ZPM-updates/
├── v1.0.2/
│   ├── dist/
│   │   └── (compiled zpm files)
│   └── package.json
├── v1.0.3/
│   ├── dist/
│   │   └── (compiled zpm files)
│   └── package.json
└── v1.0.4/
    ├── dist/
    │   └── (compiled zpm files)
    └── package.json
```

Each version directory contains:
- `dist/`: Compiled JavaScript files ready for distribution
- `package.json`: Version metadata and dependencies

## Version History

### v1.0.2
- ✅ Fixed permission denied error on global installation
- ✅ Added proper shebang line (`#!/usr/bin/env node`)
- ✅ Implemented post-install script to set execute permissions
- ✅ Created bin wrapper script with fallback permissions
- ✅ Configured self-update to fetch from official ZPM repository
- ✅ Hardcoded ZPM repository reference (no user token required)
- ✅ Added ZPM-updates folder structure for version management
- ✅ Implemented semantic version detection and comparison
- ✅ Added backup functionality before updates

## Development

### Building from Source

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run in development mode
npm run dev
```

### File Structure

```
├── bin/
│   └── zpm              # Wrapper script with execute permissions
├── src/
│   ├── cli/
│   │   ├── index.ts     # Main CLI entry point
│   │   └── commands/
│   │       └── self-update.ts  # Self-update command implementation
│   └── utils/
│       └── github.ts    # GitHub API utilities for updates
├── dist/                # Compiled JavaScript (generated)
├── ZPM-updates/         # Release versions for self-update
└── package.json
```

## License

MIT License