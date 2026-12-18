const { REST, Routes, ActivityType } = require('discord.js');
const fs = require('fs');
const path = require('path');

function getConfig() {
  const configPath = path.join(__dirname, '..', '..', 'config.json');
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    const config = getConfig();
    const serverIp = process.env.MINECRAFT_IP || process.env.MC_IP || config.serverIp || 'play.example.com';

    console.log(`===============================================`);
    console.log(`🤖 Bot successfully connected as: ${client.user.tag}`);
    console.log(`🏰 Minecraft Server: ${config.serverName}`);
    console.log(`📡 IP: ${serverIp}`);
    console.log(`===============================================`);

    // Custom status displaying only the IP without "Playing"
    client.user.setPresence({
      activities: [
        {
          name: serverIp,
          type: ActivityType.Custom,
          state: serverIp
        }
      ],
      status: 'online'
    });

    // Initialize giveaway manager loop
    client.giveawayManager.init();

    // Register slash commands
    const commands = [];
    for (const cmd of client.commands.values()) {
      commands.push(cmd.data.toJSON());
    }

    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

    try {
      console.log(`⏳ Registering ${commands.length} slash commands...`);

      if (process.env.GUILD_ID) {
        // Fast instant guild command registration
        await rest.put(
          Routes.applicationGuildCommands(process.env.CLIENT_ID || client.user.id, process.env.GUILD_ID),
          { body: commands }
        );
        console.log(`✅ Slash commands registered instantly to guild (${process.env.GUILD_ID})!`);
      } else {
        // Global command registration (may take up to 1h to propagate)
        await rest.put(
          Routes.applicationCommands(process.env.CLIENT_ID || client.user.id),
          { body: commands }
        );
        console.log(`✅ Global slash commands registered!`);
      }
    } catch (error) {
      console.error('Error registering slash commands:', error);
    }
  }
};
