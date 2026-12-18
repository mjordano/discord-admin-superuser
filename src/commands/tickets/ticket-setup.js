const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket-setup')
    .setDescription('Set up the interactive support ticket panel in a specified channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption(option =>
      option.setName('channel')
        .setDescription('Channel where the ticket panel will be sent (defaults to current channel)')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(false)
    ),

  async execute(interaction, client) {
    const targetChannel = interaction.options.getChannel('channel') || interaction.channel;

    try {
      await client.ticketManager.sendSetupPanel(targetChannel);
      return interaction.reply({
        content: `✅ Ticket support panel successfully deployed in ${targetChannel}!`,
        ephemeral: true
      });
    } catch (err) {
      console.error('Error deploying ticket panel:', err);
      return interaction.reply({
        content: `❌ Error setting up ticket panel. Please check bot permissions!`,
        ephemeral: true
      });
    }
  }
};
