# Virtual Christmas Tree

The public site is https://virtual-christmas-tree.vercel.app/

Run npm ci, npm test and npm run build with Node 22. Vercel builds dist and serves api/tree.js. Link a private Vercel Blob store to supply BLOB_READ_WRITE_TOKEN on the server. Use a separate nonproduction store for development. Never expose the token to a client. Static hosting alone cannot publish contributions.

## Visitor flow

Create my ornament opens ChatGPT Work requesting GPT-6.3 Astra. The visitor signs in if needed and sends the prefilled request. Model selection, memory, availability and prompt prefill depend on the visitor's account and client. The site cannot read anyone's ChatGPT history. If the prompt disappears, reopen from the original tab or copy the request from the help panel. The pencil also offers an entirely manual builder.

In the reply, Preview my ornament opens an editable design at /art/. ChatGPT supplies original geometry using variable cross sections, extruded outlines, curved wires, ellipsoids, boxes, and rings. No executable model code is accepted. The browser generates meshes and applies materials and hanging hardware. Save 3D exports a GLB of just the sculpture. The earlier /make/, #gift and #pair formats are still supported. Keep both Vercel rewrites. The original design and caption are visible to anyone with the link, in history and potentially in request logs. Reloading the link restores the original design.

Only Hang on public tree or Update public ornament publishes a contribution. The public API returns the model, title, nickname, story and revision. Visitors should use a nickname and avoid identifying details. The HTTP-only browser cookie lasts up to one year. Clearing it, switching browsers, or closing an incognito session loses editing access. This is one contribution per browser cookie, not verified identity. A user can contribute again from another browser.

## Operation

One continuous tree holds up to 600 contributions. The launch tree starts with fairy lights, ribbon, bows and traditional baubles. Only published contributions appear in search, the counter and the camera tour. Each gets a stable branch position. As people join, the tree scales up from its base. Swipe between neighboring ornaments, drag to turn the tree, or use search to fly to a name. Newcomers get an arrival animation and a View button. Reduced-motion mode skips animated transitions.

The overview renders distant models into a shared texture in small batches for large groups. Focused sculptures and their neighbors use the full 3D meshes. A visible tree checks for updates roughly every six seconds, with a short cached version check and incremental refresh. Focus also refreshes. Editing pauses routine polls. Public changes can take multiple checks to appear. No redeploy is needed.

The pre-launch tree remains archived in the private file `winter/community-v1.json`. The live API and moderation command both use `livePath` from `lib/community.mjs`. They do not modify the archive.

The private `winter/growing-tree-v2.json` blob holds one-way ownership identifiers, public fields, slot, revision and update time. Writes batch per warm worker, compare the stored version and retry conflicts. The API validates geometry, revision and origin and requires explicit consent. It is an open link without automated content moderation or strong abuse protection. Monitor the Vercel Usage and Blob dashboards during an event. A local capacity test cannot guarantee hosting quotas or burst performance. For sustained public traffic plan for account-based controls, stronger rate limiting and database-backed storage.

For manual moderation, on a trusted machine with the server token configured, run `node moderate.mjs list`. Review the entry. To remove one published revision permanently use `node moderate.mjs remove <revision> --confirm`. A concurrent edit aborts removal. Review again before retrying. Never share the token or put it in the project archive.

Three.js, DM Sans and Fraunces notices are embedded in the build. The cabin background is generated artwork.

## Cabin rendering

Serve the entire dist directory at the site root. The browser selects one WebP background for its viewport. The snow and firelight use small CSS layers tied to that image, with motion disabled for reduced motion and data saver where available. WebGL renders on demand. When adding an interaction that changes the scene, call `invalidate()` to schedule a frame. Test the resting view after rotation, a camera transition, and a new arrival. Once the tree settles, the WebGL draw count should stay constant until something changes.

## Growth preview

Open `/growth.html` to play a read-only sequence with 0, 10, 50, 100 and 150 sample ornaments. Its fixtures are bundled separately. The page disables network connections and uses the same renderer and camera as the public tree. With reduced motion enabled, select a count to change stages instantly.

Tree height and width follow the anchors in `lib/branches.mjs`, with continuous interpolation between counts and enough space for up to 600 members. Arrivals brighten the light strand for a moment. The star, ribbon, frost and gift pile all reflect the current community size. Removing an ornament also reverses its growth.
