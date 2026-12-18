const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { loadData, saveData } = require('./storage');
const fs = require('fs');
const path = require('path');

function getConfig() {
  const configPath = path.join(__dirname, '..', '..', 'config.json');
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

class SuggestionManager {
  constructor(client) {
    this.client = client;
    this.suggestions = loadData('suggestions', []);
  }

  async createSuggestion({ guild, channel, user, suggestionText }) {
    const config = getConfig();

    const embed = new EmbedBuilder()
      .setAuthor({ name: `Suggestion by: ${user.tag}`, iconURL: user.displayAvatarURL() })
      .setTitle('💡 New Server Suggestion')
      .setColor('#3498DB')
      .setDescription(suggestionText)
      .addFields(
        { name: '📊 Status', value: '⏳ **Under Review**', inline: false },
        { name: '👍 Upvotes', value: '`0`', inline: true },
        { name: '👎 Downvotes', value: '`0`', inline: true }
      )
      .setFooter({ text: `${config.serverName} Suggestions` })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('suggest_upvote')
        .setLabel('0')
        .setEmoji('👍')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId('suggest_downvote')
        .setLabel('0')
        .setEmoji('👎')
        .setStyle(ButtonStyle.Danger)
    );

    const message = await channel.send({ embeds: [embed], components: [row] });

    const suggestionData = {
      messageId: message.id,
      channelId: channel.id,
      guildId: guild.id,
      userId: user.id,
      text: suggestionText,
      status: 'pending', // pending, accepted, denied
      upvotes: [],
      downvotes: []
    };

    this.suggestions.push(suggestionData);
    saveData('suggestions', this.suggestions);

    return message;
  }

  async handleButton(interaction) {
    if (interaction.customId !== 'suggest_upvote' && interaction.customId !== 'suggest_downvote') return;

    const suggestion = this.suggestions.find(s => s.messageId === interaction.message.id);
    if (!suggestion) {
      return interaction.reply({ content: '❌ Suggestion not found in database.', ephemeral: true });
    }

    if (suggestion.status !== 'pending') {
      return interaction.reply({ content: '🔒 This suggestion has already been reviewed and voting is closed.', ephemeral: true });
    }

    const userId = interaction.user.id;
    const isUpvote = interaction.customId === 'suggest_upvote';

    if (isUpvote) {
      if (suggestion.upvotes.includes(userId)) {
        suggestion.upvotes = suggestion.upvotes.filter(id => id !== userId);
        await interaction.reply({ content: 'You removed your upvote.', ephemeral: true });
      } else {
        suggestion.upvotes.push(userId);
        suggestion.downvotes = suggestion.downvotes.filter(id => id !== userId);
        await interaction.reply({ content: 'You **upvoted** this suggestion! 👍', ephemeral: true });
      }
    } else {
      if (suggestion.downvotes.includes(userId)) {
        suggestion.downvotes = suggestion.downvotes.filter(id => id !== userId);
        await interaction.reply({ content: 'You removed your downvote.', ephemeral: true });
      } else {
        suggestion.downvotes.push(userId);
        suggestion.upvotes = suggestion.upvotes.filter(id => id !== userId);
        await interaction.reply({ content: 'You **downvoted** this suggestion! 👎', ephemeral: true });
      }
    }

    saveData('suggestions', this.suggestions);
    await this.updateEmbed(interaction.message, suggestion);
  }

  async updateEmbed(message, suggestion) {
    try {
      const config = getConfig();
      const embed = EmbedBuilder.from(message.embeds[0]);

      let statusText = '⏳ **Under Review**';
      let color = '#3498DB';

      if (suggestion.status === 'accepted') {
        statusText = '✅ **Approved!** ' + (suggestion.reason ? `\n*Reason:* ${suggestion.reason}` : '');
        color = '#2ECC71';
      } else if (suggestion.status === 'denied') {
        statusText = '❌ **Denied!** ' + (suggestion.reason ? `\n*Reason:* ${suggestion.reason}` : '');
        color = '#E74C3C';
      }

      embed.setColor(color);
      embed.setFields(
        { name: '📊 Status', value: statusText, inline: false },
        { name: '👍 Upvotes', value: `\`${suggestion.upvotes.length}\``, inline: true },
        { name: '👎 Downvotes', value: `\`${suggestion.downvotes.length}\``, inline: true }
      );

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('suggest_upvote')
          .setLabel(`${suggestion.upvotes.length}`)
          .setEmoji('👍')
          .setStyle(ButtonStyle.Success)
          .setDisabled(suggestion.status !== 'pending'),
        new ButtonBuilder()
          .setCustomId('suggest_downvote')
          .setLabel(`${suggestion.downvotes.length}`)
          .setEmoji('👎')
          .setStyle(ButtonStyle.Danger)
          .setDisabled(suggestion.status !== 'pending')
      );

      await message.edit({ embeds: [embed], components: [row] });
    } catch (e) {
      console.error('Error updating suggestion embed:', e.message);
    }
  }

  async manageSuggestion(messageId, status, reason, staffUser) {
    const suggestion = this.suggestions.find(s => s.messageId === messageId);
    if (!suggestion) return null;

    suggestion.status = status;
    suggestion.reason = reason;
    suggestion.managedBy = staffUser.id;
    saveData('suggestions', this.suggestions);

    const channel = await this.client.channels.fetch(suggestion.channelId);
    if (channel) {
      const message = await channel.messages.fetch(suggestion.messageId);
      if (message) {
        await this.updateEmbed(message, suggestion);
      }
    }
    return suggestion;
  }
}

module.exports = SuggestionManager;
