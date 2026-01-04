#!/usr/bin/env node

console.log("ZPM (Zeus Project Manager) - CLI Tool");
console.log("Version: 1.0.3");

// Basic CLI functionality
const args = process.argv.slice(2);
if (args.length === 0) {
  console.log("Usage: zpm <command>");
  console.log("Available commands: help, version, init");
} else {
  console.log(`Executing command: ${args.join(' ')}`);
}