import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { mkdir, writeFile, access, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { verifyConsumer } from './verify-npm-consumer.mjs';
import { RELEASE_PACKAGES } from './verify-npm-registry.mjs';
const version = '1.3.2';
const archive = Buffer.from('immutable test archive');
const integrity = 'sha512-' + createHash('sha512').update(archive).digest('base64');
const provenance = { provenance: { predicateType: 'https://slsa.dev/provenance/v1' } };
const good = () => ({ invalid: [], missing: [], verified: RELEASE_PACKAGES.map(name => ({ name, version, attestations: provenance })) });
const lag = { status: 1, stderr: 'npm error code ETARGET\nnpm error notarget No matching version found for mcp-usage-control@1.3.2.' };
function fixture({ installs = [], audit = good(), auditStatus = 0, wrongVersion = false, wrongIntegrity = false } = {}) {
  const calls = [], dirs = [];
  const run = async (args, cwd) => {
    calls.push(args); assert.ok(['install', 'audit'].includes(args[0]));
    if (args[0] === 'audit') return { status: auditStatus, stdout: JSON.stringify(audit) };
    dirs.push(cwd);
    assert.ok(args.includes('--ignore-scripts'));
    assert.ok(args.includes('--prefer-online'));
    assert.ok(args.includes('--cache=' + join(cwd, 'cache')));
    for (const name of RELEASE_PACKAGES) assert.ok(args.includes(name + '@' + version));
    const outcome = installs.shift();
    if (outcome) return outcome;
    for (const name of RELEASE_PACKAGES) {
      const p = join(cwd, 'node_modules', name);
      await mkdir(p, { recursive: true });
      await writeFile(join(p, 'package.json'), JSON.stringify({ name, version: wrongVersion ? '1.3.1' : version }));
    }
    await writeFile(join(cwd, 'package-lock.json'), JSON.stringify({ packages: Object.fromEntries(RELEASE_PACKAGES.map(name =>
      ['node_modules/' + name, { version, integrity: wrongIntegrity ? 'sha512-other' : integrity }])) }));
    return { status: 0 };
  };
  let waits = 0;
  return { calls, dirs, get waits() { return waits; }, run, pause: async () => { waits++; } };
}
const execute = async (f, extra = {}) => {
  const artifactsDirectory = await mkdtemp(join(tmpdir(), 'muc-release-fixture-'));
  try {
    for (const name of RELEASE_PACKAGES) await writeFile(join(artifactsDirectory, name + '-' + version + '.tgz'), archive);
    return await verifyConsumer({ version, artifactsDirectory, run: f.run, pause: f.pause, report: () => {}, ...extra });
  } finally { await rm(artifactsDirectory, { recursive: true, force: true }); }
};
test('exact release lag retries with fresh consumers and cache; mandatory audit after success', async () => {
  const f = fixture({ installs: [lag, lag] });
  assert.deepEqual(await execute(f), { attempts: 3 });
  assert.equal(f.waits, 2);
  assert.equal(new Set(f.dirs).size, 3);
  assert.deepEqual(f.calls.map(x => x[0]), ['install', 'install', 'install', 'audit']);
  assert.ok(f.calls.at(-1).includes('--include-attestations'));
  for (const d of f.dirs) await assert.rejects(access(d));
});
test('exhausted lag fails closed, no audit or publish', async () => {
  const f = fixture({ installs: [lag, lag, lag] });
  await assert.rejects(execute(f, { maxAttempts: 3 }), /exhausted/);
  assert.equal(f.waits, 2);
  assert.equal(f.calls.length, 3);
});
for (const result of [{status:1,stderr:'ERESOLVE'}, {status:1,stderr:'ETARGET No matching version found for unrelated@1.3.2.'}, {status:null,error:new Error('timeout')}, {status:1,stderr:'EINTEGRITY'}]) {
  test('non-propagation failures fail immediately: ' + (result.stderr ?? 'timeout'), async () => {
    const f=fixture({installs:[result]});
    await assert.rejects(execute(f), /non-propagation/);
    assert.equal(f.calls.length, 1); assert.equal(f.waits, 0);
  });
}
for (const [label, opts] of [
  ['audit exit', {auditStatus:1}], ['missing signature',{audit:{...good(),missing:[{}]}}],
  ['invalid signature',{audit:{...good(),invalid:[{}]}}], ['missing audit structure',{audit:{}}],
  ['missing provenance',{audit:{...good(),verified:good().verified.slice(1)}}],
  ['wrong predicate',{audit:{...good(),verified:good().verified.map(x=>({...x,attestations:{}}))}}],
  ['wrong installed version',{wrongVersion:true}], ['wrong installed integrity',{wrongIntegrity:true}],
]) {
  test(label+' fails closed without retry', async () => {
    const f=fixture(opts);
    await assert.rejects(execute(f));
    assert.equal(f.waits,0);
  });
}
test('invalid version and unbounded attempts rejected', async () => {
  const f=fixture();
  await assert.rejects(execute(f,{version:'latest'}), /invalid/);
  await assert.rejects(execute(f,{maxAttempts:11}), /invalid/);
  assert.equal(f.calls.length,0);
});

