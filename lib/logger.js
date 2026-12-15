const LEVELS = { info: 'INFO', warn: 'WARN', error: 'ERROR' };

function stamp() {
  return new Date().toISOString();
}

function formatExtra(extra) {
  if (extra === undefined) return '';
  if (extra instanceof Error) {
    return ` ${extra.stack || extra.message}`;
  }
  if (typeof extra === 'string') return ` ${extra}`;
  try {
    return ` ${JSON.stringify(extra)}`;
  } catch {
    return ' [unserializable log context]';
  }
}

function write(level, message, extra) {
  const prefix = `[${stamp()}] [${LEVELS[level] || 'INFO'}]`;
  const line = `${prefix} ${message}${formatExtra(extra)}`;
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

module.exports = {
  info: (message, extra) => write('info', message, extra),
  warn: (message, extra) => write('warn', message, extra),
  error: (message, extra) => write('error', message, extra),
};
