<h1 align="center">thenolle.com</h1>

<p align="center">The source of my personal website: an ASCII-rendered 3D television, an installable app with real push notifications, and a contact form built to resist abuse.</p>

![The home card of thenolle.com](public/og/en.png)

> **Source-available, for reading and learning.** The code is public so you can see how it works. You may study it and quote short excerpts, but you may not run, host, copy or reuse it. See [LICENSE](LICENSE).

## What is in here

| Area                    | What it does                                                                                                                                                |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ASCII 3D television** | A signed-distance 3D scene rendered on the GPU (WebGPU, with a WebGL 2 fallback) and drawn as glyphs. It nods, sways and has 45 swappable screens.          |
| **Server rendering**    | Built on [Gambrel](https://github.com/thenolle/gambrel) and Bun. Every page is real HTML first, then enhanced. English and French share the same addresses. |
| **Installable app**     | A manifest, a bundled service worker, offline support, and visitor opt-in push notifications built on RFC 8291 and VAPID with no library.                   |
| **Contact form**        | Proof of work, word and personal-data moderation, spam rules and strikes. Messages reach a private channel without exposing any address.                    |
| **Live GitHub data**    | Projects and statistics are pulled from the public API, ranked by recent work, with charts drawn in ASCII.                                                  |
| **Brand assets**        | The icons, favicon and social cards are generated in code from the same 3D model and checked by tests.                                                      |

## A tour of the code

| Path          | Read it for                                                                  |
| ------------- | ---------------------------------------------------------------------------- |
| `src/ascii/`  | The 3D scene shaders (WGSL and GLSL), the glyph atlas, input and motion.     |
| `src/brand/`  | A CPU renderer of the same scene, which draws the icons and cards.           |
| `src/server/` | The contact pipeline, push encryption, GitHub client and security headers.   |
| `src/stats/`  | The ASCII charts, shared by the server and the browser.                      |
| `src/client/` | Small progressive-enhancement scripts: navigation, projects, stats, contact. |
| `src/i18n/`   | Typed English and French messages that cannot drift apart.                   |
| `test/`       | The behaviour behind the claims above.                                       |

## Privacy

No analytics, no tracking cookies and no third-party scripts. The only cookie stores your language. Contact messages are filtered for personal data, and visitors appear only as a salted hash.

## Reporting a problem

Security issues: see [SECURITY.md](SECURITY.md). Anything else: open an issue. Pull requests are not accepted, as explained in the license, I do not allow derivative works.