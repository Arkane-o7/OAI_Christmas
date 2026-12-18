# The Collective Christmas

Created by [@sammy-ryed](https://github.com/sammy-ryed) for the OpenAI Student Collective.

[Visit the cabin](https://the-collective-christmas.sammy-ryed.chatgpt.site)

A walkable Christmas room built with React, TypeScript and Three.js. Explore the firelit cabin, make a s’more, unwrap presents or watch the children play in the snow. The room uses WebGL 2 and works with a mouse, keyboard or touch.

## Controls

- Drag to look around. Move with WASD, the arrow keys or the touch pad.
- Select an object to inspect it. The menu also lists all six stops.
- Use Back to return to where you were standing. In the room, Home or Reset view restores the opening shot.
- The menu includes motion, sound and power-saving settings. Sound starts off.

## Visiting and contributing

The cabin is open to everyone. The shared tree is for invited members. Open your invitation link and sign in with ChatGPT to join. Returning members can use **Menu → Member sign-in**. Member names, uploaded artwork and shared gift messages stay inside the invited group.

## Local development

Use Node.js 22.22.3 or a compatible newer version with built-in SQLite, plus npm.

```sh
npm ci
npm run dev
```

Open the loopback URL printed by Vite. The local server simulates the host and stores its own SQLite database and images in `.private/`. Use a separate browser profile when trying a local invitation. Keep this development server on loopback.

Append `?members=0`, `?members=50` or `?members=100` to preview read-only layouts with fictional aliases.

## Checks

```sh
npm test
npm run build
npm run preview
```

The tests use isolated local storage. The regular build produces a Vite client. The hosted app also uses a Worker, platform-provided identity, D1 and R2. Hosted settings, credentials, participant data and local renders are excluded from this repository.
