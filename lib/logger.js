const LEVELS = { info: 'INFO', warn: 'WARN', error: 'ERROR' };

function stamp() {
  return new Date().toISOString();
}

function write(level, message, extra) {
  const prefix = `[${stamp()}] [${LEVELS[level] || 'INFO'}]`;
  const tail = extra === undefined ? '' : ` ${typeof extra === 'string' ? extra : JSON.stringify(extra)}`;
  const line = `${prefix} ${message}${tail}`;
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

module.exports = {
  info: (message, extra) => write('info', message, extra),
  warn: (message, extra) => write('warn', message, extra),
  error: (message, extra) => write('error', message, extra),
};
