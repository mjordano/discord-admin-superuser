const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

function getConfig() {
  const configPath = path.join(__dirname, '..', '..', '..', 'config.json');
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('about')
    .setDescription('Display information about the bot and server'),

  async execute(interaction, client) {
    const config = getConfig();
    const serverIp = process.env.MINECRAFT_IP || process.env.MC_IP || config.serverIp || 'play.example.com';

    const embed = new EmbedBuilder()
      .setTitle(`🏰 ${config.serverName} | Bot Information`)
      .setColor(config.embedColor || '#00FF88')
      .setThumbnail(client.user.displayAvatarURL())
      .setDescription(
        `Official Discord Bot for the **${config.serverName}** Community.\n\n` +
        `🌐 **Server IP:** \`${serverIp}\`\n` +
        `📶 **Latency:** \`${client.ws.ping}ms\`\n` +
        `👥 **Serving:** \`${interaction.guild.memberCount} members\``
      )
      .setFooter({ text: `${config.serverName} Bot` })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }
};
