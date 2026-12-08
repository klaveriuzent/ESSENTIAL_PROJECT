// only these fields: the rest of package.json (scripts, ...) stays out of the docs bundle. What apps install comes
// from the React package (packages/react), the development tools from the project root.
import { dependencies, peerDependencies } from '../../../packages/react/package.json';
import { devDependencies } from '../../../package.json';
import { PACKAGE_INFO, packageRows } from './packages.js';
import { A, C, Table } from './ui.jsx';

const TEXT = {
  head: { id: ['Paket', 'Versi', 'Dipakai di', 'Fungsi'], en: ['Package', 'Version', 'Used in', 'Purpose'] },
  runtime: { id: 'Aplikasi', en: 'Apps' },
  peer: { id: 'Aplikasi (peer)', en: 'Apps (peer)' },
  dev: { id: 'Development', en: 'Development' },
};

/** The npm packages of this project, read from package.json, with what each one is for. */
export default function PackageTable({ lang }) {
  const rows = packageRows({ dependencies, devDependencies, peerDependencies }).map((r) => [
    // the project's own packages live on GitHub Packages, not on npmjs.com
    <A href={r.name.startsWith('@klaveriuzent/') ? `https://github.com/klaveriuzent/ESSENTIAL_PROJECT/pkgs/npm/${r.name.slice('@klaveriuzent/'.length)}` : `https://www.npmjs.com/package/${r.name}`}>{r.name}</A>,
    <C>{r.version}</C>,
    r.runtime ? (r.peer ? TEXT.peer[lang] : TEXT.runtime[lang]) : TEXT.dev[lang],
    PACKAGE_INFO[r.name]?.[lang] ?? '-',
  ]);
  return <Table head={TEXT.head[lang]} rows={rows} />;
}
