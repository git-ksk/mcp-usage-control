import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, writeFile, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RELEASE_PACKAGES } from './verify-npm-registry.mjs';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const runNpm = (args, cwd) => spawnSync('npm', args, {
  cwd, encoding: 'utf8', timeout: 120_000, maxBuffer: 16 * 1024 * 1024,
});
const registry = 'https://registry.npmjs.org';

export async function verifyConsumer({ version, artifactsDirectory, maxAttempts = 8, intervalMs = 15_000,
  run = runNpm, pause = sleep, report = console.log }) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('invalid immutable release version');
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 10 ||
      !Number.isSafeInteger(intervalMs) || intervalMs < 0 || intervalMs > 30_000) {
    throw new Error('invalid consumer verification retry limits');
  }
  if (!artifactsDirectory) throw new Error('immutable release artifacts directory required');
  const expectedIntegrity = new Map();
  for (const name of RELEASE_PACKAGES) {
    const bytes = await readFile(join(artifactsDirectory, name + '-' + version + '.tgz'));
    expectedIntegrity.set(name, 'sha512-' + createHash('sha512').update(bytes).digest('base64'));
  }
  const specs = RELEASE_PACKAGES.map(name => name + '@' + version);
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const cwd = await mkdtemp(join(tmpdir(), 'muc-registry-audit-'));
    try {
      await writeFile(join(cwd, 'package.json'), JSON.stringify({ name: 'muc-registry-audit', version: '1.0.0', private: true }));
      const common = ['--registry=' + registry, '--cache=' + join(cwd, 'cache'), '--prefer-online', '--fetch-retries=0', '--fetch-timeout=30000'];
      const result = await run(['install', '--ignore-scripts', '--no-audit', '--no-fund', '--save-exact', '--package-lock', ...common, ...specs], cwd);
      if (result.status !== 0 || result.error) {
        const diagnostic = String(result.stderr ?? '') + '\n' + String(result.stdout ?? '');
        // Retry only the observed exact release-version visibility failure, not
        // peer conflicts, integrity/auth failures, unrelated missing dependencies or timeouts.
        const missing = specs.some(spec => diagnostic.split(/\r?\n/).some(line =>
          line.trim().endsWith('No matching version found for ' + spec + '.') ||
          line.trim().endsWith('No matching version found for ' + spec)));
        if (result.error || !/\bETARGET\b/.test(diagnostic) || !missing) {
          throw new Error('consumer install failed (non-propagation error; status ' + result.status + ')');
        }
        report('consumer install propagation pending (' + attempt + '/' + maxAttempts + ')');
        if (attempt === maxAttempts) throw new Error('post-publish consumer verification exhausted; use verify-only after propagation, do not republish');
      } else {
        const lock = JSON.parse(await readFile(join(cwd, 'package-lock.json'), 'utf8'));
        for (const name of RELEASE_PACKAGES) {
          const installed = JSON.parse(await readFile(join(cwd, 'node_modules', name, 'package.json'), 'utf8'));
          if (installed.name !== name || installed.version !== version) throw new Error('installed package identity mismatch: ' + name);
          const entry = lock.packages?.['node_modules/' + name];
          if (entry?.version !== version || entry.integrity !== expectedIntegrity.get(name)) {
            throw new Error('installed release integrity mismatch: ' + name);
          }
        }
        const audit = await run(['audit', 'signatures', '--json', '--include-attestations', ...common], cwd);
        if (audit.status !== 0 || audit.error) throw new Error('npm registry signature/provenance audit failed');
        const evidence = JSON.parse(audit.stdout);
        if (!Array.isArray(evidence.invalid) || !Array.isArray(evidence.missing) ||
          evidence.invalid.length || evidence.missing.length || !Array.isArray(evidence.verified)) {
          throw new Error('npm registry signature/provenance evidence incomplete or invalid');
        }
        for (const name of RELEASE_PACKAGES) {
          if (!evidence.verified.some(item => item.name === name && item.version === version &&
            item.attestations?.provenance?.predicateType === 'https://slsa.dev/provenance/v1')) {
            throw new Error('verified release provenance missing: ' + name);
          }
        }
        report('npm registry exact consumer install and signatures/provenance verified: 5/5');
        return { attempts: attempt };
      }
    } finally {
      await rm(cwd, { recursive: true, force: true });
    }
    await pause(intervalMs);
  }
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  await verifyConsumer({ version: process.argv[2] ?? '', artifactsDirectory: process.argv[3] }).catch(error => {
    console.error('consumer verification FAILED: ' + error.message);
    process.exitCode = 1;
  });
}
