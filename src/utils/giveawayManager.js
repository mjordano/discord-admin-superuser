const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ms = require('ms');
const { loadData, saveData } = require('./storage');
const fs = require('fs');
const path = require('path');

function getConfig() {
  const configPath = path.join(__dirname, '..', '..', 'config.json');
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

class GiveawayManager {
  constructor(client) {
    this.client = client;
    this.giveaways = loadData('giveaways', []);
    this.checkInterval = null;
  }

  init() {
    this.checkInterval = setInterval(() => {
      this.checkGiveaways();
    }, 5000);
  }

  async createGiveaway({ channel, prize, durationMs, winnerCount, hostedBy }) {
    const config = getConfig();
    const endAt = Date.now() + durationMs;

    const embed = new EmbedBuilder()
      .setTitle(`🎁 GIVEAWAY: ${prize}`)
      .setColor(config.embedColor || '#00FF88')
      .setDescription(
        `Click the button below to enter!\n\n` +
        `🏆 **Prize:** ${prize}\n` +
        `👑 **Winners:** ${winnerCount}\n` +
        `⏰ **Ends:** <t:${Math.floor(endAt / 1000)}:R> (<t:${Math.floor(endAt / 1000)}:f>)\n` +
        `🎉 **Hosted By:** ${hostedBy}\n\n` +
        `👥 **Entries:** \`0\``
      )
      .setFooter({ text: `${config.serverName} Giveaway`, iconURL: channel.guild.iconURL() })
      .setTimestamp(new Date(endAt));

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('giveaway_enter')
        .setLabel('Enter (0)')
        .setEmoji('🎉')
        .setStyle(ButtonStyle.Success)
    );

    const message = await channel.send({ embeds: [embed], components: [row] });

    const giveawayData = {
      messageId: message.id,
      channelId: channel.id,
      guildId: channel.guild.id,
      prize,
      winnerCount,
      endAt,
      hostedById: hostedBy.id,
      entries: [],
      ended: false
    };

    this.giveaways.push(giveawayData);
    saveData('giveaways', this.giveaways);

    return message;
  }

  async handleButton(interaction) {
    if (interaction.customId !== 'giveaway_enter') return;

    const giveaway = this.giveaways.find(g => g.messageId === interaction.message.id);
    if (!giveaway || giveaway.ended) {
      return interaction.reply({ content: '❌ This giveaway has ended or does not exist.', ephemeral: true });
    }

    const userId = interaction.user.id;
    const index = giveaway.entries.indexOf(userId);

    if (index === -1) {
      giveaway.entries.push(userId);
      saveData('giveaways', this.giveaways);
      await this.updateGiveawayMessage(giveaway);
      return interaction.reply({ content: '🎉 **You entered the giveaway!** Good luck!', ephemeral: true });
    } else {
      giveaway.entries.splice(index, 1);
      saveData('giveaways', this.giveaways);
      await this.updateGiveawayMessage(giveaway);
      return interaction.reply({ content: '👋 You removed your entry from this giveaway.', ephemeral: true });
    }
  }

  async updateGiveawayMessage(giveaway) {
    try {
      const channel = await this.client.channels.fetch(giveaway.channelId);
      if (!channel) return;
      const message = await channel.messages.fetch(giveaway.messageId);
      if (!message) return;

      const embed = EmbedBuilder.from(message.embeds[0]);
      embed.setDescription(
        `Click the button below to enter!\n\n` +
        `🏆 **Prize:** ${giveaway.prize}\n` +
        `👑 **Winners:** ${giveaway.winnerCount}\n` +
        `⏰ **Ends:** <t:${Math.floor(giveaway.endAt / 1000)}:R> (<t:${Math.floor(giveaway.endAt / 1000)}:f>)\n` +
        `🎉 **Hosted By:** <@${giveaway.hostedById}>\n\n` +
        `👥 **Entries:** \`${giveaway.entries.length}\``
      );

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('giveaway_enter')
          .setLabel(`Enter (${giveaway.entries.length})`)
          .setEmoji('🎉')
          .setStyle(ButtonStyle.Success)
      );

      await message.edit({ embeds: [embed], components: [row] });
    } catch (err) {
      console.error('Error updating giveaway message:', err.message);
    }
  }

  async checkGiveaways() {
    const now = Date.now();
    for (const g of this.giveaways) {
      if (!g.ended && g.endAt <= now) {
        await this.endGiveaway(g);
      }
    }
  }

  async endGiveaway(giveaway) {
    giveaway.ended = true;
    saveData('giveaways', this.giveaways);

    try {
      const channel = await this.client.channels.fetch(giveaway.channelId);
      if (!channel) return;
      const message = await channel.messages.fetch(giveaway.messageId);
      if (!message) return;

      const config = getConfig();
      const winners = this.pickWinners(giveaway.entries, giveaway.winnerCount);

      const winnerMentions = winners.length > 0 
        ? winners.map(w => `<@${w}>`).join(', ') 
        : 'No valid participants!';

      const endedEmbed = new EmbedBuilder()
        .setTitle(`🎉 GIVEAWAY ENDED: ${giveaway.prize}`)
        .setColor('#808080')
        .setDescription(
          `🏆 **Prize:** ${giveaway.prize}\n` +
          `👑 **Winner(s):** ${winnerMentions}\n` +
          `🎉 **Hosted By:** <@${giveaway.hostedById}>\n` +
          `👥 **Total Entries:** \`${giveaway.entries.length}\``
        )
        .setFooter({ text: `${config.serverName} Giveaway Ended` })
        .setTimestamp();

      const disabledRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('giveaway_ended')
          .setLabel(`Ended (${giveaway.entries.length})`)
          .setEmoji('🏁')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(true)
      );

      await message.edit({ embeds: [endedEmbed], components: [disabledRow] });

      if (winners.length > 0) {
        await channel.send({
          content: `🎉 Congratulations ${winnerMentions}! You won **${giveaway.prize}**!`
        });
      } else {
        await channel.send({
          content: `😕 Giveaway for **${giveaway.prize}** ended, but there were no valid entries.`
        });
      }
    } catch (e) {
      console.error('Error ending giveaway:', e.message);
    }
  }

  pickWinners(entries, count) {
    if (!entries || entries.length === 0) return [];
    const pool = [...new Set(entries)];
    const winners = [];
    const targetCount = Math.min(count, pool.length);

    for (let i = 0; i < targetCount; i++) {
      const randomIndex = Math.floor(Math.random() * pool.length);
      winners.push(pool.splice(randomIndex, 1)[0]);
    }

    return winners;
  }

  async reroll(messageId) {
    const giveaway = this.giveaways.find(g => g.messageId === messageId);
    if (!giveaway) return null;
    const newWinners = this.pickWinners(giveaway.entries, giveaway.winnerCount);
    return { giveaway, newWinners };
  }
}

module.exports = GiveawayManager;
