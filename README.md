# Missing you

![Amman at dusk](assets/hero.jpg)

A quiet place for letters, written every time I miss you.

**Read them:** https://maglobyte.github.io/missing-you/

**Know when a new one arrives:** press **Watch** at the top of this page (choose *All activity*). GitHub will tell you each time a letter lands.

**Write back:** open an [issue](https://github.com/MagloByte/missing-you/issues/new?title=A%20letter%20back) — I read every one.

---

<sub>How it works: the page is plain HTML on GitHub Pages. Letters live in `messages.json`. Writing needs a password; the key that lets the page save a letter is sealed with it (`sealed.json`, AES-GCM with a PBKDF2-derived key) and is only unlocked in the browser of whoever knows the word. The page also keeps simple counts (visits, envelopes opened, password tries; numbers only, no names) with the Abacus counter. The pictures and the moving Amman film were made with Higgsfield; the page was designed with Claude.</sub>
