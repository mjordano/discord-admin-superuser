const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('suggest-manage')
    .setDescription('Approve or deny a player suggestion')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption(option =>
      option.setName('message_id')
        .setDescription('Suggestion message ID')
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName('status')
        .setDescription('New status for the suggestion')
        .setRequired(true)
        .addChoices(
          { name: '✅ Accept (Approved)', value: 'accepted' },
          { name: '❌ Deny (Rejected)', value: 'denied' }
        )
    )
    .addStringOption(option =>
      option.setName('reason')
        .setDescription('Reason for accepting or denying the suggestion')
        .setRequired(false)
    ),

  async execute(interaction, client) {
    const messageId = interaction.options.getString('message_id');
    const status = interaction.options.getString('status');
    const reason = interaction.options.getString('reason') || 'No reason provided.';

    const suggestion = await client.suggestionManager.manageSuggestion(
      messageId,
      status,
      reason,
      interaction.user
    );

    if (!suggestion) {
      return interaction.reply({
        content: '❌ Suggestion with that message ID was not found.',
        ephemeral: true
      });
    }

    const statusText = status === 'accepted' ? 'accepted' : 'denied';
    return interaction.reply({
      content: `✅ Suggestion successfully marked as **${statusText}**!`,
      ephemeral: true
    });
  }
};
