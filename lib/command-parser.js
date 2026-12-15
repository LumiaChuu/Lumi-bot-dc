/**
 * Parse command prefix and bot mentions without throwing on empty messages.
 * Returns null for messages that are not commands.
 */
function parseCommandMessage(content, botId, prefix = '!') {
  if (typeof content !== 'string' || content.length === 0) return null;

  let body = content;
  if (botId) {
    const mentionPrefixes = [`<@${botId}>`, `<@!${botId}>`];
    const mention = mentionPrefixes.find((candidate) => body.startsWith(candidate));
    if (mention) {
      body = body.slice(mention.length).trim();
    } else if (body.startsWith(prefix)) {
      body = body.slice(prefix.length).trim();
    } else {
      return null;
    }
  } else if (body.startsWith(prefix)) {
    body = body.slice(prefix.length).trim();
  } else {
    return null;
  }

  if (!body) return null;
  const parts = body.split(/\s+/).filter(Boolean);
  const cmdName = parts.shift()?.toLowerCase();
  if (!cmdName) return null;
  return { cmdName, args: parts };
}

module.exports = { parseCommandMessage };
