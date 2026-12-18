# Privacy policy

LDAPilot is a desktop app by David Picillo. Provider and contact details: https://www.picillo.de/impressum/. This policy covers the app; the privacy statement of the website is at https://www.picillo.de/impressum/#datenschutz. Last updated: 2026-12-18.

## In short

LDAPilot has no account, no advertising, no telemetry and no usage statistics, and it does not check for updates on its own. It does not collect, sell or share personal data. What you do in the app stays on your computer, except for the connections you set up yourself (below).

## What is stored on your computer

LDAPilot stores its settings in the configuration folder of your user account (on Windows `%APPDATA%\LDAPilot`; the Microsoft Store version keeps it in the app's private data folder):

- connection profiles (host, port, bind DN, options) and the passwords you choose to save,
- saved searches, bookmarks, window layout and other settings,
- the operation log and the audit log of changes you made,
- AI chats, if you use the assistant.

Saved passwords, API keys and AI chats are encrypted with AES-256-GCM using a key that stays in the same folder. You can delete everything at any time by removing that folder or by uninstalling the app and its data.

## Connections you start

LDAPilot connects to the directory servers (LDAP, LDAPS, StartTLS, Kerberos) that **you** configure and talks to them directly. The data you read or change goes between your computer and that server only. LDAPilot's author does not receive it.

## Optional AI assistant

The assistant does nothing until you set up a provider (Anthropic, an OpenAI-compatible service, a local Ollama server, or the Claude Code command line tool) and start a chat. Then your messages and the directory data the assistant reads to answer your question are sent to **that provider**. What the provider does with it is governed by the provider's privacy policy; use a local model if the data must not leave your network.

LDAPilot limits what the assistant sees and does: secret attributes (passwords, keys) are never read, you can add a redaction list for further attributes, passwords typed into the chat are never sent, and every change is shown to you and written only after you approve it.

## Microsoft Store

If you install LDAPilot from the Microsoft Store, Microsoft may collect data about the installation and use of the app under Microsoft's own privacy statement. LDAPilot does not add anything to that.

## Children

LDAPilot is a tool for IT administration and is not directed at children.

## Changes and contact

If this policy changes, the new version is published at this address with a new date. Questions and requests: https://github.com/DPicillo/LDAPilot/issues
