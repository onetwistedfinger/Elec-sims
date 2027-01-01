Elec Sims web releases

GitHub Pages hosts the public sign-in page, site, service worker and common assets.
The simulator requires a live Premium account and an internet connection.
Keep the simulator source outside the public tree. Never upload the working directory
as a static site. Only publish tracked public files.

The private web source is the complete, unminified HTML in elec_web.releases.
For maintenance, use a trusted backend connection to read the current build into
.private/simulator.html (ignored by Git). The native app has a separate build.
Use a private source repository for ongoing development.

For each release
1. Prepare .private/simulator.html with the new version and retain the authenticated
   boot, status verification and sign-out handling. Test locally.
2. With backend privileges, insert the new version and exact UTF-8 HTML into
   elec_web.releases. Check its SHA-256, then activate the row. The staging table
   supports temporary base64 parts ordered by part number for large transfers.
3. Set build, footer version and digest in index.html. Update version.json and
   the service worker cache name. Run node tests/web-access.cjs with Playwright.
   The browser test uses mocked network responses. Check database permissions
   independently with the authenticated role and anonymous role.
4. Publish only the public shell and its assets. Verify sign-in before retiring
   the previous build. Keep private backups independent of the production database.
