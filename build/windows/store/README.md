# Microsoft Store submission

Everything to publish LDAPilot in the Microsoft Store as a signed MSIX that
**Microsoft signs for you** (no code-signing certificate needed).

Live: <https://apps.microsoft.com/detail/9PL2VMSQ048D> (linked from the README and every release's notes).

| File | Purpose |
|---|---|
| `listing.en.md`, `listing.de.md` | Store texts, search terms, captions, age rating, links (copy into Partner Center) |
| `identity.json` | Identity of the reserved Store product (name, publisher, product ID `9PL2VMSQ048D`) |
| `AppxManifest.xml.template` | MSIX manifest; the identity values come from Partner Center |
| `build-msix.ps1` | Builds the unsigned `.msix` on Windows |
| `make-assets.py` | Generates `Assets/` (MSIX logos) and `listing-art/` (Store images) from `assets/LDAPilot.png` |
| `Assets/`, `listing-art/` | Generated images, committed: MSIX logos, poster 720×1080, box art 1080×1080, tiles 300/150/71, hero 16:9 (1920×1080 and 4K, without the title), Xbox key art 584×800, Xbox hero 1920×1080 (with the title) and the featured square 1080×1080 (without the title). All are drawn from `assets/LDAPilot.png` |
| `../../../docs/privacy.md` | Privacy policy, the URL goes into the listing |

## Steps

1. **Done (2026-12-18):** the product `LDAPilot – LDAP Browser & Directory Admin` is reserved
   (MSIX or PWA app, Store ID `9PL2VMSQ048D`), together with the protective names `LDAPilot` and `LDAPpilot`
   (App-Namen verwalten). The reservations expire on 2027-03-18 unless a submission is made.
2. **Done:** the product identity is in `identity.json`.
3. **Build on Windows** (the Windows runner of the CI has the SDK; locally install the Windows 10/11 SDK):
   ```powershell
   wails build -platform windows/amd64
   .\build\windows\store\build-msix.ps1
   ```
   The result is `build\windows\store\out\LDAPilot_<version>_x64.msix`.
4. **Submission › Pricing and availability**: free, all markets, visible.
5. **Properties**: category *Developer tools*; privacy policy URL
   `https://github.com/DPicillo/LDAPilot/blob/master/docs/privacy.md`; website and support URLs from `listing.en.md`.
6. **Age ratings**: the IARC questionnaire as in `listing.en.md` (expected 3+).
7. **Packages**: upload the `.msix`.
8. **Store listings**: add *English* and *Deutsch*, paste the texts, search terms and features, upload the
   screenshots in the order of the table, and `listing-art/` as box art (1:1), poster art (2:3) and app tile icon.
9. **Notes for certification**: the app is a Win32 desktop app (`runFullTrust`); it needs the WebView2
   runtime (part of Windows 11 and of current Windows 10); to test it without a directory server, connect to
   any public LDAP test server or the Docker lab in `docker/`.
10. Submit.

## Reach: what the Store and Google actually index

- The **Store page is indexed by Google**. The name, the first sentences of the description and the
  search terms matter most; they are written with the words people type ("LDAP browser", "Active Directory",
  "LDAP client", "LDIF", "OpenLDAP") and the product name first.
- **Allowed and kept:** 7 relevant search terms, no prices, no other products' names, no irrelevant popular
  words (the Store rejects keyword stuffing, and a rejection costs more time than it gains).
- **GitHub is the second search surface** (Google ranks repositories well for tool names). Add repository
  topics and a short repository description, for example:
  ```bash
  gh repo edit DPicillo/LDAPilot \
    --description "Fast, native LDAP browser and Active Directory admin tool: OpenLDAP, 389 DS, FreeIPA, LDIF import/export, bulk changes, optional AI assistant" \
    --add-topic ldap --add-topic ldap-client --add-topic ldap-browser --add-topic active-directory \
    --add-topic openldap --add-topic 389-directory-server --add-topic freeipa --add-topic ldif \
    --add-topic directory-services --add-topic iam --add-topic sysadmin --add-topic wails \
    --add-topic golang --add-topic desktop-app --add-topic windows --add-topic linux --add-topic macos
  ```
  (This changes the public repository: run it only when you want it.)
- After the first release, ask users for **Store ratings** and link the Store page from the README; both raise the
  ranking more than any wording.

## Build in CI

The Windows job of `.github/workflows/ci.yml` runs `build-msix.ps1` on every build and uploads the unsigned package as the run artifact `ldapilot-store-msix` (30 days). Download it from the run of the release tag and upload it in Partner Center > Packages. It is not attached to the GitHub release.
