const { SlashCommandBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

function getConfig() {
  const configPath = path.join(__dirname, '..', '..', '..', 'config.json');
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('suggest')
    .setDescription('Submit a suggestion or new idea for the server')
    .addStringOption(option =>
      option.setName('idea')
        .setDescription('Your detailed suggestion for the server')
        .setRequired(true)
    ),

  async execute(interaction, client) {
    const config = getConfig();
    const suggestionText = interaction.options.getString('idea');

    let targetChannel = interaction.channel;
    if (config.channels.suggestionsChannelId) {
      const configuredChannel = interaction.guild.channels.cache.get(config.channels.suggestionsChannelId);
      if (configuredChannel) {
        targetChannel = configuredChannel;
      }
    }

    try {
      await client.suggestionManager.createSuggestion({
        guild: interaction.guild,
        channel: targetChannel,
        user: interaction.user,
        suggestionText
      });

      return interaction.reply({
        content: `✅ Your suggestion has been posted to ${targetChannel}! Members can now vote.`,
        ephemeral: true
      });
    } catch (err) {
      console.error('Error creating suggestion:', err);
      return interaction.reply({
        content: '❌ An error occurred while submitting your suggestion.',
        ephemeral: true
      });
    }
  }
};
