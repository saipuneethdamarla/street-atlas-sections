# Contributing

- Report problems or ideas as a GitHub issue. Say which browser and CAD program you use.
- New examples are welcome: add `examples/<street>/site.json`, with a class on every value and no copyrighted imagery or personal data.
- The generator is `app/streetsection.js` and `app/dxf.js`, plain JavaScript without dependencies. After changing it, run `node tools/build.js` on both examples and open the DXF in a CAD program.
- After editing the template or an example site file, run `node tools/build.js --bundle`.
- Keep the rules in the README: do not invent dimensions, buildings or site features.
