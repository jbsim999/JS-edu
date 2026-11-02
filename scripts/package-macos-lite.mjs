import { cp, mkdir, readFile, stat, writeFile, chmod } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const args = process.argv.slice(2);
const option = name => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};
const allowed = new Set(['--output-dir', '--node-archive']);
for (let index = 0; index < args.length; index += 2) {
  if (!allowed.has(args[index]) || !args[index + 1]) throw new Error(`알 수 없는 옵션입니다: ${args[index] ?? ''}`);
}
if (process.platform !== 'darwin' || process.arch !== 'arm64') throw new Error('이 경량 후보는 Apple Silicon Mac에서만 만들 수 있습니다.');

const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const vendors = JSON.parse(await readFile(path.join(root, 'desktop/vendors-macos.json'), 'utf8'));
const nodeVendor = { ...vendors.node, ...vendors.node.arm64 };
const outputDirectory = path.resolve(option('--output-dir') ?? path.join(root, 'dist', `lite-${pkg.version}-${Date.now()}`));
const nodeArchive = path.resolve(option('--node-archive') ?? path.join(root, 'work/desktop-vendors', nodeVendor.archive));
const appName = 'JavaScript-edu-Lite.app';
const app = path.join(outputDirectory, appName);
const zip = path.join(outputDirectory, `JavaScript-edu-Lite-${pkg.version}-mac-arm64.zip`);

try { await stat(outputDirectory); throw new Error('출력 경로가 이미 있습니다. 기존 산출물은 덮어쓰지 않습니다.'); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const sha256 = async file => createHash('sha256').update(await readFile(file)).digest('hex');
if (await sha256(nodeArchive) !== nodeVendor.sha256) throw new Error('고정 Node 배포본의 SHA-256이 일치하지 않습니다.');

const work = path.join('/tmp', `javascript-edu-lite-${randomUUID()}`);
const extracted = path.join(work, 'node');
await mkdir(extracted, { recursive: true });
execFileSync('/usr/bin/tar', ['-xzf', nodeArchive, '-C', extracted], { stdio: 'pipe' });
const nodeRoot = path.join(extracted, 'node-v24.22.0-darwin-arm64');
const nodeBinary = path.join(nodeRoot, 'bin/node');
const actualNode = JSON.parse(execFileSync(nodeBinary, ['-e', 'console.log(JSON.stringify({version:process.versions.node,arch:process.arch,platform:process.platform}))'], { encoding: 'utf8' }));
if (actualNode.version !== nodeVendor.version || actualNode.arch !== 'arm64' || actualNode.platform !== 'darwin') throw new Error('포함할 Node 런타임이 목표와 다릅니다.');

const contents = path.join(app, 'Contents');
const resources = path.join(contents, 'Resources');
const appRoot = path.join(resources, 'app');
await mkdir(path.join(contents, 'MacOS'), { recursive: true });
await mkdir(path.join(resources, 'runtime'), { recursive: true });
await mkdir(appRoot, { recursive: true });

for (const folder of ['web', 'runtime', 'curriculum', 'starter', 'reference']) {
  await cp(path.join(root, folder), path.join(appRoot, folder), { recursive: true, filter: source => !source.includes('/.DS_Store') });
}
await mkdir(path.join(appRoot, 'desktop'));
await cp(path.join(root, 'desktop/lite-service.mjs'), path.join(appRoot, 'desktop/lite-service.mjs'));
await cp(path.join(root, 'education.config.json'), path.join(appRoot, 'education.config.json'));
await writeFile(path.join(appRoot, 'package.json'), `${JSON.stringify({ name: pkg.name, version: pkg.version, private: true, type: 'module' }, null, 2)}\n`);
await cp(nodeBinary, path.join(resources, 'runtime/node'));
await chmod(path.join(resources, 'runtime/node'), 0o755);
await cp(path.join(nodeRoot, 'LICENSE'), path.join(resources, 'runtime/NODE-LICENSE.txt'));
await cp(path.join(root, 'desktop/macos-lite/Info.plist'), path.join(contents, 'Info.plist'));

const iconSource = path.join(root, 'desktop/macos-lite/AppIcon.svg');
const iconPngs = path.join(work, 'AppIcon-pngs');
await mkdir(iconPngs, { recursive: true });
const iconRepresentations = [
  ['icp4', 16], ['icp5', 32], ['icp6', 64], ['ic07', 128],
  ['ic08', 256], ['ic09', 512], ['ic10', 1024],
];
const iconChunks = [];
for (const [type, pixels] of iconRepresentations) {
  const png = path.join(iconPngs, `${pixels}.png`);
  execFileSync('/opt/homebrew/bin/rsvg-convert', ['--width', String(pixels), '--height', String(pixels), '--output', png, iconSource], { stdio: 'pipe' });
  const data = await readFile(png);
  const header = Buffer.alloc(8);
  header.write(type, 0, 'ascii');
  header.writeUInt32BE(data.length + header.length, 4);
  iconChunks.push(header, data);
}
const icnsHeader = Buffer.alloc(8);
icnsHeader.write('icns', 0, 'ascii');
icnsHeader.writeUInt32BE(8 + iconChunks.reduce((size, chunk) => size + chunk.length, 0), 4);
await writeFile(path.join(resources, 'AppIcon.icns'), Buffer.concat([icnsHeader, ...iconChunks]));

const executable = path.join(contents, 'MacOS/JavaScript-edu-Lite');
execFileSync('/usr/bin/xcrun', ['swiftc', '-parse-as-library', '-swift-version', '5', path.join(root, 'desktop/macos-lite/App.swift'), '-framework', 'AppKit', '-framework', 'WebKit', '-o', executable], {
  env: { ...process.env, CLANG_MODULE_CACHE_PATH: '/tmp/js-edu-lite-clang-cache', SWIFT_MODULECACHE_PATH: '/tmp/js-edu-lite-swift-cache' }, stdio: 'pipe',
});
await chmod(executable, 0o755);
execFileSync('/usr/bin/plutil', ['-lint', path.join(contents, 'Info.plist')], { stdio: 'pipe' });
execFileSync('/usr/bin/codesign', ['--force', '--sign', '-', '--timestamp=none', app], { stdio: 'pipe' });
execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', app], { stdio: 'pipe' });

await mkdir(outputDirectory, { recursive: true });
// The bundle was built under outputDirectory; the mkdir above is intentionally idempotent.
execFileSync('/usr/bin/ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', app, zip], { stdio: 'pipe' });
execFileSync('/usr/bin/unzip', ['-t', zip], { stdio: 'pipe' });
const report = {
  status: 'PASS', product: 'JavaScript-edu Lite', version: pkg.version, target: { platform: 'darwin', architecture: 'arm64', minimumOs: '13.5' },
  sourceDirty: true, node: { ...actualNode, archive: path.basename(nodeArchive), archiveSha256: nodeVendor.sha256 },
  app, zip, zipBytes: (await stat(zip)).size, zipSha256: await sha256(zip),
  signing: 'Local ad-hoc signature only; Developer ID signing and notarization are not claimed.',
  icon: { source: path.relative(root, iconSource), format: 'SVG source with generated macOS ICNS representations' },
};
await writeFile(path.join(outputDirectory, 'BUILD-INFO.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
