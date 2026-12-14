# Security policy

## Supported versions

Security fixes go into the newest release. Please update before reporting, and check whether the problem is still there.

| Version | Supported |
| --- | --- |
| The latest release | Yes |
| Anything older | No |

## Reporting a vulnerability

**Do not open a public issue for a security problem.** Use GitHub's private reporting instead: on the repository's **Security** tab, choose **Report a vulnerability**. Include what you found, the steps to reproduce it, the version and platform, and what an attacker could do with it.

You can expect an acknowledgement within a week. We will keep you informed while it is fixed and credit you in the release notes, unless you would rather not be named.

## What counts

FormLingo runs on your own computer, so what matters most are the ways something outside it could get in:

- **The engine** binds to 127.0.0.1 (port 8430 from source) and asks every request that changes something for the window's key. Anything that makes it reachable from another computer, or lets a web page you visit call it, is a vulnerability.
- **Agents**: the MCP server (`./formlingo mcp`) and the command line (`./formlingo cli`) doing anything a command's description and its read-only mark do not allow.
- **The agent dock**: its terminal and agent tabs. A tab's key reaching anything but the MCP server, a key outliving its tab, or the window's own key reaching a program's environment or command line.
- **Files**: a document, recording, image, subtitle file, web page or lesson pack that, when opened, crashes the engine, exhausts memory, or reads or writes outside the paths it was given and the data folder.
- **Downloads**: a model file used without matching its pinned SHA-256, or a quest pack or relay index accepted without a valid signature from the key FormLingo carries.
- **formai.quest**: anything sent beyond what Preferences, Network and the Quests consent describe, or the contributor key leaving the data folder except to formai.quest.

Bugs that need someone to already control your computer, or to run a modified build, are ordinary bugs: please open an issue for those.

## What FormLingo sends over the network

Nothing you did not ask for. FormLingo has no account, no telemetry and no update check. It downloads a model when you press Download in Models, from the address shown, and checks each file against its pinned SHA-256. If you join formai.quest, it fetches signed sentence packs at most once an hour and sends the answers of each round you play, with an anonymous key. The wiki's Privacy page lists exactly what. When an agent program in the dock is missing, the dock shows the line that installs it; FormLingo never runs that line. A program you start in a tab talks to its own service as it does anywhere. A request from FormLingo itself to any other address, or at any other time, is a vulnerability.
