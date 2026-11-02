import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Mac Lite shell keeps a local-only service and restricted navigation contract', async () => {
  const [swift, service, plist, packager, icon] = await Promise.all([
    readFile(new URL('../desktop/macos-lite/App.swift', import.meta.url), 'utf8'),
    readFile(new URL('../desktop/lite-service.mjs', import.meta.url), 'utf8'),
    readFile(new URL('../desktop/macos-lite/Info.plist', import.meta.url), 'utf8'),
    readFile(new URL('../scripts/package-macos-lite.mjs', import.meta.url), 'utf8'),
    readFile(new URL('../desktop/macos-lite/AppIcon.svg', import.meta.url), 'utf8'),
  ]);
  assert.match(swift, /http:\/\/127\.0\.0\.1:/);
  assert.match(swift, /allowedOrigins\.contains/);
  assert.match(swift, /allowedDocumentationHosts/);
  assert.match(swift, /service\.terminate\(\)/);
  assert.doesNotMatch(swift, /javaScriptEnabled\s*=\s*false/);
  assert.match(service, /server\.listen\(port, '127\.0\.0\.1'/);
  assert.match(service, /process\.kill\(parentPid, 0\)/);
  assert.match(service, /process\.once\('SIGTERM'/);
  assert.match(plist, /org\.junbo\.javascriptedu\.lite/);
  assert.match(plist, /CFBundleIconFile/);
  assert.match(plist, /AppIcon/);
  assert.match(packager, /codesign/);
  assert.match(packager, /rsvg-convert/);
  assert.match(packager, /AppIcon\.icns/);
  assert.match(packager, /'reference'/);
  assert.match(packager, /writeUInt32BE/);
  assert.match(packager, /unzip', \['-t'/);
  assert.match(icon, /<title[^>]*>JavaScript-edu Lite<\/title>/);
  assert.match(icon, /viewBox="0 0 1024 1024"/);
});
