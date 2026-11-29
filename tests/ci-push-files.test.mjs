import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, renameSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const script = fileURLToPath(new URL('../.github/scripts/push-browser-tests.sh', import.meta.url));

test('push browser tests use the complete diff from a shallow checkout', () => {
  const temp = mkdtempSync(join(tmpdir(), 'vendra-ci-push-'));
  const origin = join(temp, 'origin');
  const workflowsCheckout = join(temp, 'workflow-checkout');
  const mixedCheckout = join(temp, 'mixed-checkout');
  const git = (cwd, ...args) =>
    execFileSync('git', args, {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim();
  const commit = message => {
    git(origin, 'add', '.');
    git(
      origin,
      '-c',
      'user.name=CI test',
      '-c',
      'user.email=ci@example.com',
      '-c',
      'core.hooksPath=/dev/null',
      'commit',
      '--quiet',
      '--no-gpg-sign',
      '-m',
      message
    );
    return git(origin, 'rev-parse', 'HEAD');
  };
  const decision = (before, after, cwd = origin) =>
    execFileSync('bash', [script, before, after], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    }).trim();

  try {
    mkdirSync(join(origin, 'src'), {recursive: true});
    git(origin, 'init', '--quiet');
    writeFileSync(join(origin, 'src/app.js'), 'export const version = 1;\n');
    const before = commit('Initial app');
    mkdirSync(join(origin, '.github'));
    for (let index = 0; index < 301; index++) {
      writeFileSync(join(origin, '.github', `file-${String(index).padStart(3, '0')}.txt`), 'CI\n');
    }
    const workflowsOnly = commit('Update CI files');
    git(temp, 'clone', '--quiet', '--depth=1', '--no-local', origin, workflowsCheckout);
    assert.equal(git(workflowsCheckout, 'rev-parse', '--is-shallow-repository'), 'true');
    assert.equal(git(workflowsCheckout, 'rev-list', '--count', 'HEAD'), '1');
    assert.equal(decision(before, workflowsOnly, workflowsCheckout), 'false');

    writeFileSync(join(origin, 'src/app.js'), 'export const version = 2;\n');
    const mixed = commit('Update app');
    git(temp, 'clone', '--quiet', '--depth=1', '--no-local', origin, mixedCheckout);
    assert.equal(decision(before, mixed, mixedCheckout), 'true');
    assert.equal(git(mixedCheckout, 'cat-file', '-t', before), 'commit');

    renameSync(join(origin, 'src/app.js'), join(origin, '.github/app.js'));
    const moved = commit('Move app file into .github');
    assert.equal(decision(mixed, moved), 'true');
    assert.equal(decision('0'.repeat(40), mixed), 'true');
    assert.equal(decision('1'.repeat(40), mixed), 'true');
    assert.equal(decision(mixed, mixed), 'true');
  } finally {
    rmSync(temp, {recursive: true, force: true});
  }
});
