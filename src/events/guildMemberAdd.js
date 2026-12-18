const { EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

function getConfig() {
  const configPath = path.join(__dirname, '..', '..', 'config.json');
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

module.exports = {
  name: 'guildMemberAdd',
  async execute(member, client) {
    const config = getConfig();
    const serverIp = process.env.MINECRAFT_IP || process.env.MC_IP || config.serverIp || 'play.example.com';

    // 1. Auto-Role assignment if configured
    if (config.roles.autoRoleId) {
      try {
        const role = member.guild.roles.cache.get(config.roles.autoRoleId);
        if (role) {
          await member.roles.add(role);
        }
      } catch (err) {
        console.error(`Could not assign auto-role to ${member.user.tag}:`, err.message);
      }
    }

    // 2. Welcome Message in configured welcome channel
    if (!config.channels.welcomeChannelId) return;

    const welcomeChannel = member.guild.channels.cache.get(config.channels.welcomeChannelId);
    if (!welcomeChannel) return;

    const welcomeEmbed = new EmbedBuilder()
      .setTitle(`👋 Welcome to ${config.serverName}!`)
      .setColor(config.embedColor || '#00FF88')
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
      .setDescription(
        `Welcome ${member}, we're excited to have you here!\n\n` +
        `🏰 **Minecraft Server:** \`${serverIp}\`\n` +
        `📖 Please review the server rules before jumping in.\n` +
        `🎫 For support or inquiries, feel free to open a ticket.\n\n` +
        `🎮 Have fun and enjoy your adventure!`
      )
      .addFields(
        { name: '👥 Member Count', value: `\`#${member.guild.memberCount}\``, inline: true },
        { name: '🌐 Server IP', value: `\`${serverIp}\``, inline: true }
      )
      .setImage(config.footerIconUrl || null)
      .setFooter({ text: `${config.serverName} Minecraft Community` })
      .setTimestamp();

    try {
      await welcomeChannel.send({
        content: `👋 Welcome ${member}!`,
        embeds: [welcomeEmbed]
      });
    } catch (err) {
      console.error('Error sending welcome message:', err);
    }
  }
};
