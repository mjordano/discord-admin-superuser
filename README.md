# 🛡️ Discord Admin Superuser

A complete, feature-rich Discord administration and community management bot built for Minecraft servers:
- 🛡️ **Anti-Spam & Anti-Advertising (IPs / Discord Invites)**: Automatically detects and blocks external server IPs, Discord invite links (`discord.gg`), fast spamming, and duplicate messages.
- 📢 **Official Announcements (`/announce`)**: Create rich announcement embeds featuring custom titles, markdown descriptions, full-size banner images, and mentions.
- ⚙️ **Admin Control Panel (`/adminpanel`)**: Interactive dashboard with buttons to toggle anti-spam protection, lock/unlock channels, and purge messages in real-time.
- 🎁 **Giveaway System (`/giveaway`)**: Automated giveaways with interactive `🎉 Enter` buttons, live countdowns, and automatic winner selection.
- 💡 **Suggestion System (`/suggest`)**: Allows players to submit ideas with interactive voting buttons (👍 Upvote / 👎 Downvote) and prevents duplicate voting.
- 🎫 **Ticket Tool (`/ticket-setup`)**: Deploys a persistent support panel with category dropdown menus (General Help, Player Reports, Store/Donations, Bug Reports) and private channel management.
- 👋 **Welcome Messages & Auto-Role**: Sends welcome embeds featuring member avatars, member counters, server rules, and auto-assigns newcomer roles.

---

## 🚀 Quick Setup Guide

### 1. Discord Developer Portal Setup
1. Go to the [Discord Developer Portal](https://discord.com/developers/applications).
2. Click **New Application** and name your bot.
3. In the left menu, navigate to **Bot**:
   - Click **Reset Token** and copy your `DISCORD_TOKEN`.
   - Under **Privileged Gateway Intents**, enable:
     - ✅ **Presence Intent**
     - ✅ **Server Members Intent**
     - ✅ **Message Content Intent**
   - Click **Save Changes**.
4. In the left menu, navigate to **OAuth2 ➔ URL Generator**:
   - In `SCOPES`, select: `bot` and `applications.commands`.
   - In `BOT PERMISSIONS`, select: `Administrator`.
   - Copy the generated URL and open it in your browser to invite the bot to your server.

---

### 2. File Configuration

#### `.env` File:
Copy `.env.example` to `.env` and insert your credentials:
```env
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_bot_application_id_here
GUILD_ID=your_discord_server_id_here
MINECRAFT_IP=play.example.com
```
*(Providing `GUILD_ID` ensures slash commands register instantly without propagation delay).*

#### `config.json` File:
Open `config.json` and set your channel IDs and role IDs:
```json
{
  "serverName": "Minecraft Server",
  "embedColor": "#00FF88",
  "serverIp": "play.example.com",
  "channels": {
    "welcomeChannelId": "WELCOME_CHANNEL_ID",
    "announcementChannelId": "ANNOUNCEMENT_CHANNEL_ID",
    "suggestionsChannelId": "SUGGESTIONS_CHANNEL_ID",
    "logChannelId": "STAFF_LOGS_CHANNEL_ID",
    "ticketCategoryId": "TICKET_CATEGORY_ID"
  },
  "roles": {
    "adminRoleId": "ADMIN_ROLE_ID",
    "supportRoleId": "SUPPORT_ROLE_ID",
    "autoRoleId": "AUTO_ROLE_ID"
  },
  "antiSpam": {
    "enabled": true,
    "blockInvites": true,
    "blockIPs": true,
    "maxDuplicates": 3,
    "maxMessagesPer5Seconds": 5,
    "timeoutMinutes": 5,
    "whitelistDomains": [
      "example.com",
      "tenor.com",
      "giphy.com"
    ]
  }
}
```

---

### 3. Launching the Bot

#### Option A: Native Windows (Quick)
You can start the bot by simply double-clicking **`start.bat`** or via the terminal:
```bash
npm start
```

#### Option B: Docker / Docker Compose (Recommended for 24/7 Hosting)
Build and run the bot in the background with a single command:
```bash
docker compose up -d --build
```
- **View live logs:**
  ```bash
  docker compose logs -f
  ```
- **Stop the bot:**
  ```bash
  docker compose down
  ```
- **Restart the bot:**
  ```bash
  docker compose restart
  ```
*(All data from tickets, suggestions, and giveaways is automatically persisted in `./src/data`, and changes to `config.json` apply immediately without rebuilding).*

---

## 🛠️ Slash Commands Reference

### 📢 1. Announcements (`/announce`)
Post an official announcement embed with custom media:
- `/announce title:"Castle Spawn Reveal" description:"Check out our new survival spawn!" media:[Attach image or video] ping:@everyone`
- You can directly attach an **image** (PNG, JPG, GIF) which renders as the announcement banner, or a **video** (MP4, MOV, WebM) which renders with the native Discord video player!
- You can also optionally use `image_url` if you prefer linking an external web image.

### ⚙️ 2. Admin Control Dashboard (`/adminpanel`)
Interactive buttons for server administration:
- **Toggle Anti-Spam** protection on/off.
- **Lock / Unlock Chat** channels instantly.
- **Purge 25 Messages** from the current channel.
- **Refresh Dashboard** stats and latency.

### 🧹 3. Clear Messages (`/clear`)
- `/clear amount:50` — Bulk deletes between 1 and 100 messages.

### 🎁 4. Giveaway Management (`/giveaway`)
- `/giveaway start duration:1h winners:1 prize:"VIP Rank" channel:#giveaways`
  - Posts an embed with an interactive `🎉 Enter (0)` button.
  - Automatically selects winners when the countdown expires.
- `/giveaway reroll message_id:ID` — Rerolls a new winner.
- `/giveaway end message_id:ID` — Manually ends an active giveaway immediately.

### 🎫 5. Ticket Tool (`/ticket-setup`)
- `/ticket-setup channel:#support`
  - Deploys the official support ticket panel.
  - Players click to open a ticket and choose a category:
    - ❓ General Help / Question
    - 🚨 Report a Player / Cheater
    - 💎 Donations / Store / Ranks
    - ⚙️ Bug Report / Technical Issue
  - A private ticket channel is generated with `Close Ticket` and `Claim Ticket` buttons.

### 💡 6. Suggestions (`/suggest` & `/suggest-manage`)
- `/suggest idea:"Add BedWars minigame to the server"`
  - Posts a suggestion embed with `👍 Upvote` and `👎 Downvote` buttons.
- `/suggest-manage message_id:ID status:Accept reason:"Great idea, scheduled for next update!"`
  - Staff can approve or deny suggestions with custom reasons.
- *Tip: If a player types a standard message in the designated `suggestionsChannelId`, the bot automatically converts it into a voting embed!*

### 🛡️ 7. Anti-Spam & Security
Runs automatically in the background:
- **Discord Invites**: Instantly deletes `discord.gg` links, warns the sender, and logs the incident in the staff logs channel.
- **Server IPs**: Detects and deletes unauthorized numeric and domain server IPs.
- **Rapid Spam**: Automatically times out users sending more than 5 messages in 5 seconds.
- **Duplicate Spam**: Deletes repeated duplicate messages.
- Staff members and administrators are automatically whitelisted.
