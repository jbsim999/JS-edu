import { createLearningServer } from '../web/serve.mjs';

const supplied = process.argv.slice(2);
const value = name => supplied[supplied.indexOf(name) + 1];
const port = Number(value('--port'));
const parentPid = Number(value('--parent-pid'));
if (supplied.length !== 4 || !Number.isInteger(port) || port < 1 || port > 65535
    || !Number.isInteger(parentPid) || parentPid < 1 || process.versions.node !== '24.22.0') {
  console.error('잘못된 JavaScript-edu Lite 실행 인자입니다.');
  process.exit(64);
}

const server = createLearningServer({ qualification: false, nodeExecutable: process.execPath });
let closing;
async function shutdown(exitCode = 0) {
  if (!closing) closing = new Promise(resolve => {
    server.close(error => {
      process.exitCode = error ? 1 : exitCode;
      resolve();
    });
    server.closeAllConnections();
  });
  await closing;
}

const parentMonitor = setInterval(() => {
  try { process.kill(parentPid, 0); }
  catch { clearInterval(parentMonitor); void shutdown(); }
}, 1000);
parentMonitor.unref();
process.once('SIGTERM', () => void shutdown());
process.once('SIGINT', () => void shutdown());
server.once('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'EADDRINUSE' : `START_FAILED: ${error.code ?? error.message}`);
  void shutdown(error.code === 'EADDRINUSE' ? 73 : 1);
});
server.listen(port, '127.0.0.1', () => {
  console.log(JSON.stringify({ type: 'ready', port, runtime: process.versions.node }));
});
