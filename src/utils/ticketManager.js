const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionFlagsBits,
  StringSelectMenuBuilder
} = require('discord.js');
const { loadData, saveData } = require('./storage');
const fs = require('fs');
const path = require('path');

function getConfig() {
  const configPath = path.join(__dirname, '..', '..', 'config.json');
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

class TicketManager {
  constructor(client) {
    this.client = client;
    this.tickets = loadData('tickets', []);
  }

  async sendSetupPanel(channel) {
    const config = getConfig();

    const embed = new EmbedBuilder()
      .setTitle(`🎫 ${config.serverName} Support | Open a Ticket`)
      .setColor(config.embedColor || '#00FF88')
      .setDescription(
        `Welcome to the **${config.serverName}** Minecraft Server Support Center!\n\n` +
        `If you need assistance, wish to report a player, or have questions regarding store ranks and purchases, please open a ticket below.\n\n` +
        `📌 **Ticket Guidelines:**\n` +
        `• Please do not ping staff unnecessarily; someone will assist you shortly.\n` +
        `• Describe your issue in detail and attach screenshots/evidence if available.\n` +
        `• Troll or spam tickets are strictly prohibited and will result in disciplinary actions.`
      )
      .setThumbnail(channel.guild.iconURL())
      .setFooter({ text: `${config.serverName} Ticket System` });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket_create_button')
        .setLabel('Open Ticket')
        .setEmoji('📩')
        .setStyle(ButtonStyle.Success)
    );

    return await channel.send({ embeds: [embed], components: [row] });
  }

  async handleButton(interaction) {
    const config = getConfig();

    // 1. Open Ticket Button
    if (interaction.customId === 'ticket_create_button') {
      const existingTicket = this.tickets.find(
        t => t.userId === interaction.user.id && t.guildId === interaction.guild.id && !t.closed
      );

      if (existingTicket) {
        return interaction.reply({
          content: `⚠️ You already have an active ticket: <#${existingTicket.channelId}>! Please resolve it before creating a new one.`,
          ephemeral: true
        });
      }

      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('ticket_category_select')
        .setPlaceholder('Select a ticket category...')
        .addOptions([
          {
            label: 'General Help / Question',
            description: 'Questions regarding server commands, rules, and gameplay',
            value: 'general',
            emoji: '❓'
          },
          {
            label: 'Report a Player / Cheater',
            description: 'Report rule breaking, hacking, or toxicity',
            value: 'report',
            emoji: '🚨'
          },
          {
            label: 'Donations / Store / Ranks',
            description: 'Billing help, rank purchases, and store inquiries',
            value: 'shop',
            emoji: '💎'
          },
          {
            label: 'Bug Report / Technical Issue',
            description: 'Report game bugs, glitches, or technical problems',
            value: 'bug',
            emoji: '⚙️'
          }
        ]);

      const row = new ActionRowBuilder().addComponents(selectMenu);

      return interaction.reply({
        content: 'Please choose a category for your ticket:',
        components: [row],
        ephemeral: true
      });
    }

    // 2. Close Ticket Button
    if (interaction.customId === 'ticket_close_button') {
      const ticket = this.tickets.find(t => t.channelId === interaction.channel.id && !t.closed);
      if (!ticket) {
        return interaction.reply({ content: '❌ This channel is not recognized as an active ticket.', ephemeral: true });
      }

      await interaction.reply({
        content: `🔒 Ticket closed by ${interaction.user}. This channel will be deleted in **5 seconds**...`
      });

      ticket.closed = true;
      ticket.closedAt = Date.now();
      ticket.closedBy = interaction.user.id;
      saveData('tickets', this.tickets);

      this.sendLog(interaction.channel, ticket, interaction.user);

      setTimeout(async () => {
        try {
          await interaction.channel.delete();
        } catch (err) {
          console.error('Error deleting ticket channel:', err.message);
        }
      }, 5000);
      return;
    }

    // 3. Claim Ticket Button
    if (interaction.customId === 'ticket_claim_button') {
      const member = interaction.member;
      const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
      const isSupport = config.roles.supportRoleId && member.roles.cache.has(config.roles.supportRoleId);

      if (!isAdmin && !isSupport) {
        return interaction.reply({ content: '❌ Only staff members can claim tickets.', ephemeral: true });
      }

      await interaction.reply({
        content: `👋 Staff member ${interaction.user} has claimed this ticket and will be handling your request.`
      });
    }
  }

  async handleSelectMenu(interaction) {
    if (interaction.customId !== 'ticket_category_select') return;

    const category = interaction.values[0];
    const user = interaction.user;
    const guild = interaction.guild;
    const config = getConfig();

    const categoryLabels = {
      general: 'Help',
      report: 'Report',
      shop: 'Store',
      bug: 'Bug'
    };

    const typeName = categoryLabels[category] || 'Support';
    const channelName = `ticket-${typeName.toLowerCase()}-${user.username}`.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 30);

    const permissionOverwrites = [
      {
        id: guild.id,
        deny: [PermissionFlagsBits.ViewChannel]
      },
      {
        id: user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.AttachFiles,
          PermissionFlagsBits.EmbedLinks
        ]
      },
      {
        id: this.client.user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ManageChannels,
          PermissionFlagsBits.ManageMessages
        ]
      }
    ];

    if (config.roles.supportRoleId) {
      permissionOverwrites.push({
        id: config.roles.supportRoleId,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.AttachFiles
        ]
      });
    }

    if (config.roles.adminRoleId) {
      permissionOverwrites.push({
        id: config.roles.adminRoleId,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.AttachFiles
        ]
      });
    }

    let parentCategory = null;
    if (config.channels.ticketCategoryId) {
      parentCategory = config.channels.ticketCategoryId;
    }

    try {
      const ticketChannel = await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        parent: parentCategory,
        permissionOverwrites
      });

      const ticketRecord = {
        channelId: ticketChannel.id,
        guildId: guild.id,
        userId: user.id,
        category: typeName,
        createdAt: Date.now(),
        closed: false
      };

      this.tickets.push(ticketRecord);
      saveData('tickets', this.tickets);

      const welcomeEmbed = new EmbedBuilder()
        .setTitle(`🎫 ${config.serverName} Ticket | ${typeName}`)
        .setColor(config.embedColor || '#00FF88')
        .setDescription(
          `Hello ${user}!\n\n` +
          `Your ticket for **${typeName}** has been created.\n` +
          `Please provide full details about your request or issue below.\n\n` +
          `A staff member will assist you shortly.`
        )
        .addFields(
          { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
          { name: 'Category', value: typeName, inline: true }
        )
        .setFooter({ text: `${config.serverName} Support` })
        .setTimestamp();

      const actionRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket_close_button')
          .setLabel('Close Ticket')
          .setEmoji('🔒')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId('ticket_claim_button')
          .setLabel('Claim Ticket')
          .setEmoji('✋')
          .setStyle(ButtonStyle.Primary)
      );

      const staffPing = config.roles.supportRoleId ? `<@&${config.roles.supportRoleId}> ` : '';
      await ticketChannel.send({
        content: `${staffPing}${user}`,
        embeds: [welcomeEmbed],
        components: [actionRow]
      });

      await interaction.update({
        content: `✅ Your ticket has been created: ${ticketChannel}!`,
        components: []
      });
    } catch (err) {
      console.error('Error creating ticket:', err);
      await interaction.update({
        content: `❌ An error occurred while creating the ticket channel. Please verify bot permissions!`,
        components: []
      });
    }
  }

  async sendLog(channel, ticket, closedByUser) {
    const config = getConfig();
    if (!config.channels.logChannelId) return;

    try {
      const logChannel = channel.guild.channels.cache.get(config.channels.logChannelId);
      if (!logChannel) return;

      const logEmbed = new EmbedBuilder()
        .setTitle('📑 Ticket Closed')
        .setColor('#FFAA00')
        .addFields(
          { name: 'User', value: `<@${ticket.userId}> (${ticket.userId})`, inline: true },
          { name: 'Closed By', value: `${closedByUser.tag} (${closedByUser.id})`, inline: true },
          { name: 'Category', value: ticket.category || 'General', inline: true },
          { name: 'Channel', value: channel.name, inline: false }
        )
        .setTimestamp()
        .setFooter({ text: `${config.serverName} Logs` });

      logChannel.send({ embeds: [logEmbed] });
    } catch (e) {}
  }
}

module.exports = TicketManager;
