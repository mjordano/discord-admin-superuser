const { handleAntiSpam } = require('../utils/antiSpam');
const fs = require('fs');
const path = require('path');

function getConfig() {
  const configPath = path.join(__dirname, '..', '..', 'config.json');
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

module.exports = {
  name: 'messageCreate',
  async execute(message, client) {
    if (!message.guild || message.author.bot) return;

    // 1. Anti-Spam / Anti-Invite / Anti-IP filter
    const wasBlocked = await handleAntiSpam(message);
    if (wasBlocked) return;

    // 2. Automatsko pretvaranje poruka u predloge ukoliko je poslata u suggestions kanal
    const config = getConfig();
    if (config.channels.suggestionsChannelId && message.channel.id === config.channels.suggestionsChannelId) {
      const content = message.content.trim();
      if (!content) return;

      try {
        await message.delete();
        await client.suggestionManager.createSuggestion({
          guild: message.guild,
          channel: message.channel,
          user: message.author,
          suggestionText: content
        });
      } catch (err) {
        console.error('Greška pri automatskom kreiranju predloga:', err);
      }
    }
  }
};
