# A Collective Christmas

The public site is https://virtual-christmas-tree.vercel.app/. Production starts on its own empty tree. Preview deployments use separate storage and do not populate the public tree. See [Presents under the tree](COORDINATORS.md) for coordinator access, preview data isolation and production configuration.

Run `npm ci` and `npm run check` with Node 22. The checks run the tests, build the site and validate the production bundle and server imports. Vercel builds dist and serves api/tree.js. Link a private Vercel Blob store to supply BLOB_READ_WRITE_TOKEN on the server. Use a separate nonproduction store for development. Never expose the token to a client. Static hosting alone cannot publish contributions.

## Local preview

Run `npm run dev` to start with zero contributions. Run `npm run dev -- 50 4` to fill the local tree with fifty fictional ornaments and four named coordinator gifts. For a smaller preview, run `npm run dev -- 8 3`. The default URL is http://127.0.0.1:4318/. This uses an in-memory store with a temporary local coordinator link printed to the terminal. Stop the server to discard it. Rebuild and reload after editing. No production token is needed locally.

## Visitor flow

Create my ornament opens ChatGPT Work requesting GPT-6.3 Astra. The visitor signs in if needed and sends the prefilled request. Model selection, memory, availability and prompt prefill depend on the visitor's account and client. The site cannot read anyone's ChatGPT history. If the prompt disappears, reopen from the original tab or copy the request from the help panel. Design by hand opens a tray of 39 miniatures and a figurine builder. The ChatGPT button still takes visitors directly into Work.

In the reply, Preview my ornament opens an editable design at /art/. ChatGPT supplies original geometry using variable cross sections, extruded outlines, curved wires, ellipsoids, boxes, and rings. No executable model code is accepted. The browser generates meshes and applies materials and hanging hardware. Save 3D exports a GLB of just the sculpture. The earlier /make/, #gift and #pair formats are still supported. Keep the preview rewrites in vercel.json. The original design and caption are visible to anyone with the link, in history and potentially in request logs. Reloading an open editor in the same tab restores the draft if session storage is available. Cancel or publish to clear it. Opening the link in a fresh tab restores the original design.

Only an explicit publish or update action in the editor changes the shared tree. The public API returns the model, title, nickname, story and revision. Visitors should use a nickname and avoid identifying details. The HTTP-only browser cookie lasts up to one year. Clearing it, switching browsers, or closing an incognito session loses editing access. This is one contribution per browser cookie, not verified identity. A user can contribute again from another browser.

## Operation

One continuous tree holds up to 600 contributions. The launch tree starts with fairy lights, ribbon, bows and traditional baubles. Only published contributions appear in search, the counter and the camera tour. Each gets a stable branch position. As people join, the tree scales up from its base. Drag to rotate. Hover or touch and hold an ornament to see its maker and title. Tap a model to open its story. Drag a focused model to turn it. Swipe elsewhere in the scene or use the arrows to move to the next story. The Ornament box and Search remain available at zero. After publishing, the same browser shows Find mine and Edit mine. Ornament box supports name and title search, recent contributions, surprise picks and coordinator gifts. Search opens a separate directory of makers. The camera button hides the controls for photos. Tap the scene or press Escape to restore them.

Each published contribution has a public `/#keepsake=<id>` link. Editing keeps the link. Deleting the piece retires it. Save story renders the 3D model into an original knitted 1080 × 1920 PNG on that device. Use the native share sheet where supported or save the file for Instagram. The site does not post to social media.

After deploying to your chosen host, use `npm run invite -- https://your-tree-host` in a private terminal with the matching server key to check the host and prepare a coordinator message. Open the invitation yourself before sharing it. See [the host checklist](COORDINATORS.md#before-you-share).

Coordinator invitations unlock a separate present in addition to a regular ornament. Returning from ChatGPT through `/present/art/...` keeps the gift preview separate. The server verifies the coordinator cookie before accepting any gift changes. The public can unwrap the models and read their gift tags.

Newcomers get an arrival animation and a View button. Reduced-motion mode skips animated transitions.

The overview renders distant models into a shared texture in small batches for large groups. Focused sculptures and their neighbors use the full 3D meshes. A visible tree checks for updates roughly every six seconds, with a short cached version check and incremental refresh. Focus also refreshes. Editing pauses routine polls. Public changes can take multiple checks to appear. No redeploy is needed.

The pre-launch tree remains archived in the private file `winter/community-v1.json`. The live API and moderation command both use `livePath` from `lib/community.mjs`. They do not modify the archive.

The selected private Blob object holds one-way ownership identifiers, public fields, slot, revision and update time. Writes batch per warm worker, compare the stored version and retry conflicts. The API validates geometry, revision and origin and requires explicit consent. It is an open link without automated content moderation or strong abuse protection. Monitor the Vercel Usage and Blob dashboards during an event. A local capacity test cannot guarantee hosting quotas or burst performance. For sustained public traffic plan for account-based controls, stronger rate limiting and database-backed storage.

For manual moderation, on a trusted machine with the server token configured, run `node moderate.mjs list`. Review the entry. To remove one published revision permanently use `node moderate.mjs remove <revision> --confirm`. A concurrent edit aborts removal. Review again before retrying. Never share the token or put it in the project archive.

Three.js, Hanken Grotesk, Bricolage Grotesque, Lucide icons and the Latin subset of Lobster Two Bold Italic notices are embedded in the build. The cabin background is generated artwork.

## Cabin rendering

Serve the entire dist directory at the site root. The browser selects one WebP background for its viewport. Only the window snow uses animated CSS layers tied to the cabin image, with motion disabled for reduced motion and data saver where available. WebGL renders on demand. When adding an interaction that changes the scene, call `invalidate()` to schedule a frame. Test the resting view after rotation, a camera transition, and a new arrival. Once the tree settles, the WebGL draw count should stay constant until something changes.
