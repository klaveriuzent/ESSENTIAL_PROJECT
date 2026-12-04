import { A, C, CodeBlock, H2, H3, Note, OL, P, Table, UL } from './ui.jsx';

export default function UsingWithAI() {
  return (
    <>
      <P>
        This repository has an <A href="https://modelcontextprotocol.io">MCP</A> (Model Context Protocol) server in the{' '}
        <C>mcp/</C> folder. Once it is connected, the AI assistant in your editor can read ESSENTIAL UI's component list,
        API tables, example code, and guides by itself while it writes code, so the code it writes uses the right props
        and patterns.
      </P>
      <UL>
        <li>
          It reads <C>src/docs/pages.js</C> and <C>src/docs/demos/</C> directly, the same content this documentation
          site shows, so nothing has to be kept up to date separately.
        </li>
        <li>
          It runs on your own computer from the local repository, only reads files, and needs no extra packages: just
          Node.js (see <A href="#/getting-started">Getting Started</A>).
        </li>
      </UL>

      <H2>Available tools</H2>
      <Table
        head={['Tool', 'What it returns']}
        rows={[
          [<C>list_components</C>, 'Every component and guide by menu group, with its id and a short description.'],
          [
            <C>get_component</C>,
            <>
              One component: description, import line, props tables (name, description, type, default), and all its
              examples with their code. Takes an id (<C>table</C>), a table name (<C>Form.Item</C>), or a title.
            </>,
          ],
          [<C>search_docs</C>, <>Finds components by keyword in Indonesian or English, e.g. <C>signature</C>, <C>approval</C>, <C>upload</C>.</>],
          [<C>get_guide</C>, <>A guide page: <C>getting-started</C>, <C>introduction</C>, or <C>ai-mcp</C> (this page).</>],
          [<C>scaffold_page</C>, <>Writes a complete page (<C>list</C>, <C>detail</C>, <C>form</C>, <C>dashboard</C>, <C>approval</C>) from the entity name and its fields, e.g. &quot;Make a Purchase Order approval page with vendor, total and status fields&quot;.</>],
          [<><C>list_patterns</C> / <C>get_pattern</C></>, <>Recipes for common screens, including AI summary, plain-words search and filling fields from a document.</>],
        ]}
      />
      <P>
        Every tool takes <C>lang</C>: <C>id</C> (the default) or <C>en</C>.
      </P>

      <H2>Connecting your editor</H2>
      <P>
        The editor starts the server with <C>node mcp/server.js</C>; you do not keep it running in a terminal. Pick your
        editor:
      </P>

      <H3>Claude Code</H3>
      <P>
        This repository already has a <C>.mcp.json</C>. Open Claude Code in this folder, approve the{' '}
        <C>essential-ui</C> server when asked, then check it with <C>/mcp</C>. For other projects (for example an app
        that uses the package), register it once for all projects with the full path to this repository:
      </P>
      <CodeBlock>{`claude mcp add --scope user essential-ui -- node D:/path/to/ESSENTIAL_PROJECT/mcp/server.js`}</CodeBlock>

      <H3>VS Code (GitHub Copilot, Agent mode)</H3>
      <P>
        This repository already has a <C>.vscode/mcp.json</C>; open it and click <b>Start</b> above the server name. For
        another project, create <C>.vscode/mcp.json</C> in that project:
      </P>
      <CodeBlock>{`{
  "servers": {
    "essential-ui": {
      "type": "stdio",
      "command": "node",
      "args": ["D:/path/to/ESSENTIAL_PROJECT/mcp/server.js"]
    }
  }
}`}</CodeBlock>

      <H3>ChatGPT (Codex)</H3>
      <P>
        OpenAI's Codex (the CLI, the VS Code extension, and the ChatGPT desktop app) reads local MCP servers from one
        shared file, <C>~/.codex/config.toml</C>. Register it once from a terminal:
      </P>
      <CodeBlock>{`codex mcp add essential-ui -- node D:/path/to/ESSENTIAL_PROJECT/mcp/server.js
codex mcp list   # check that the server is registered`}</CodeBlock>
      <P>
        Or write it in <C>~/.codex/config.toml</C> yourself. The format is TOML, not JSON:
      </P>
      <CodeBlock>{`[mcp_servers.essential-ui]
command = "node"
args = ["D:/path/to/ESSENTIAL_PROJECT/mcp/server.js"]`}</CodeBlock>
      <Note type="warning" title="ChatGPT in the browser (chatgpt.com)">
        MCP connectors in the web version of ChatGPT (Settings → Apps &amp; Connectors, Developer mode) can only call
        servers reachable over the internet (HTTPS), while this server runs locally on your own computer. For ChatGPT,
        use Codex as above.
      </Note>

      <H3>Cursor, Claude Desktop, and others</H3>
      <P>
        Most other apps use the <C>mcpServers</C> format: in Cursor the file <C>.cursor/mcp.json</C> (one project) or{' '}
        <C>~/.cursor/mcp.json</C> (all projects), in Claude Desktop <b>Settings → Developer → Edit Config</b>.
      </P>
      <CodeBlock>{`{
  "mcpServers": {
    "essential-ui": {
      "command": "node",
      "args": ["D:/path/to/ESSENTIAL_PROJECT/mcp/server.js"]
    }
  }
}`}</CodeBlock>
      <Note type="info" title="Paths on Windows">
        Replace <C>D:/path/to/ESSENTIAL_PROJECT</C> with where the repository is on your computer. Forward slashes (
        <C>/</C>) work on Windows; if you use backslashes in a JSON file, double them (<C>\\</C>).
      </Note>

      <H2>Checking the server</H2>
      <P>Run it from the repository folder. When this line appears the server is ready; press Ctrl+C to stop it:</P>
      <CodeBlock>{`npm run mcp
# essential-ui MCP server 0.1.0 ready (stdio)`}</CodeBlock>

      <H2>Example requests</H2>
      <UL>
        <li>“Build a Purchase Request list page with a Table, a FilterBar, and an Add button using ESSENTIAL UI.”</li>
        <li>“A leave request form: start–end date, reason, attachment, and signature. Use ESSENTIAL UI components.”</li>
        <li>“Which component shows an approval chain? Show me its props.”</li>
        <li>“How do I install ESSENTIAL UI in another React app and load its CSS?”</li>
      </UL>
      <P>Naming “ESSENTIAL UI” in a request helps the AI reach for these tools instead of guessing props.</P>

      <H2>After the docs change</H2>
      <OL>
        <li>
          Get the latest changes of the repository (<C>git pull</C>).
        </li>
        <li>
          Example code is read again on every tool call. Changes to <C>src/docs/pages.js</C> (API tables, the component
          list) are picked up once the server restarts: in Claude Code through <C>/mcp</C>, in VS Code with{' '}
          <b>Restart</b> in <C>.vscode/mcp.json</C>.
        </li>
      </OL>
    </>
  );
}
