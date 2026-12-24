# Presents under the tree

Send the private coordinator link only to the people leaving presents. The link is shared. Anyone who has a copy can place one gift per browser. A displayed name is chosen by the contributor and is not verified.

## Before you share

1. Use the final HTTPS address of the deployment running this branch. In its private server environment, connect the private Blob store and set `TREE_COORDINATOR_KEY` as described below. Use distinct keys for preview and production.
2. On your trusted machine with Node 22.9 or newer, set that same key in a private shell environment or in the ignored `.env.local` file. Run `npm run invite -- https://your-tree-host` in a private terminal. The command makes public reads of the home page and the tree. It checks for the gift interface, readable storage, configured invitations and remaining space. It builds the message locally. It never posts the key or sends the message.
3. Open the printed link yourself in a regular browser. Confirm that **Leave a present** opens. This step checks that the local key matches the server. On a separate preview, post and edit a trial gift, open the shared gift from a second browser and confirm that the viewer cannot edit it. Check one real ChatGPT return on a phone.
4. Send only the printed message and private link in the coordinators’ chat. Keep the general tree link and the link from **Share** public. Do not paste the invitation into a public channel, a model prompt or a CI log.

## Leaving a present

1. Open the private link in your regular browser. Keep the same browser and site address when returning from ChatGPT.
2. Make a gift in ChatGPT or choose a design by hand. From ChatGPT, open **Preview my present** in that same browser. If the preview opens in another browser, open the preview URL in the original one to keep access to an existing gift. For a new gift or an expired pass, choose **Use coordinator link** and paste the original invitation without closing the draft.
3. Add your public name and an optional note, then choose **Leave under the tree**. Share the published gift’s link with friends. Keep the invitation private.

The coordinator pass lasts seven days. Open the invitation again to renew it. The editing cookie lasts up to a year. Clearing it, using another device or closing a private session loses editing access. A coordinator can keep a regular ornament and a gift at the same time. There are 48 gift positions and 600 branch positions.

## Host setup

Use the exact deployment address that should receive presents. The private link has the form `https://<tree-host>/#coordinator=<token>`. The token is 32 random bytes encoded as 64 lowercase hexadecimal characters. Configure the token only in the server environment variable `TREE_COORDINATOR_KEY`. If it is absent or malformed, regular ornaments still work and new coordinator access is disabled. A private Vercel Blob store with `BLOB_READ_WRITE_TOKEN` is required for publishing. The server also uses this secret to derive a separate signing key so that multiple instances recognize the same pass.

The server receives the invitation in a same-origin POST, issues a signed HttpOnly cookie and checks that cookie on every gift write. Public tree data contains the gift, nickname, caption, slot, timestamps and public identifiers. Never put an invite in a prompt, query string, commit or public message.

### Enable, rotate or disable invitations

Run this in a private terminal to generate a fresh random token.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set `TREE_COORDINATOR_KEY` to that token on the intended Vercel environment, redeploy and replace the token at the end of your invitation. Remove the variable and redeploy to disable invitations and gift edits. Changing the key invalidates existing coordinator passes on the new deployment. Published presents and ordinary editing cookies are retained. Remove access to older preview URLs separately if necessary.

### Data isolation and rollback

Preview uses `winter/sammyworks-preview-v1.json`. A new production deployment starts with `winter/sammyworks-production-v1.json`. Use separate stores where possible. Ensure the system variable `VERCEL_ENV` is available. For moderation use the same environment as the deployment. Only a production deployment with both `VERCEL_ENV=production` and `TREE_USE_LIVE=1` selects the existing `winter/growing-tree-v2.json` object. Review the store and take a private backup before making a production switch. The moderation CLI uses the same selector.

Keep the old client on its original data until the new client is ready. The old server does not understand gift rows. If rolling back a production migration, stop writes and restore the matching pre-migration backup before restarting the old app. Disabling the coordinator key alone preserves the new app and all published presents.

Run `npm run check` with dependencies installed to check access, link stability, parallel submissions, storage selection and the production bundle. The suite uses a disposable in-memory store. Hosted permissions and write access still need the preview check above.
