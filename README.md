# imanipour.nl · v3 "go crazy edition"

Persoonlijke portfolio van Aryan Imanipour: **Infrastructure & Security**.

> "Security is één grote puzzel. En die los ik graag op."

## Wat zit erin

- **Boot sequence**: BIOS-log, `ACCESS GRANTED`, kiezen tussen binnenkomen met of zonder geluid
- **WebGL-deeltjes** (Three.js + eigen GLSL-shaders + bloom): 20k deeltjes morphen per sectie
  tussen globe, schild, netwerk, kubus, DNA-helix en hangslot, reageren op muis en scrollsnelheid
- **Smooth scroll + scroll-animaties**: Lenis + GSAP (ScrollTrigger, SplitText, ScrambleText),
  horizontaal gepinde projecten, kinetische marquee
- **Werkende terminal** (`` ` `` of de knop): history, tab-completion, nep-filesystem, `sudo`, `nmap`, `neofetch`, `hack`…
- **Command palette** (`⌘K` / `Ctrl+K`)
- **Live simulatie** van het log-routing project (oud vs. nieuw model, 17× kostenverschil)
- **FIREWALL**: canvas-game, blokkeer malware en red de server
- **Privacy recon**: laat lokaal zien wat een site over je browser kan weten (er wordt niks verstuurd)
- **Capture the Flag**: 7 verstopte flags, gevalideerd via SHA-256
- **Secure channel**: contactbericht wordt écht met AES-256-GCM (WebCrypto) versleuteld en daarna via `mailto` verstuurd
- **Gesynthetiseerd geluid** (Web Audio API, geen audiobestanden), 4 thema's (Blue/Red/Purple Team, Matrix),
  hacker mode, custom cursor, magnetische knoppen, CV als PDF (jsPDF, lazy-loaded)

## Lokaal draaien

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # output in dist/
npm run preview
```

## Structuur

```
index.html            alle secties
src/main.js           bootstrap, scroll, animaties, keyboard
src/data.js           content (skills, flags, etc.)
src/modules/          scene (WebGL), terminal, game, logsim, ctf, audio, …
src/styles/main.css   alle styling
public/               favicon, CNAME, robots.txt, .well-known/security.txt
```

## Deploy

GitHub Actions ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)) bouwt bij elke push naar `main`
met Vite en publiceert `dist/` naar GitHub Pages. Instelling: *Settings → Pages → Source = "GitHub Actions"*.
Het custom domein staat in `public/CNAME`.
