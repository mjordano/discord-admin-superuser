const adminPanelCommand = require('../commands/admin/adminpanel');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    // 1. Slash commands
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;

      try {
        await command.execute(interaction, client);
      } catch (error) {
        console.error(`Error executing command ${interaction.commandName}:`, error);
        const replyPayload = {
          content: '❌ An error occurred while executing this command!',
          ephemeral: true
        };
        try {
          if (interaction.replied) {
            await interaction.followUp(replyPayload).catch(() => {});
          } else if (interaction.deferred) {
            await interaction.editReply(replyPayload).catch(() => {});
          } else {
            await interaction.reply(replyPayload).catch(() => {});
          }
        } catch (e) {}
      }
      return;
    }

    // 2. Buttons
    if (interaction.isButton()) {
      try {
        // Giveaway button
        if (interaction.customId.startsWith('giveaway_')) {
          return await client.giveawayManager.handleButton(interaction);
        }

        // Ticket buttons
        if (interaction.customId.startsWith('ticket_')) {
          return await client.ticketManager.handleButton(interaction);
        }

        // Suggestion buttons
        if (interaction.customId.startsWith('suggest_')) {
          return await client.suggestionManager.handleButton(interaction);
        }

        // Admin panel buttons
        if (interaction.customId.startsWith('admin_')) {
          return await adminPanelCommand.handleAdminButtons(interaction, client);
        }
      } catch (btnErr) {
        console.error('Error handling button interaction:', btnErr);
      }
    }

    // 3. String Select Menus
    if (interaction.isStringSelectMenu()) {
      try {
        if (interaction.customId === 'ticket_category_select') {
          return await client.ticketManager.handleSelectMenu(interaction);
        }
      } catch (selectErr) {
        console.error('Error handling select menu:', selectErr);
      }
    }
  }
};
