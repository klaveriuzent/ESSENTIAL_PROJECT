import { A, C, CodeBlock, H2, H3, Note, OL, P, Table, UL } from './ui.jsx';

export default function GettingStarted() {
  return (
    <>
      <H2>Prerequisites</H2>
      <P>Install the following on your computer before you start:</P>
      <Table
        head={['Software', 'Version', 'Notes']}
        rows={[
          [
            <A href="https://nodejs.org">Node.js</A>,
            <>
              22 LTS or newer
              <br />
              <span className="text-gray-500">(at least 20.19)</span>
            </>,
            'Required. Runs Vite and manages packages. npm is installed together with Node.js.',
          ],
          [<A href="https://git-scm.com">Git</A>, 'Latest', 'Recommended, to keep the history of code changes.'],
          [<A href="https://code.visualstudio.com">VS Code</A>, 'Latest', 'Recommended code editor.'],
          ['Browser', 'Latest Chrome / Edge / Firefox', 'To view the result.'],
        ]}
      />
      <P>Check the installed versions from a terminal:</P>
      <CodeBlock>{`node -v   # must be v20.19 or newer
npm -v
git --version`}</CodeBlock>

      <H3>Recommended VS Code extensions</H3>
      <UL>
        <li>
          <b>Tailwind CSS IntelliSense</b>: autocompletion and color previews for Tailwind classes.
        </li>
        <li>
          <b>ESLint</b> and <b>Prettier</b>: keep the code tidy.
        </li>
      </UL>

      <H2>Running the project</H2>
      <OL>
        <li>Open the project folder in a terminal.</li>
        <li>
          Install all packages (once, or whenever <C>package.json</C> changes):
        </li>
      </OL>
      <CodeBlock>npm install</CodeBlock>
      <OL>
        <li value={3}>Start this documentation. The browser opens automatically:</li>
      </OL>
      <CodeBlock>npm run dev</CodeBlock>
      <P>Other available commands:</P>
      <Table
        head={['Command', 'What it does']}
        rows={[
          [<C>npm run dev</C>, 'Runs the documentation with automatic reload when code changes.'],
          [<C>npm run build</C>, <>Builds a static version into the <C>dist/</C> folder for deploying to a server.</>],
          [<C>npm run preview</C>, <>Previews the <C>build</C> output before deploying.</>],
        ]}
      />

      <H2>Folder structure</H2>
      <CodeBlock>{`src/
├─ components/        ← one folder per component
│  ├─ AdminLayout/     ← page shell + useAdminLayout
│  ├─ AppHeader/
│  ├─ AppSidebar/
│  ├─ AppFooter/
│  ├─ Alert/
│  ├─ Avatar/
│  ├─ Badge/
│  ├─ Button/
│  ├─ Card/
│  ├─ Breadcrumb/  Checkbox/  Collapse/  DatePicker/  Descriptions/  Drawer/  Dropdown/  Form/  Input/  InputNumber/  Modal/  Pagination/  Popconfirm/  Popover/  Progress/  Radio/  Select/  Skeleton/  Steps/  Switch/  Tabs/  Timeline/  Tooltip/  Upload/
│  ├─ Table/           ← data table (sorting, filters + filter row)
│  ├─ Statistic/
│  └─ index.js         ← all exports
├─ docs/               ← this documentation site
│  ├─ demos/<component>/ ← examples (1 file = 1 example)
│  ├─ guides/          ← guide pages (Indonesian & English versions)
│  ├─ i18n.jsx         ← docs language setting (ID / EN)
│  └─ pages.js         ← page list + API tables
├─ lib/cx.js           ← class name join helper
└─ index.css           ← Tailwind + color tokens`}</CodeBlock>

      <H2>Basic usage</H2>
      <P>
        Import components through the <C>@/</C> alias (it points to the <C>src/</C> folder):
      </P>
      <CodeBlock>{`import { Card, Statistic } from '@/components';
import { ClipboardList } from 'lucide-react';

export default function Dashboard() {
  return (
    <>
      <Card><Statistic title="Purchase Request" value={150} prefix={<ClipboardList />} /></Card>
      <Card title="Summary">Card content</Card>
    </>
  );
}`}</CodeBlock>

      <H3>Changing the theme colors</H3>
      <P>
        All colors live in <C>src/index.css</C> in the <C>@theme</C> block. For example, change{' '}
        <C>--color-primary</C> to change the main color in every component.
      </P>

      <H2>Adding to the documentation</H2>
      <UL>
        <li>
          <b>New example:</b> create a file in <C>src/docs/demos/&lt;component&gt;/</C>, for example{' '}
          <C>03-new-example.jsx</C>, starting with a <C>title</C>, <C>title.en</C>, <C>description</C>, and{' '}
          <C>description.en</C> comment. It shows up on the component's page automatically.
        </li>
        <li>
          <b>New component:</b> create the component in <C>src/components/</C>, add one entry to{' '}
          <C>src/docs/pages.js</C> (title, group, API table), then create its demo folder. Translatable text
          is written as <C>{"{ id: '...', en: '...' }"}</C>.
        </li>
      </UL>

      <Note type="warning" title="EBUSY error on npm install / uninstall on Windows?">
        Usually another program still has a folder inside <C>node_modules</C> open, for example a terminal sitting
        in that folder or an <C>npm run dev</C> server that is still running. Close that program, then run the
        command again.
      </Note>
    </>
  );
}
