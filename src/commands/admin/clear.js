const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('clear')
    .setDescription('Bulk delete messages from the current channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(option =>
      option.setName('amount')
        .setDescription('Number of messages to delete (1 to 100)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)
    ),

  async execute(interaction) {
    const amount = interaction.options.getInteger('amount');

    try {
      const messages = await interaction.channel.bulkDelete(amount, true);
      return interaction.reply({
        content: `🧹 Successfully deleted **${messages.size}** messages!`,
        ephemeral: true
      });
    } catch (err) {
      return interaction.reply({
        content: `❌ An error occurred. Messages older than 14 days cannot be bulk deleted due to Discord restrictions.`,
        ephemeral: true
      });
    }
  }
};
