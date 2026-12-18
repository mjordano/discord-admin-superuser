const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

function getConfig() {
  const configPath = path.join(__dirname, '..', '..', '..', 'config.json');
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('announce')
    .setDescription('Post an official server announcement with custom formatting, images, or videos')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(option =>
      option.setName('title')
        .setDescription('Announcement title (e.g. "Castle Spawn Reveal")')
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName('description')
        .setDescription('Announcement text body (supports newlines, markdown, links and emojis)')
        .setRequired(true)
    )
    .addAttachmentOption(option =>
      option.setName('media')
        .setDescription('Upload an image or video directly from your device/chat')
        .setRequired(false)
    )
    .addChannelOption(option =>
      option.setName('channel')
        .setDescription('Channel to post the announcement in (defaults to current channel)')
        .setRequired(false)
    )
    .addStringOption(option =>
      option.setName('image_url')
        .setDescription('External image or banner URL link (optional if media is not uploaded)')
        .setRequired(false)
    )
    .addStringOption(option =>
      option.setName('ping')
        .setDescription('Mention audience for the announcement')
        .setRequired(false)
        .addChoices(
          { name: 'No ping', value: 'none' },
          { name: '@everyone', value: 'everyone' },
          { name: '@here', value: 'here' }
        )
    ),

  async execute(interaction, client) {
    // Immediately defer reply to prevent 10062 "Unknown interaction" timeout error
    await interaction.deferReply({ ephemeral: true }).catch(() => {});

    const config = getConfig();
    const title = interaction.options.getString('title');
    const description = interaction.options.getString('description').replace(/\\n/g, '\n');
    const targetChannel = interaction.options.getChannel('channel') || interaction.channel;
    const mediaAttachment = interaction.options.getAttachment('media');
    const imageUrl = interaction.options.getString('image_url');
    const pingChoice = interaction.options.getString('ping') || 'none';

    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const formattedTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

    const embed = new EmbedBuilder()
      .setTitle(title)
      .setDescription(description)
      .setColor(config.embedColor || '#00FF88')
      .setFooter({
        text: `${config.serverName} Survival • ${formattedDate} ${formattedTime}`
      });

    let pingContent = '';
    if (pingChoice === 'everyone') {
      pingContent = '@everyone';
    } else if (pingChoice === 'here') {
      pingContent = '@here';
    }

    let videoUrl = null;
    let filesToSend = [];

    if (mediaAttachment) {
      const contentType = mediaAttachment.contentType || '';
      const isVideo = contentType.startsWith('video/') || /\.(mp4|mov|webm|mkv)$/i.test(mediaAttachment.name);
      const isImage = contentType.startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(mediaAttachment.name);

      if (isImage) {
        // Images can be set directly via Discord CDN URL without re-uploading
        embed.setImage(mediaAttachment.url);
      } else if (isVideo) {
        // If video file is larger than 8MB, don't re-upload to avoid 40005 "Request entity too large"
        if (mediaAttachment.size > 8 * 1024 * 1024) {
          videoUrl = mediaAttachment.url;
        } else {
          filesToSend.push({
            attachment: mediaAttachment.url,
            name: mediaAttachment.name
          });
        }
      } else {
        filesToSend.push({
          attachment: mediaAttachment.url,
          name: mediaAttachment.name
        });
      }
    } else if (imageUrl) {
      embed.setImage(imageUrl);
    }

    // Build message content
    let finalContent = pingContent;
    if (videoUrl) {
      finalContent = finalContent ? `${finalContent}\n${videoUrl}` : videoUrl;
    }

    try {
      try {
        await targetChannel.send({
          content: finalContent || undefined,
          embeds: [embed],
          files: filesToSend.length > 0 ? filesToSend : undefined
        });
      } catch (sendError) {
        // If file re-upload fails because entity is too large (code 40005), fallback to direct link
        if (sendError.code === 40005 && mediaAttachment) {
          console.warn('File too large for bot re-upload, sending via Discord CDN link instead.');
          const fallbackContent = pingContent ? `${pingContent}\n${mediaAttachment.url}` : mediaAttachment.url;
          await targetChannel.send({
            content: fallbackContent || undefined,
            embeds: [embed]
          });
        } else {
          throw sendError;
        }
      }

      return interaction.editReply({
        content: `✅ Announcement successfully published in ${targetChannel}!`
      });
    } catch (err) {
      console.error('Error posting announcement:', err);
      return interaction.editReply({
        content: `❌ Failed to send announcement: ${err.message || 'Please check bot permissions!'}`
      });
    }
  }
};
