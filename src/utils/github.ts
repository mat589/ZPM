// Hardcoded ZPM repository information for self-updates
export const ZPM_REPO_OWNER = 'your-org'; // This should be replaced with actual ZPM repo owner
export const ZPM_REPO_NAME = 'zpm'; // This should be replaced with actual ZPM repo name

export interface GitHubFile {
  name: string;
  path: string;
  type: string;
  download_url?: string;
}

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

// Fetch directory contents from ZPM repository
export async function fetchDirectoryContents(path: string): Promise<GitHubContentResponse[]> {
  const url = `https://api.github.com/repos/${ZPM_REPO_OWNER}/${ZPM_REPO_NAME}/contents/${path}?ref=main`;
  const fetchFn = getFetchFn();
  
  try {
    const response = await fetchFn(url);
    
    if (!response.ok) {
      throw new Error(`GitHub API request failed: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    return data as GitHubContentResponse[];
  } catch (error) {
    console.error('Error fetching from GitHub:', error);
    throw error;
  }
}

// Fetch file content from ZPM repository
export async function fetchFileContent(path: string): Promise<string> {
  const url = `https://api.github.com/repos/${ZPM_REPO_OWNER}/${ZPM_REPO_NAME}/contents/${path}?ref=main`;
  const fetchFn = getFetchFn();
  
  try {
    const response = await fetchFn(url);
    
    if (!response.ok) {
      throw new Error(`GitHub API request failed: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json() as GitHubContentResponse;
    
    if (!data.content) {
      throw new Error('No content found in file response');
    }
    
    // Decode base64 content
    return Buffer.from(data.content, 'base64').toString('utf-8');
  } catch (error) {
    console.error('Error fetching file content:', error);
    throw error;
  }
}

// Download file from URL and save to path
export async function downloadFile(url: string, filePath: string): Promise<void> {
  const fetchFn = getFetchFn();
  
  try {
    const response = await fetchFn(url);
    
    if (!response.ok) {
      throw new Error(`Download failed: ${response.status} ${response.statusText}`);
    }
    
    const content = await response.text();
    
    // Write file using Node.js fs module
    const fs = require('fs');
    const path = require('path');
    
    // Ensure directory exists
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(filePath, content);
  } catch (error) {
    console.error('Error downloading file:', error);
    throw error;
  }
}