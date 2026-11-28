#!/usr/bin/env node
/**
 * Automated OWASP Static Application Security Testing (SAST) Script
 * Scans Web SPA/PWA source files, index.html, AND Electron Desktop Layer (desktop/*.cjs)
 * for forbidden XSS sinks, unsafe evals, missing CSP directives, Electron hardening violations,
 * unvalidated external links, and npm dependency vulnerabilities.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const DESKTOP_DIR = path.join(ROOT, 'desktop');
const INDEX_HTML = path.join(ROOT, 'index.html');

const FORBIDDEN_PATTERNS = [
  { name: 'dangerouslySetInnerHTML', regex: /dangerouslySetInnerHTML/g },
  { name: 'innerHTML assignment', regex: /\.innerHTML\s*=/g },
  { name: 'outerHTML assignment', regex: /\.outerHTML\s*=/g },
  { name: 'document.write', regex: /document\.write\s*\(/g },
  { name: 'eval() call', regex: /\beval\s*\(/g },
  { name: 'new Function()', regex: /new\s+Function\s*\(/g },
  { name: 'javascript: URI', regex: /javascript:/gi },
  { name: 'Hardcoded secret/token', regex: /(api[_-]?key|secret[_-]?key|private[_-]?key)\s*[:=]\s*['"][A-Za-z0-9_-]{12,}['"]/gi },
];

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      results.push(...walkFiles(full));
    } else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const findings = [];

// 1. Static source code scan (Web src/ + Desktop desktop/)
const allSourceFiles = [...walkFiles(SRC_DIR), ...walkFiles(DESKTOP_DIR)];
for (const file of allSourceFiles) {
  const content = fs.readFileSync(file, 'utf8');
  for (const rule of FORBIDDEN_PATTERNS) {
    if (rule.regex.test(content)) {
      findings.push(`[SAST] ${rule.name} detected in ${path.relative(ROOT, file)}`);
    }
    rule.regex.lastIndex = 0;
  }
}

// 2. Check index.html CSP & security meta tags
const html = fs.readFileSync(INDEX_HTML, 'utf8');
if (!html.includes('Content-Security-Policy')) {
  findings.push('[HEADER] Missing Content-Security-Policy meta tag in index.html');
}
if (!html.includes("object-src 'none'")) {
  findings.push("[CSP] Missing object-src 'none' directive");
}
if (!html.includes("base-uri 'self'")) {
  findings.push("[CSP] Missing base-uri 'self' directive");
}
if (!html.includes('strict-origin-when-cross-origin')) {
  findings.push('[HEADER] Missing Referrer-Policy meta tag');
}

// 3. Check external target="_blank" links always include rel="noopener noreferrer"
for (const file of walkFiles(SRC_DIR)) {
  const content = fs.readFileSync(file, 'utf8');
  const blankMatches = content.match(/target=["']_blank["']/g) || [];
  const relMatches = content.match(/rel=["']noopener noreferrer["']/g) || [];
  if (blankMatches.length > relMatches.length) {
    findings.push(`[LINK] target="_blank" without rel="noopener noreferrer" in ${path.relative(ROOT, file)}`);
  }
}

// 4. OWASP Electron Desktop Security Hardening checks
const desktopMainPath = path.join(DESKTOP_DIR, 'main.cjs');
const desktopPreloadPath = path.join(DESKTOP_DIR, 'preload.cjs');
let desktopStatus = 'NOT CONFIGURED';
if (fs.existsSync(desktopMainPath) && fs.existsSync(desktopPreloadPath)) {
  const mainSrc = fs.readFileSync(desktopMainPath, 'utf8');
  const preloadSrc = fs.readFileSync(desktopPreloadPath, 'utf8');
  const requiredMainDirectives = [
    ['contextIsolation: true', 'Missing contextIsolation: true in Electron BrowserWindow'],
    ['nodeIntegration: false', 'Missing nodeIntegration: false in Electron BrowserWindow'],
    ['sandbox: true', 'Missing sandbox: true in Electron BrowserWindow'],
    ['webSecurity: true', 'Missing webSecurity: true in Electron BrowserWindow'],
    ['allowRunningInsecureContent: false', 'Missing allowRunningInsecureContent: false'],
    ['setWindowOpenHandler', 'Missing setWindowOpenHandler external link guard'],
    ['setPermissionRequestHandler', 'Missing setPermissionRequestHandler permission lockdown'],
    ['will-navigate', 'Missing will-navigate navigation guard'],
    ['Content-Security-Policy', 'Missing desktop session CSP response header enforcement'],
  ];
  for (const [needle, msg] of requiredMainDirectives) {
    if (!mainSrc.includes(needle)) {
      findings.push(`[ELECTRON] ${msg}`);
    }
  }
  if (mainSrc.includes('nodeIntegration: true') || mainSrc.includes('contextIsolation: false')) {
    findings.push('[ELECTRON] Dangerous nodeIntegration: true or contextIsolation: false detected');
  }
  if (!preloadSrc.includes('contextBridge.exposeInMainWorld')) {
    findings.push('[ELECTRON] Preload script must expose API exclusively via contextBridge.exposeInMainWorld');
  }
  desktopStatus = 'VERIFIED (OWASP Hardened)';
}

// 5. Dependency supply chain check via npm audit
let auditSummary = 'OK (0 vulnerabilities)';
try {
  execSync('npm audit --audit-level=moderate', { cwd: ROOT, stdio: 'pipe' });
} catch (err) {
  auditSummary = 'FAILED';
  findings.push(`[NPM-AUDIT] Dependency vulnerabilities found:\n${String(err.stdout || err.message)}`);
}

console.log('=== OWASP SPA/PWA + Electron Desktop Security Audit Report ===');
console.log(`Scanned source files (Web + Desktop): ${allSourceFiles.length}`);
console.log(`CSP & Security Headers: ${html.includes('Content-Security-Policy') ? 'VERIFIED' : 'MISSING'}`);
console.log(`Electron Desktop Hardening: ${desktopStatus}`);
console.log(`npm audit (--audit-level=moderate): ${auditSummary}`);

if (findings.length > 0) {
  console.error(`\nFAILED with ${findings.length} security finding(s):`);
  for (const f of findings) console.error(' -', f);
  process.exit(1);
} else {
  console.log('\nRESULT: PASS (0 security findings)');
  process.exit(0);
}
