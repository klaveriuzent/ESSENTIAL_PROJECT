import { A, C, H2, Note, P, Table, UL } from './ui.jsx';

export default function Introduction() {
  return (
    <>
      <P>
        <b>ESSENTIAL UI</b> is a set of React components I made for building internal web apps: dashboards, master data
        pages, transaction forms, and reports. My goal is simple: a new app should not have to build its page shell,
        sidebar, header, and basic components from scratch.
      </P>

      <H2>Background</H2>
      <P>
        The web apps I usually build, such as purchasing, approval, or monitoring systems, almost always share
        the same pattern: a side menu, a header with the user account, a page title with breadcrumbs, summary
        number tiles, then tables and forms. Until now I often rebuilt or copied that pattern between projects,
        so the look was inconsistent and I had to repeat bug fixes in many places.
      </P>
      <P>
        There is a second reason: security. I have become wary of supply-chain attacks through npm packages, such as
        hijacked packages, look-alike fakes, or hidden transitive dependencies. Every module I install brings others
        along, and each one needs checking one by one: is it safe, does it need an update? As one person building
        many internal apps, that takes a lot of my time. So I built ESSENTIAL UI to contain only the components I
        actually need, written from scratch on top of React and Tailwind CSS, with no large UI library.
      </P>
      <P>I collected those patterns in one place so that:</P>
      <UL>
        <li><b>Starting is faster.</b> Each new project of mine gets a complete, responsive admin shell right away.</li>
        <li><b>The look is consistent.</b> All my apps use the same colors, sizes, and behavior.</li>
        <li><b>Maintenance is easy.</b> I make a fix once, in the component.</li>
        <li>
          <b>There is less to watch.</b> The fewer packages I install, the less I have to monitor, and I can read and
          check every component's code right in the project.
        </li>
        <li>
          <b>It is easy to learn.</b> Every component has live examples whose code you can simply copy.
        </li>
      </UL>

      <H2>Inspiration</H2>
      <P>
        I don't use code from the libraries below. I wrote every component from scratch with React and Tailwind CSS,
        but I took the ideas from them:
      </P>
      <Table
        head={['Source', 'What I took']}
        rows={[
          [
            <A href="https://adminlte.io">AdminLTE</A>,
            'The admin page shell (sidebar, header, footer), the mini sidebar mode, colors, and the small-box/card look.',
          ],
          [<A href="https://coreui.io">CoreUI</A>, 'How to structure admin components in React, and data-driven sidebar navigation.'],
          [
            <A href="https://ant.design">Ant Design</A>,
            'The documentation style (example + code + API table) and the component and prop names: wherever antd has an equivalent component, I use the same names.',
          ],
          [
            <A href="https://www.telerik.com/kendo-ui">Kendo UI</A>,
            'My direction for the future: components for large amounts of data such as grids, filters, and complex forms.',
          ],
        ]}
      />

      <H2>Principles</H2>
      <P>The principles I follow when making each component:</P>
      <UL>
        <li>
          <b>Simple.</b> Components take a few clear props, for example{' '}
          <C>{'<Statistic title="PR" value={150} />'}</C>.
        </li>
        <li>
          <b>Fewer packages, fewer surprises.</b> I only use React, Tailwind CSS, and Lucide icons; no Bootstrap,
          jQuery, or large UI libraries. What I don't install, I don't have to audit. The remaining packages are
          large, widely watched projects, so a regular <C>npm audit</C> is enough for me. Fewer dependencies shrink
          the risk; they don't remove it.
        </li>
        <li>
          <b>Readable code.</b> Each component is a single file that I can easily adapt to a project's needs.
        </li>
        <li>
          <b>Responsive and dark-mode ready</b> from the start.
        </li>
      </UL>

      <H2>How it was built</H2>
      <P>
        I built this project with AI assistance. AI speeds up writing the code; design decisions, review, and the
        project's direction stay with me.
      </P>
      <P>
        For documentation, I considered Storybook, but it felt like more than this project needed. So I built a
        small docs site of my own in the style of Ant Design's docs, with no extra dependencies.
      </P>

      <H2>Technology</H2>
      <P>The technology I use:</P>
      <Table
        head={['Technology', 'Version', 'Used for']}
        rows={[
          ['React', '19', 'Building components'],
          ['Vite', '8', 'Dev server and build'],
          ['Tailwind CSS', '4', 'Styling'],
          ['Lucide', '1.x', 'Icons'],
          ['Source Sans 3', '-', 'Font'],
        ]}
      />

      <Note title="Where next?">
        Read <A href="#/getting-started">Getting Started</A> for the prerequisites and how to run the project, then
        see the full example in <A href="#/adminlayout">AdminLayout</A>.
      </Note>
    </>
  );
}
