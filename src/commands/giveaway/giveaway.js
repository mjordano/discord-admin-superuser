const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const ms = require('ms');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Manage server giveaways and rewards')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(subcommand =>
      subcommand
        .setName('start')
        .setDescription('Start a new giveaway')
        .addStringOption(option =>
          option.setName('duration')
            .setDescription('Giveaway duration (e.g. 10m, 1h, 1d, 3d)')
            .setRequired(true)
        )
        .addIntegerOption(option =>
          option.setName('winners')
            .setDescription('Number of winners')
            .setRequired(true)
            .setMinValue(1)
        )
        .addStringOption(option =>
          option.setName('prize')
            .setDescription('Prize description (e.g. VIP Rank, 1000 Coins, Steam Key)')
            .setRequired(true)
        )
        .addChannelOption(option =>
          option.setName('channel')
            .setDescription('Channel where the giveaway will be hosted (defaults to current channel)')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(false)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('reroll')
        .setDescription('Pick a new winner for an ended giveaway')
        .addStringOption(option =>
          option.setName('message_id')
            .setDescription('Message ID of the ended giveaway')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('end')
        .setDescription('End a giveaway immediately and choose winners')
        .addStringOption(option =>
          option.setName('message_id')
            .setDescription('Message ID of the active giveaway')
            .setRequired(true)
        )
    ),

  async execute(interaction, client) {
    const subcommand = interaction.options.getSubcommand();
    const giveawayManager = client.giveawayManager;

    if (subcommand === 'start') {
      const durationStr = interaction.options.getString('duration');
      const winnerCount = interaction.options.getInteger('winners');
      const prize = interaction.options.getString('prize');
      const targetChannel = interaction.options.getChannel('channel') || interaction.channel;

      const durationMs = ms(durationStr);
      if (!durationMs || durationMs < 5000) {
        return interaction.reply({
          content: '❌ Invalid duration format! Please use formats like `10m`, `1h`, `2d`.',
          ephemeral: true
        });
      }

      await interaction.reply({ content: '⏳ Starting giveaway...', ephemeral: true });

      try {
        const msg = await giveawayManager.createGiveaway({
          channel: targetChannel,
          prize,
          durationMs,
          winnerCount,
          hostedBy: interaction.user
        });

        return interaction.editReply({
          content: `🎉 Giveaway for **${prize}** has been successfully started in ${targetChannel}! (Message ID: \`${msg.id}\`)`
        });
      } catch (err) {
        console.error(err);
        return interaction.editReply({
          content: '❌ An error occurred while creating the giveaway.'
        });
      }
    }

    if (subcommand === 'reroll') {
      const messageId = interaction.options.getString('message_id');
      const result = await giveawayManager.reroll(messageId);

      if (!result) {
        return interaction.reply({
          content: '❌ Giveaway with that message ID was not found.',
          ephemeral: true
        });
      }

      const { giveaway, newWinners } = result;
      if (newWinners.length === 0) {
        return interaction.reply({
          content: '😕 There are not enough valid participants to reroll.',
          ephemeral: true
        });
      }

      const mentions = newWinners.map(w => `<@${w}>`).join(', ');
      const channel = await client.channels.fetch(giveaway.channelId);
      if (channel) {
        channel.send(`🎉 **New winner(s)** for **${giveaway.prize}**: ${mentions}! Congratulations!`);
      }

      return interaction.reply({
        content: `✅ New winner(s) picked: ${mentions}`,
        ephemeral: true
      });
    }

    if (subcommand === 'end') {
      const messageId = interaction.options.getString('message_id');
      const giveaway = giveawayManager.giveaways.find(g => g.messageId === messageId);

      if (!giveaway) {
        return interaction.reply({
          content: '❌ Giveaway with that ID was not found.',
          ephemeral: true
        });
      }

      if (giveaway.ended) {
        return interaction.reply({
          content: 'ℹ️ This giveaway has already ended.',
          ephemeral: true
        });
      }

      await giveawayManager.endGiveaway(giveaway);
      return interaction.reply({
        content: '✅ Giveaway manually ended and winners announced.',
        ephemeral: true
      });
    }
  }
};
