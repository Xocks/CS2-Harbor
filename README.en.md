# CS2 Harbor · Host a private CS2 match with friends

**English** · [简体中文教程](README.zh-CN.md) · [Download for Windows x64](https://github.com/Xocks/CS2-Harbor/releases/latest/download/CS2-Harbor-Setup-x64.exe) · [Release notes and SHA-256](https://github.com/Xocks/CS2-Harbor/releases/latest)

[PlayerAbilities plugin (separate install)](https://github.com/Xocks/CS2-PlayerAbilities) · [Development notes](CHANGELOG.md#english)

**Ability manager** is included in 1.1.0. Prepare the optional cosmetics server below, stop it and import [PlayerAbilities-0.5.1.zip](https://github.com/Xocks/CS2-PlayerAbilities/releases/download/v0.5.1/PlayerAbilities-0.5.1.zip) in Plugin Center. Start the server, open Players → Open ability manager, select a player and apply abilities. Close the panel and exit the manager service before upgrading.

**One friend hosts. Everyone else joins from CS2.** Settle a 1v1 with Desert Eagles, run a 2v2 after work or try low-gravity knives on a Workshop map. Pick a map, apply a preset and copy the join command in one window. Only the host installs Harbor.

If Harbor gets your group together for a match, **⭐ Star this repository** to find it again next game night. [Report issues or suggest a mode](https://github.com/Xocks/CS2-Harbor/issues) with private addresses, accounts and credentials removed.

## Host your first match

1. **Install.** Run the Windows x64 installer on a Windows 10/11 PC with Steam and CS2 installed. Confirm to create a desktop shortcut and open Harbor. The installer bundles Node.js. Native mode requires no separate database, plugin framework or tunnel service. The installer is unsigned.
2. **Find CS2.** Harbor searches Steam libraries automatically. If prompted, select `game\bin\win64\cs2.exe` in your game folder. The interface follows the Windows display language. Switch between System, 简体中文 and English in the sidebar.
3. **Choose who can join.** On a trusted home network, select **Overview → Enable LAN** before starting. For solo practice, keep the defaults. For friends on other networks, follow the Internet instructions below.
4. **Start and invite.** Select **Start server** and wait for a map and UDP response. Defaults are Dust II, 10 players and UDP 27015. On LAN, select **Copy for friends**. Friends paste the full `connect` command into the CS2 developer console. Choose the address on your shared network if multiple adapters appear. The host can select **Launch CS2 and copy command** or enter `connect 127.0.0.1:27015`.
5. **Play another mode.** Choose a 1v1, 2v2 or low-gravity preset in **Modes**. Reapply it after switching Workshop maps. If LAN play fails, check that both computers share the network, guest isolation is off and game UDP traffic can reach the host. Harbor does not change firewall rules.

| Session | What the host needs |
| --- | --- |
| Solo practice | Defaults to loopback without a login token |
| Same LAN | LAN mode uses `sv_lan 1` and skips the token. Verify connectivity on your network |
| Across the Internet | Your own GSLT and reachable UDP endpoint. Harbor does not provide a relay |
| Cosmetics or movement plugins | Optional server components described below |

## Features

| Workspace | What you can do |
| --- | --- |
| Overview | Start or stop the server, view player count, CPU, memory and UDP response |
| Maps | Import Workshop links or collections, queue downloads and rotate favorites |
| Modes | Save full presets, read live values and restore the map's initial settings |
| Players & console | Refresh the roster, manage bots, kick, temporarily ban and pin commands |
| Network | Compare the public endpoint with the local server and view optional SakuraFrp routes |
| Optional modules | Browse plugins, manage cosmetics, save checkpoints and time movement practice |

## Invite friends over the Internet

Turn LAN off before starting the server.


- Stop the server. Open **Settings → Manage credentials** and enter your own App ID 730 game server login token (GSLT) in the Windows dialog. An optional room password uses 8–32 letters, digits, underscores or hyphens. Enable **Require password** separately and save settings.
- Configure your own reachable game UDP endpoint. Enter its `host:port` under **Public address**, save and start the server. Keep the TCP manager port **32731** and database private.
- Use **Network** to check the default endpoint. A match means the server name and map responded. Ask a friend to confirm actual gameplay. Use **Copy invite** and send the password separately.

## Change maps, practice and shut down

In **Maps**, import a public CS2 Workshop link or ID. The initial download can switch maps. The queue runs while the server is empty. Choose a playable submap instead of the Movement Hub lobby. After loading a Workshop map, apply the desired preset manually in **Modes**. Save a copy before overwriting a preset. **Restore map defaults** uses the initial values captured for that map.

Closing the window leaves the manager running. Use **Stop**, then **Settings → Exit manager service** before updating. Back up local data separately. **Back up settings** covers manager settings only. To change the game path, exit the service, move `settings.json` to a private backup and run setup again.

## Install location and source builds

The installer uses `%LOCALAPPDATA%\Programs\CS2 Harbor`. Open the desktop shortcut to return. If the window fails to appear, visit [the local manager](http://127.0.0.1:32731/) after starting the app. To remove Harbor, stop the server, exit the manager, back up any settings or database you need, then remove the installation folder and shortcut.

Developers can download the source ZIP and run `Setup.cmd` with Node.js 22 or 24 on PATH and the .NET Framework 4.x compiler. To build the installer, use PowerShell 7 and `./pack.ps1` with a signed x64 Node.js distribution. It downloads the matching Node license. For optional server extensions, use the source tree on the same drive as CS2.

## Optional integrations

The source package excludes game files, binaries, third-party modifications, maps and databases. Native mode works independently of these integrations. The following is an advanced integration checklist for a compatible installation.

1. With both servers stopped, run `node Cosmetics/sync.js` on the same NTFS volume as CS2. It copies program files and hard-links static VPK archives into `Cosmetics/Server/game`. Never edit linked archives in place. Repeat after game updates.
2. Supply compatible Windows builds of Metamod, CounterStrikeSharp, MenuManagerCore with MenuManagerApi, MultiAddonManager, WeaponPaints and PMM_WeaponPaints in the isolated server. Follow each project's installation instructions. The marketplace targets this copy only. Review sources and dependencies before installing. Stop first and preview a single-plugin ZIP up to 32 MB.
3. The database adapter expects MariaDB under `Cosmetics/mariadb-11.4.10-winx64`, loopback port 33739, database and user `weaponpaints`, and a fresh local 60-character hexadecimal password in the isolated WeaponPaints configuration. Keep `Cosmetics/LocalDB` private. The catalog reads WeaponPaints data files. Never reuse someone else's database or credentials.
4. With the .NET 10 SDK and PowerShell 7, run `pwsh -File Cosmetics/Movement/build.ps1` to build and install MovementMenu into the isolated server. Select **Cosmetics → Use cosmetics server** only after setup. Restart the game server after language changes for the movement plugin. Try `!kz`, `!cp`, `!tp` on supported KZ, Surf or Bhop maps. The optional radio pack, third-party menus, user content and server logs retain their own languages.

## Data boundaries

Game paths, presets, server details, encrypted credentials and player data belong on the host. Never share a running installation. The repository uses a source allowlist. Review logs before sharing. Workshop features contact Steam, the marketplace contacts GitHub, and Network can query SakuraFrp using the local client. Optional online translation sends public plugin descriptions to MyMemory only when enabled. The built-in interface dictionary works offline.

This independent project is not affiliated with Valve. This source release received compilation and syntax checks only. Gameplay and fresh installation still need verification.
