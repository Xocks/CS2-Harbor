# CS2 Harbor · Private Server Manager for Windows

**English** · [简体中文教程](README.zh-CN.md)

Host a Counter-Strike 2 match from a Windows desktop. Pick a map, tune a game mode, check who is online and copy an invitation from the same local window.

| Workspace | What you can do |
| --- | --- |
| Overview | Start or stop the server, view player count, CPU, memory and UDP response |
| Maps | Import Workshop links or collections, queue downloads and rotate favorites |
| Modes | Save full presets, read live values and restore the map's initial settings |
| Players & console | Refresh the roster, manage bots, kick, temporarily ban and pin commands |
| Network | Compare the public endpoint with the local server and view optional SakuraFrp routes |
| Optional modules | Browse plugins, manage cosmetics, save checkpoints and time movement practice |

## First run

1. Use 64-bit Windows with Steam, CS2, Microsoft Edge, Node.js 22 or 24 on PATH and the .NET Framework 4.x compiler. No npm packages are required.
2. Download **Code → Download ZIP** and extract to a writable folder outside the game directory. Use the same drive as CS2 if you plan to use the optional isolated server.
3. Run **Setup.cmd**. It compiles three local helpers and checks JavaScript syntax. Press Enter for the standard Steam path or paste the full path ending in `game\bin\win64\cs2.exe`. To find it, browse CS2's installed files through Steam. Setup preserves existing settings.
4. Open **CS2Private.exe**. If Edge does not open automatically, visit [the local manager](http://127.0.0.1:32731/) after launching it. The first launch follows the Windows display language. Chinese uses Simplified Chinese and other languages use English. Choose **System / 简体中文 / English** in the sidebar at any time. Save edits before switching. The choice persists in `language.txt`.
5. In **Overview**, select **Start server** and wait for the map name and UDP response. The initial configuration uses Dust II, 10 slots, UDP 27015 and native mode. Without a Steam game server login token (GSLT), the launcher binds to loopback for local play.
6. Select **Launch CS2 and copy command** or enter `connect 127.0.0.1:27015` in the CS2 console. If Steam is installed elsewhere, use the console method.

## Invite friends

- Stop the server. Open **Settings → Manage credentials** and enter your own App ID 730 GSLT in the Windows dialog. An optional room password uses 8–32 letters, digits, underscores or hyphens. Enable **Require password** separately and save settings.
- Configure your own reachable game UDP endpoint. Enter its `host:port` under **Public address**, save and start the server. Keep the TCP manager port **32731** and database private.
- Use **Network** to check the default endpoint. A match means the server name and map responded. Ask a friend to confirm actual gameplay. Use **Copy invite** and send the password separately.

## Change maps, practice and shut down

In **Maps**, import a public CS2 Workshop link or ID. The initial download can switch maps. The queue runs while the server is empty. Choose a playable submap instead of the Movement Hub lobby. After loading a Workshop map, apply the desired preset manually in **Modes**. Save a copy before overwriting a preset. **Restore map defaults** uses the initial values captured for that map.

Closing the window leaves the manager running. Use **Stop**, then **Settings → Exit manager service** before updating. Back up local data separately. **Back up settings** covers manager settings only. To change the game path, exit the service, move `settings.json` to a private backup and run setup again.

## Optional integrations

The source package excludes game files, binaries, third-party modifications, maps and databases. Native mode works independently of these integrations. The following is an advanced integration checklist for a compatible installation.

1. With both servers stopped, run `node Cosmetics/sync.js` on the same NTFS volume as CS2. It copies program files and hard-links static VPK archives into `Cosmetics/Server/game`. Never edit linked archives in place. Repeat after game updates.
2. Supply compatible Windows builds of Metamod, CounterStrikeSharp, MenuManagerCore with MenuManagerApi, MultiAddonManager, WeaponPaints and PMM_WeaponPaints in the isolated server. Follow each project's installation instructions. The marketplace targets this copy only. Review sources and dependencies before installing. Stop first and preview a single-plugin ZIP up to 32 MB.
3. The database adapter expects MariaDB under `Cosmetics/mariadb-11.4.10-winx64`, loopback port 33739, database and user `weaponpaints`, and a fresh local 60-character hexadecimal password in the isolated WeaponPaints configuration. Keep `Cosmetics/LocalDB` private. The catalog reads WeaponPaints data files. Never reuse someone else's database or credentials.
4. With the .NET 10 SDK and PowerShell 7, run `pwsh -File Cosmetics/Movement/build.ps1` to build and install MovementMenu into the isolated server. Select **Cosmetics → Use cosmetics server** only after setup. Restart the game server after language changes for the movement plugin. Try `!kz`, `!cp`, `!tp` on supported KZ, Surf or Bhop maps. The optional radio pack, third-party menus, user content and server logs retain their own languages.

## Data boundaries

Game paths, presets, server details, encrypted credentials and player data belong on the host. Never share a running installation. The repository uses a source allowlist. Review logs before sharing. Workshop features contact Steam, the marketplace contacts GitHub, and Network can query SakuraFrp using the local client. Optional online translation sends public plugin descriptions to MyMemory only when enabled. The built-in interface dictionary works offline.

This independent project is not affiliated with Valve. This source release received compilation and syntax checks only. Gameplay and fresh installation still need verification.
