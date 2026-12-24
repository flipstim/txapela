# txapela

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://github.com/nlamirault/txapela/blob/main/LICENSE)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/nlamirault/txapela/badge)](https://scorecard.dev/viewer/?uri=github.com/nlamirault/txapela)
[![CII Best Practices](https://bestpractices.coreinfrastructure.org/projects/xxxxxx/badge)](https://bestpractices.coreinfrastructure.org/projects/xxxxxxx)

## Features

## Deploy

The game is a static site on Cloudflare Workers Static Assets, served at <https://txapela.flipstim.xyz>.
Cloudflare Workers Builds deploys every push to `main` with `npx wrangler deploy`, configured by [wrangler.jsonc](wrangler.jsonc).

Only `src/index.html` and the built `src/txapela.html` are deployed: [src/.assetsignore](src/.assetsignore) lists the build sources that are not.

Serve the game locally, as it is deployed, on <http://localhost:8787>:

```shell
npx wrangler@4 dev
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
See [CONTRIBUTING](CONTRIBUTING.md)

## License

See [LICENSE](LICENSE)
