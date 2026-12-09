#!/usr/bin/env node
/**
 * Syncs the latest code from `main` (Production) into the `development` branch
 * (and pushes to `origin development`, plus `dev main` if a `dev` remote exists),
 * applying the Development environment defaults (`production: false` and
 * `defaultConfiguration: "development"` in angular.json) without altering `main`.
 */

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function run(cmd, options = {}) {
  const result = execSync(cmd, { cwd: rootDir, stdio: 'pipe', encoding: 'utf8', ...options });
  return typeof result === 'string' ? result.trim() : '';
}

function hasRemote(name) {
  try {
    run(`git remote get-url ${name}`);
    return true;
  } catch {
    return false;
  }
}

function applyDevelopmentEnvironment() {
  const envFile = path.join(rootDir, 'src/environments/environment.ts');
  let envContent = fs.readFileSync(envFile, 'utf8');
  envContent = envContent.replace(/production:\s*true/, 'production: false');
  fs.writeFileSync(envFile, envContent, 'utf8');

  const angularPath = path.join(rootDir, 'angular.json');
  const angularJson = JSON.parse(fs.readFileSync(angularPath, 'utf8'));
  const project = angularJson.projects['mbbs-front-end-01'];
  if (project?.architect?.build) {
    project.architect.build.defaultConfiguration = 'development';
  }
  if (project?.architect?.serve) {
    project.architect.serve.defaultConfiguration = 'development';
  }
  fs.writeFileSync(angularPath, `${JSON.stringify(angularJson, null, 2)}\n`, 'utf8');
}

function main() {
  const status = run('git status --porcelain');
  if (status) {
    throw new Error('Working tree is not clean. Commit or stash changes on main before running sync:dev.');
  }

  const startingBranch = run('git branch --show-current');
  if (startingBranch !== 'main') {
    run('git checkout main');
  }

  console.log('Syncing code from main -> development...');

  let devExists = false;
  try {
    run('git rev-parse --verify development');
    devExists = true;
  } catch {
    devExists = false;
  }

  if (devExists) {
    run('git checkout development');
    run('git merge -X theirs --no-edit main');
  } else {
    run('git checkout -b development main');
  }

  applyDevelopmentEnvironment();

  const devStatus = run('git status --porcelain');
  if (devStatus) {
    run('git add src/environments/environment.ts angular.json');
    run('git commit -m "chore(env): sync from main and apply development environment config"');
    console.log('Committed development environment sync.');
  } else {
    console.log('Development branch already matches synced state.');
  }

  run('git push -u origin development', { stdio: 'inherit' });

  if (hasRemote('dev')) {
    console.log('Detected `dev` remote; pushing development -> dev:main...');
    run('git push dev development:main', { stdio: 'inherit' });
  }

  run('git checkout main');
  console.log('Done! Returned to `main` (Production).');
}

try {
  main();
} catch (err) {
  console.error('sync:dev failed:', err.message);
  try {
    run('git checkout main');
  } catch {}
  process.exit(1);
}
