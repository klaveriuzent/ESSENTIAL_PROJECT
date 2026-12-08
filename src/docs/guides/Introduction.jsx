import { A, C, H2, Note, P, Table, UL } from './ui.jsx';

export default function Introduction() {
  return (
    <>
      <P>
        <b>ESSENTIAL UI</b> is a UI library I made for building internal web apps: dashboards, master data
        pages, transaction forms, and reports. My goal is simple: a new app should not have to build its page shell,
        sidebar, header, and basic components from scratch.
      </P>

      <H2>Background</H2>
      <P>
        The internal web apps I build, such as purchasing, approval, and monitoring systems, are almost always made of
        the same pattern: a side menu, a header with the user account, a page title with breadcrumbs, summary number
        tiles, then tables and forms. I kept rebuilding that pattern or copying it from older projects. As a result
        the apps did not look alike, and I had to fix the same bug in many places.
      </P>
      <P>
        The second reason is security. Attacks through npm packages keep growing: hijacked packages, look-alike fakes,
        or hidden dependencies that come along unnoticed. Every package brings others, and all of them need watching:
        are they safe, do they need an update? Since I work on many apps on my own, that watching takes a lot of time.
        So I chose to write only the components I actually need myself, on top of Tailwind CSS, with no
        large UI library.
      </P>
      <P>With all those patterns collected in one place:</P>
      <UL>
        <li>
          <b>New projects start right away.</b> A complete, responsive admin shell is there from day one.
        </li>
        <li><b>The look is consistent.</b> Every app uses the same colors, sizes, and behavior.</li>
        <li>
          <b>A fix is made once.</b> A bug is fixed in the component, and each app only installs the new version.
        </li>
        <li>
          <b>There is less to watch.</b> The fewer packages installed, the less there is to monitor, and every
          component's code can be read right in the project.
        </li>
        <li>
          <b>It is easy to learn.</b> Every component has live examples, and their code can simply be copied.
        </li>
      </UL>

      <H2>Where it is heading</H2>
      <P>
        ESSENTIAL UI started as React components, and it is no longer tied to React alone. It now comes in several
        packages:
      </P>
      <UL>
        <li>
          <b>React</b> (<C>@klaveriuzent/essential-ui</C>): every component.
        </li>
        <li>
          <b>Core</b> (<C>@klaveriuzent/essential-ui-core</C>): the framework-free core (theme, icons, locale texts,
          business logic) the other packages build on.
        </li>
        <li>
          <b>Web Components</b> (<C>@klaveriuzent/essential-ui-wc</C>): <C>{'<eui-*>'}</C> elements for plain HTML,
          server-rendered pages (ASP.NET, Laravel, Django), Angular, Vue and Svelte. Since version 0.3.0.
        </li>
        <li>
          <b>Blazor</b> (<C>Klaveriuzent.EssentialUI.Blazor</C>): typed Razor components over the Web Components. Since
          version 0.3.0.
        </li>
        <li>
          <b>Vue 3</b> (<C>@klaveriuzent/essential-ui-vue</C>): Vue components over the Web Components, with{' '}
          <C>v-model</C>, named slots and events, Nuxt included. Since version 0.4.0.
        </li>
      </UL>
      <P>
        Which package suits which framework, how to install it and which components are available already is on the{' '}
        <A href="#/frameworks">Frameworks &amp; Packages</A> page. Next I will widen the scope further, while staying
        focused on web apps (not mobile or desktop apps):
      </P>
      <UL>
        <li>
          <b>Dedicated Angular and Svelte packages</b>, in that order, after the Vue package. Until then those frameworks
          use the Web Components.
        </li>
        <li>
          <b>Calling APIs.</b> Built-in functions for calling endpoints: sending GET, POST, and other requests, adding
          the login token, handling errors and timeouts, and cancelling requests that are no longer needed. Apps then
          do not need a separate HTTP package.
        </li>
      </UL>

      <H2>Inspiration</H2>
      <P>
        I don't use code from the libraries below. I wrote every component from scratch with Tailwind CSS,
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
          <b>Fewer packages, fewer surprises.</b> The core package has no dependencies, and the other
          packages only depend on the core and their own platform (React, Vue or .NET). No Bootstrap,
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
        Credit to <b>Claude Opus 5.5</b> by Anthropic, which helped write the code, tests and documentation of this
        project: from the React components, the core, Web Components, Blazor and Vue packages to the security review
        and the release workflow.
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
          ['React', '19', 'React package'],
          ['Vue', '3.5', 'Vue package'],
          ['.NET', '8 / 10', 'Blazor package'],
          ['TypeScript', '5.9', 'Types (strict mode) in the core, Web Components, Vue and React packages'],
          ['Vite', '8', 'Dev server and build'],
          ['Tailwind CSS', '4', 'Styling'],
          ['Lucide', '1.x', 'Icon shapes'],
          ['Source Sans 3', '-', 'Font'],
        ]}
      />

      <Note title="Where next?">
        Read <A href="#/getting-started">Getting Started</A> for the prerequisites and how to run the project, then
        see the full example in <A href="#/adminlayout">AdminLayout</A>. Not a React app? Start with{' '}
        <A href="#/frameworks">Frameworks &amp; Packages</A>.
      </Note>
    </>
  );
}
