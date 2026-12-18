const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const fs = require('fs');
const path = require('path');

// Memory for tracking spam
const userMessageMap = new Map();
const userDuplicateMap = new Map();

// Regex for Discord invites (discord.gg, discord.com/invite, etc.)
const DISCORD_INVITE_REGEX = /(?:https?:\/\/)?(?:www\.)?(?:discord\.(?:gg|io|me|li|com\/invite)|discordapp\.com\/invite)\/([a-zA-Z0-9\-]+)/gi;

// Regex for IP addresses and Minecraft domains
const IP_REGEX = /\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{1,5})?\b/gi;
const MC_DOMAIN_REGEX = /\b(?:[a-zA-Z0-9-]+\.)+(?:com|net|org|eu|info|biz|me|fun|xyz|gg|top|cloud|club|live|pro|online)(?::\d{1,5})?\b/gi;

function getConfig() {
  const configPath = path.join(__dirname, '..', '..', 'config.json');
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

async function handleAntiSpam(message) {
  if (!message.guild || message.author.bot) return false;

  const config = getConfig();
  if (!config.antiSpam || !config.antiSpam.enabled) return false;

  // Check if member has moderator permissions or exempt roles
  const member = message.member;
  if (!member) return false;

  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator) ||
                  member.permissions.has(PermissionFlagsBits.ManageMessages);
  const isStaffRole = (config.roles.adminRoleId && member.roles.cache.has(config.roles.adminRoleId)) ||
                      (config.roles.supportRoleId && member.roles.cache.has(config.roles.supportRoleId));

  if (isAdmin || isStaffRole) {
    return false; // Staff is exempt from filters
  }

  const content = message.content.trim();
  const userId = message.author.id;
  const now = Date.now();

  // 1. CHECK: DISCORD INVITES (Anti-Invite)
  if (config.antiSpam.blockInvites && DISCORD_INVITE_REGEX.test(content)) {
    try {
      await message.delete();
    } catch (e) {
      console.error('Cannot delete invite message:', e.message);
    }

    sendViolationLog(message, 'Posting Discord Invites (Advertising)', content, config);
    notifyUser(message, '⚠️ **Posting invite links to other Discord servers is strictly prohibited!** Your message was removed.');
    return true;
  }

  // 2. CHECK: MINECRAFT SERVER IP / ADVERTISING (Anti-IP / Anti-Ad)
  if (config.antiSpam.blockIPs) {
    let isIllegalIp = IP_REGEX.test(content);

    if (!isIllegalIp && MC_DOMAIN_REGEX.test(content)) {
      const whitelist = config.antiSpam.whitelistDomains || [];
      const matches = content.match(MC_DOMAIN_REGEX) || [];
      for (const m of matches) {
        const lower = m.toLowerCase();
        const isWhitelisted = whitelist.some(w => lower.includes(w.toLowerCase()));
        if (!isWhitelisted && (lower.startsWith('play.') || lower.startsWith('mc.') || lower.includes(':25565') || lower.includes(':19132'))) {
          isIllegalIp = true;
          break;
        }
      }
    }

    if (isIllegalIp) {
      try {
        await message.delete();
      } catch (e) {
        console.error('Cannot delete IP message:', e.message);
      }

      sendViolationLog(message, 'Posting Server IP / External Advertising', content, config);
      notifyUser(message, '⚠️ **Sharing other server IP addresses and advertising is forbidden!** Your message was removed.');
      return true;
    }
  }

  // 3. CHECK: FAST SPAM (Too many messages in 5 seconds)
  const maxFastMessages = config.antiSpam.maxMessagesPer5Seconds || 5;
  const userTimestamps = userMessageMap.get(userId) || [];
  const recentTimestamps = userTimestamps.filter(t => now - t < 5000);
  recentTimestamps.push(now);
  userMessageMap.set(userId, recentTimestamps);

  if (recentTimestamps.length > maxFastMessages) {
    try {
      await message.delete();
    } catch (e) {}

    // Temporary timeout if bot has permissions
    if (member.moderatable && config.antiSpam.timeoutMinutes) {
      try {
        await member.timeout(config.antiSpam.timeoutMinutes * 60 * 1000, 'Chat spam violation');
      } catch (err) {}
    }

    sendViolationLog(message, `Rapid spam (${recentTimestamps.length} messages in 5s)`, content, config);
    notifyUser(message, `⛔ **Slow down!** Sending messages too quickly is not allowed. You have received a timeout.`);
    return true;
  }

  // 4. CHECK: DUPLICATE MESSAGES
  const userDup = userDuplicateMap.get(userId) || { text: '', count: 0, lastTime: 0 };
  if (userDup.text === content && (now - userDup.lastTime < 30000)) {
    userDup.count += 1;
    userDup.lastTime = now;
  } else {
    userDup.text = content;
    userDup.count = 1;
    userDup.lastTime = now;
  }
  userDuplicateMap.set(userId, userDup);

  if (userDup.count >= (config.antiSpam.maxDuplicates || 3)) {
    try {
      await message.delete();
    } catch (e) {}

    sendViolationLog(message, 'Repeated duplicate message spam', content, config);
    notifyUser(message, '⚠️ **Please stop spamming duplicate messages!**');
    return true;
  }

  return false;
}

async function notifyUser(message, text) {
  try {
    const reply = await message.channel.send({
      content: `${message.author}, ${text}`
    });
    setTimeout(() => {
      reply.delete().catch(() => {});
    }, 6000);
  } catch (e) {}
}

async function sendViolationLog(message, reason, content, config) {
  if (!config.channels.logChannelId) return;
  const logChannel = message.guild.channels.cache.get(config.channels.logChannelId);
  if (!logChannel) return;

  const logEmbed = new EmbedBuilder()
    .setTitle('🛡️ Anti-Spam / Auto-Mod Infraction')
    .setColor('#FF3366')
    .addFields(
      { name: '👤 User', value: `${message.author.tag} (${message.author.id})`, inline: true },
      { name: '📍 Channel', value: `${message.channel}`, inline: true },
      { name: '⚠️ Reason', value: reason, inline: false },
      { name: '💬 Message Content', value: content.length > 1000 ? content.slice(0, 997) + '...' : (content || '*Empty / Image*'), inline: false }
    )
    .setTimestamp()
    .setFooter({ text: `${config.serverName} Protection` });

  logChannel.send({ embeds: [logEmbed] }).catch(() => {});
}

module.exports = {
  handleAntiSpam
};
