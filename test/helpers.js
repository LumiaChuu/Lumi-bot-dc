/**
 * Helper untuk membuat objek message Discord palsu.
 */
function makeMessage(overrides = {}) {
  const replies = [];
  const channelSends = [];
  const reactions = [];
  const message = {
    id: 'msg1',
    content: '',
    author: { id: 'user1', username: 'Tester', bot: false, send: async () => {} },
    client: { ws: { ping: 42 }, uptime: 1000, guilds: { cache: new Map() }, users: { cache: new Map() } },
    guild: null,
    member: null,
    channel: {
      id: 'chan1',
      send: async (payload) => {
        channelSends.push(payload);
        return {
          react: async (emoji) => { reactions.push(emoji); },
          edit: async () => {},
          createdTimestamp: Date.now(),
        };
      },
    },
    reply: async (payload) => {
      replies.push(payload);
      return {
        react: async (emoji) => { reactions.push(emoji); },
        edit: async () => {},
        createdTimestamp: Date.now(),
      };
    },
    delete: async () => true,
    createdTimestamp: Date.now(),
    ...overrides,
  };
  message.replies = replies;
  message.channelSends = channelSends;
  message.reactions = reactions;
  return message;
}

module.exports = { makeMessage };