# Presents under the tree

Send the private coordinator link only to the people leaving presents. The link is shared. Anyone who has a copy can place one gift per browser. A displayed name is chosen by the contributor and is not verified.

## Leaving a present

1. Open the private link in your regular browser. Keep the same browser and site address when returning from ChatGPT.
2. Make a gift in ChatGPT or choose a design by hand. If using ChatGPT, follow the preview link in its reply.
3. Check your public name, model and message, then publish. Share the published gift’s link with friends. Keep the invitation private.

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

The branch defaults to the private Blob object `winter/sammyworks-preview-v1.json`. A separate preview store is preferable. Only a production deployment with both `VERCEL_ENV=production` and `TREE_USE_LIVE=1` selects the existing `winter/growing-tree-v2.json` object. Review the store and take a private backup before making a production switch. The moderation CLI uses the same selector.

Keep the old client on its original data until the new client is ready. The old server does not understand gift rows. If rolling back a production migration, stop writes and restore the matching pre-migration backup before restarting the old app. Disabling the coordinator key alone preserves the new app and all published presents.

Run `node test-coordinators.mjs` to check grants, ownership, link stability, validation and capacity in memory. No real contribution or Blob access is needed.
