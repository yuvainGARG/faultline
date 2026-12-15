# Faultline (hosted version)

Faultline is a top-down tactical shooter (2D or first person 3D) with bots, rooms with a code, a 30 to 45 second player search for quick and ranked matches, and saved ranks. This folder is a plain static website: no build step and no server code. Supabase stores accounts and ranks and connects players.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole game |
| `net.js` | Sign-in, saved profiles and online play through Supabase |
| `config.js` | Your Supabase address and key (fill this in) |
| `supabase.sql` | Sets up the database tables and their access rules |
| `manifest.webmanifest`, `sw.js`, `icons/` | Lets phones and computers install it like an app, and play against bots offline |

## Set up Supabase (about 5 minutes, done once by the site owner)

1. Make a free project at supabase.com.
2. **SQL Editor > New query**: paste all of `supabase.sql` and press **Run**.
3. **Authentication > Sign In / Providers**:
   - Under **Email**, keep it on and turn **Confirm email** OFF. Usernames are turned into made-up addresses, so no email is ever sent.
   - Turn **Allow anonymous sign-ins** ON. This is what lets guests (for example students without accounts) keep a profile.
4. **Project Settings > API**: copy the **Project URL** and the **anon public** key into `config.js`.
   The anon key is designed to be public. The rules in `supabase.sql` stop players reading or changing anyone else's profile.

## Host it on GitHub Pages

1. Put these files in a GitHub repository (the files at the top level, `index.html` at the root).
2. **Settings > Pages**: Source **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
3. After a minute the game is at `https://<github-username>.github.io/<repo-name>/`. Share that link.

Any static host works the same way (Netlify, Cloudflare Pages, or a Raspberry Pi running a web server with HTTPS).

## Playing

- **Account:** username and password. The rank follows you to any device. Passwords can't be reset from the game, so write yours down.
- **Guest:** type a nickname and play. The profile stays in that browser.
- **Bots only:** works for everyone, even offline once the page has loaded once.
- **Rooms:** Create room gives a 5-letter code; friends type it into Join.
- **Quick / Ranked:** searches for real players for 30 seconds (quick) or 45 seconds (ranked), starts early with 10, and fills empty slots with bots.

### Turning online play off (for class)

In Supabase, **Table Editor > app_settings**, set `online_open` to `false` (and optionally a `message`, shown to players). Bots keep working. Set it back to `true` to open online play again.

## Install as an app (closest thing to an APK or EXE)

- **Android (Chrome):** open the site, menu **⋮ > Add to Home screen / Install app**. It opens full screen like an app.
- **iPhone / iPad (Safari):** Share **> Add to Home Screen**.
- **Windows / Mac / Linux (Chrome or Edge):** the install icon at the right of the address bar.
- **A real APK or Windows package:** enter the site's address at pwabuilder.com, which packages an installable site as an Android APK/AAB or a Windows app package. This uses the hosted site, so it stays up to date.

## Limits worth knowing

- **Free Supabase plan:** up to 200 players connected at once and 100 realtime messages per second. Match traffic normally goes straight between players' browsers and doesn't count against this; it falls back through Supabase only when two players can't link directly (common on strict school networks). If matches lag or stall on such networks, add a TURN server to `iceServers` in `config.js` (TURN services such as Metered or Twilio have free tiers).
- **Ranks are saved by each player's own browser**, so a determined player could edit their own rank. They can't touch anyone else's.
- The person who creates a room or starts a matched game runs it. If they close the tab, the room ends, and the other players don't lose rank points for it.
