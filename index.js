require('dotenv').config();
const { Client, GatewayIntentBits, Collection, Partials } = require('discord.js');
const fs = require('fs');
const path = require('path');

// Anti-crash protection: Prevents the bot process from shutting down on unexpected Discord API errors
process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ Unhandled Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('⚠️ Uncaught Exception:', err);
});

const GiveawayManager = require('./src/utils/giveawayManager');
const TicketManager = require('./src/utils/ticketManager');
const SuggestionManager = require('./src/utils/suggestionManager');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessageReactions
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

// Managers initialization
client.commands = new Collection();
client.giveawayManager = new GiveawayManager(client);
client.ticketManager = new TicketManager(client);
client.suggestionManager = new SuggestionManager(client);

// Command loading
function loadCommands(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      loadCommands(fullPath);
    } else if (file.endsWith('.js')) {
      const command = require(fullPath);
      if (command.data && command.execute) {
        client.commands.set(command.data.name, command);
      }
    }
  }
}

const commandsPath = path.join(__dirname, 'src', 'commands');
loadCommands(commandsPath);

// Event loading
const eventsPath = path.join(__dirname, 'src', 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
  const filePath = path.join(eventsPath, file);
  const event = require(filePath);
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, client));
  } else {
    client.on(event.name, (...args) => event.execute(...args, client));
  }
}

// Config validation and login
if (!process.env.DISCORD_TOKEN || process.env.DISCORD_TOKEN === 'your_bot_token_here') {
  console.log('---------------------------------------------------------');
  console.log('⚠️  WARNING: DISCORD_TOKEN is not configured in .env!');
  console.log('Please open .env and set your bot token.');
  console.log('---------------------------------------------------------');
} else {
  client.login(process.env.DISCORD_TOKEN).catch(err => {
    console.error('❌ Error logging in to Discord:', err.message);
  });
}
