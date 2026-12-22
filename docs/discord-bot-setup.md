# Discord join bot: set-up

**What it does.** A person opens `joinmazal.org/discord`, presses "join with discord", then Authorize on Discord's own page. The bot adds them to the Mazal server. It gives no roles, reads no messages and sends no DMs. It needs no extra hosting: the website runs it.

**Until it is set up**, the page shows the normal invite, so nothing breaks.

| Step | Who can do it | Time |
| --- | --- | --- |
| 1. Create the bot | Anyone. Use a shared team Discord account | 5 min |
| 2. Add it to the server | Someone with **Manage Server** on the Mazal server | 2 min |
| 3. Save the keys | Someone with access to the Vercel project `mazal-website` | 3 min |
| 4. Test | Anyone | 5 min |

## 1. Create the bot

1. Open [discord.com/developers/applications](https://discord.com/developers/applications), press **New Application** and name it `Mazal`. People see this name when they press Authorize.
2. **OAuth2** page: copy the **Client ID**. Press **Reset Secret** and copy the **Client Secret**.
3. Same page, **Redirects**: add this address exactly, then save.
   ```
   https://www.joinmazal.org/api/discord/callback
   ```
4. **Bot** page: press **Reset Token** and copy the **token**. Leave every "Privileged Gateway Intent" off.

Never paste the secret or the token in GitHub, a chat or an email. Put them straight into Vercel (step 3) or a password manager.

## 2. Add it to the server

1. Put the Client ID in this link and send it to the server admin:
   ```
   https://discord.com/oauth2/authorize?client_id=CLIENT_ID&scope=bot&permissions=1
   ```
2. The admin opens it, picks the server and presses **Authorize**. The only permission it asks for is **Create Invite**, which Discord requires for adding members.
3. The admin copies the server ID: Discord **User Settings > Advanced > Developer Mode** on, then right-click the server icon > **Copy Server ID**.
4. After the bot is in the server: on the **Installation** page set **Install Link** to **None**, then on the **Bot** page switch **Public Bot** off. Do this last, because with Public Bot off only the bot's owner can add it.

## 3. Save the keys

In Vercel, open `mazal-website` > **Settings > Environment Variables** and add these four for **Production**. Then **redeploy**, because new values only apply to a new deployment.

| Name | Value |
| --- | --- |
| `DISCORD_CLIENT_ID` | Client ID |
| `DISCORD_CLIENT_SECRET` | Client Secret |
| `DISCORD_BOT_TOKEN` | Bot token |
| `DISCORD_GUILD_ID` | Server ID |

## 4. Test

This step works only after pull request #6 is merged, because the page is not on the live site before that. Steps 1 to 3 can be done now.

Start with a private test server: add the bot there (step 2) and use that server's ID. Then switch `DISCORD_GUILD_ID` to the Mazal server and repeat with five team accounts.

| Do this at `joinmazal.org/discord` | You should see |
| --- | --- |
| Press the button, then Authorize | "you're in." and the account is in the server |
| Do it again with the same account | "you're already in." |
| Press the button, then Cancel | "nothing changed." |

If it says "that didn't work.", open the Vercel logs and search for `[discord-join]`. `50001`, `50013` or `10004`: the bot is not in the server, lacks Create Invite, or the server ID is wrong. `401`: a wrong secret or token.

## Good to know

- **Not linked yet.** The website and the emails still use the normal invite. Add the link after the test passes.
- **Joins are not saved yet.** That needs the subscriber list from the email automation task.
- **Switch it off:** delete the four values in Vercel and redeploy.
- **If a key leaks:** press Reset Token or Reset Secret, then update Vercel and redeploy.
