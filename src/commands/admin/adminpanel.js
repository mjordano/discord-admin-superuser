const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');
const fs = require('fs');
const path = require('path');

function getConfig() {
  const configPath = path.join(__dirname, '..', '..', '..', 'config.json');
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

function saveConfig(cfg) {
  const configPath = path.join(__dirname, '..', '..', '..', 'config.json');
  fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2), 'utf-8');
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('adminpanel')
    .setDescription('Open the administrator control dashboard')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction, client) {
    const config = getConfig();

    const embed = new EmbedBuilder()
      .setTitle(`🛡️ ${config.serverName} | Admin Control Panel`)
      .setColor(config.embedColor || '#00FF88')
      .setDescription(
        `Welcome to the **${config.serverName}** administrator dashboard!\n\n` +
        `📊 **System Status:**\n` +
        `• 🛡️ Anti-Spam / Anti-Ad: **${config.antiSpam.enabled ? '🟢 ENABLED' : '🔴 DISABLED'}**\n` +
        `• 🚫 IP Address Blocker: **${config.antiSpam.blockIPs ? '🟢 ENABLED' : '🔴 DISABLED'}**\n` +
        `• 🔗 Discord Invite Blocker: **${config.antiSpam.blockInvites ? '🟢 ENABLED' : '🔴 DISABLED'}**\n` +
        `• 👥 Total Members: **${interaction.guild.memberCount}**\n` +
        `• 📶 Bot Latency: **${client.ws.ping}ms**\n\n` +
        `Use the quick action buttons below to manage server protection.`
      )
      .setFooter({ text: `${config.serverName} Administration` })
      .setTimestamp();

    const row1 = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('admin_toggle_antispam')
        .setLabel(`Anti-Spam: ${config.antiSpam.enabled ? 'DISABLE' : 'ENABLE'}`)
        .setStyle(config.antiSpam.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
        .setEmoji('🛡️'),
      new ButtonBuilder()
        .setCustomId('admin_lock_channel')
        .setLabel('Lock Chat')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('🔒'),
      new ButtonBuilder()
        .setCustomId('admin_unlock_channel')
        .setLabel('Unlock Chat')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('🔓')
    );

    const row2 = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('admin_purge_messages')
        .setLabel('Purge 25 Messages')
        .setStyle(ButtonStyle.Danger)
        .setEmoji('🧹'),
      new ButtonBuilder()
        .setCustomId('admin_refresh_panel')
        .setLabel('Refresh Panel')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('🔄')
    );

    return interaction.reply({
      embeds: [embed],
      components: [row1, row2],
      ephemeral: true
    });
  },

  async handleAdminButtons(interaction, client) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({ content: '❌ You do not have administrator permissions!', ephemeral: true });
    }

    const config = getConfig();

    // 1. Toggle Anti-Spam
    if (interaction.customId === 'admin_toggle_antispam') {
      config.antiSpam.enabled = !config.antiSpam.enabled;
      saveConfig(config);

      return interaction.reply({
        content: `🛡️ Anti-Spam and Anti-Advertising protection is now: **${config.antiSpam.enabled ? 'ENABLED' : 'DISABLED'}**!`,
        ephemeral: true
      });
    }

    // 2. Lock Channel
    if (interaction.customId === 'admin_lock_channel') {
      try {
        await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
          SendMessages: false
        });
        await interaction.channel.send('🔒 **This channel has been locked by an administrator!**');
        return interaction.reply({ content: 'Channel has been locked successfully.', ephemeral: true });
      } catch (e) {
        return interaction.reply({ content: 'Failed to lock channel.', ephemeral: true });
      }
    }

    // 3. Unlock Channel
    if (interaction.customId === 'admin_unlock_channel') {
      try {
        await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
          SendMessages: null
        });
        await interaction.channel.send('🔓 **This channel has been unlocked!**');
        return interaction.reply({ content: 'Channel has been unlocked successfully.', ephemeral: true });
      } catch (e) {
        return interaction.reply({ content: 'Failed to unlock channel.', ephemeral: true });
      }
    }

    // 4. Purge Messages
    if (interaction.customId === 'admin_purge_messages') {
      try {
        const deleted = await interaction.channel.bulkDelete(25, true);
        return interaction.reply({
          content: `🧹 Successfully deleted **${deleted.size}** messages!`,
          ephemeral: true
        });
      } catch (e) {
        return interaction.reply({ content: 'Error: Cannot delete messages older than 14 days.', ephemeral: true });
      }
    }

    // 5. Refresh
    if (interaction.customId === 'admin_refresh_panel') {
      const embed = new EmbedBuilder()
        .setTitle(`🛡️ ${config.serverName} | Admin Control Panel`)
        .setColor(config.embedColor || '#00FF88')
        .setDescription(
          `Welcome to the **${config.serverName}** administrator dashboard!\n\n` +
          `📊 **System Status:**\n` +
          `• 🛡️ Anti-Spam / Anti-Ad: **${config.antiSpam.enabled ? '🟢 ENABLED' : '🔴 DISABLED'}**\n` +
          `• 🚫 IP Address Blocker: **${config.antiSpam.blockIPs ? '🟢 ENABLED' : '🔴 DISABLED'}**\n` +
          `• 🔗 Discord Invite Blocker: **${config.antiSpam.blockInvites ? '🟢 ENABLED' : '🔴 DISABLED'}**\n` +
          `• 👥 Total Members: **${interaction.guild.memberCount}**\n` +
          `• 📶 Bot Latency: **${client.ws.ping}ms**\n\n` +
          `Use the quick action buttons below to manage server protection.`
        )
        .setFooter({ text: `${config.serverName} Administration` })
        .setTimestamp();

      const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('admin_toggle_antispam')
          .setLabel(`Anti-Spam: ${config.antiSpam.enabled ? 'DISABLE' : 'ENABLE'}`)
          .setStyle(config.antiSpam.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
          .setEmoji('🛡️'),
        new ButtonBuilder()
          .setCustomId('admin_lock_channel')
          .setLabel('Lock Chat')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji('🔒'),
        new ButtonBuilder()
          .setCustomId('admin_unlock_channel')
          .setLabel('Unlock Chat')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji('🔓')
      );

      return interaction.update({ embeds: [embed], components: [row1, interaction.message.components[1]] });
    }
  }
};
