# Releasing ESSENTIAL UI

How a new version of the package is prepared and published. Publishing is a manual step by a
maintainer; nothing here runs automatically.

## Versions

Versions follow [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`.

| Change | Bump | Examples |
|---|---|---|
| Something that can break an app that upgrades | **major** | a prop renamed or removed, a default changed so the look or behaviour differs, a component removed, the CSS entry files moved |
| New things that do not break anything | **minor** | a new component, a new prop, a new locale text with an English default |
| Fixes only | **patch** | a bug fix, a style fix that keeps the intended look, docs |

While the version is `0.x`, a minor bump may still contain breaking changes; say so clearly in the
changelog. From `1.0.0` on, the table above applies strictly.

Deprecate before removing: keep the old prop working for at least one minor version, mention it in
the docs and the changelog under **Deprecated**, then remove it in the next major.

## Checklist

1. **Up to date and clean:** on `main`, `git pull`, and `git status` shows nothing to commit.
2. **All checks pass:**
   ```bash
   npm ci
   npm run check        # lint + unit tests + docs build
   npm run a11y         # accessibility check of every demo
   npm run visual       # screenshots against the baseline; review the report if anything changed
   ```
   When `visual` reports changes, open `tests/visual/report/index.html`. Accept intended changes with
   `npm run visual:update`.
3. **Changelog:** move the items under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) into a new
   `## [x.y.z] - YYYY-MM-DD` section (Added / Changed / Deprecated / Removed / Fixed), and update the
   compare links at the bottom.
4. **Version:** `npm version <major|minor|patch> --no-git-tag-version`, then commit
   `package.json`, `package-lock.json` and `CHANGELOG.md` together: `chore: release vX.Y.Z`.
5. **Package check:**
   ```bash
   npm run pack:lib     # builds lib/ and creates essential-project-X.Y.Z.tgz
   tar -tzf essential-project-*.tgz
   ```
   The archive should hold only `package/package.json`, `package/README*`, `package/CHANGELOG.md`
   (when listed in `files`) and `package/lib/**` (`essential-ui.js`, `style.css`, `tailwind.css`,
   `theme.css`, source maps). No `src/`, `tests/`, `node_modules/` or `.env`.
   Try it in a scratch app: `npm install ../path/to/essential-project-X.Y.Z.tgz`, import a few
   components and the CSS, and run it.
6. **Tag:** `git tag vX.Y.Z && git push origin main --tags`.
7. **Publish** (maintainers only, needs an npm account with access):
   ```bash
   npm login
   npm publish --access public          # add --tag next for a pre-release (x.y.z-beta.n)
   ```
8. **Announce:** create a GitHub release from the tag with the changelog section as its text.

## Pre-releases

Use `x.y.z-beta.N` (`npm version prerelease --preid beta`) and publish with `--tag next`, so
`npm install essential-project` keeps getting the last stable version.

## If something went wrong

- A broken version can be hidden with `npm deprecate essential-project@X.Y.Z "reason"`; publish a
  fixed patch right after. `npm unpublish` only works within 72 hours and should be a last resort.
- Never reuse a version number.
