const LEVELS = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100
};

function resolveThreshold() {
  const raw = String(process.env.LOG_LEVEL || "info").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(LEVELS, raw) ? LEVELS[raw] : LEVELS.info;
}

// Les objets Error ne se sérialisent pas nativement en JSON (ils donnent "{}") :
// on les aplatit en { message, stack } pour garder l'information dans les logs.
function serialize(value) {
  if (value instanceof Error) {
    return { message: value.message, stack: value.stack };
  }
  if (Array.isArray(value)) {
    return value.map(serialize);
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, entry] of Object.entries(value)) out[key] = serialize(entry);
    return out;
  }
  return value;
}

export function createLogger(scope = "server") {
  const threshold = resolveThreshold();

  function write(level, message, fields = {}) {
    if (LEVELS[level] < threshold) return;

    const entry = {
      time: new Date().toISOString(),
      level,
      scope,
      message,
      ...serialize(fields)
    };
    const line = `${JSON.stringify(entry)}\n`;
    const stream = level === "error" || level === "warn" ? process.stderr : process.stdout;
    stream.write(line);
  }

  return {
    debug: (message, fields) => write("debug", message, fields),
    info: (message, fields) => write("info", message, fields),
    warn: (message, fields) => write("warn", message, fields),
    error: (message, fields) => write("error", message, fields)
  };
}

export const logger = createLogger("server");
