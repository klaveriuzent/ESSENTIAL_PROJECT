import ThemeBuilderTool from './ThemeBuilderTool.jsx';
import { A, C, CodeBlock, H2, Note, P, UL } from './ui.jsx';

export default function ThemeBuilder() {
  return (
    <>
      <ThemeBuilderTool />

      <H2>Using the result</H2>
      <UL>
        <li>
          <strong>CSS</strong>: changes the colors for the whole app. Put the <C>@theme</C> block after{' '}
          <C>@import "@klaveriuzent/essential-ui/theme.css"</C> (Tailwind apps), or the <C>:root</C> block after{' '}
          <C>@klaveriuzent/essential-ui/style.css</C> (prebuilt CSS).
        </li>
        <li>
          <strong>ConfigProvider</strong>: changes the colors only for what it wraps, e.g. one module, or one company in a
          multi-company app. Popups opened from inside it (Select, DatePicker, Modal) use the same colors.
        </li>
      </UL>
      <CodeBlock>{`<ConfigProvider theme={{ primary: '#6d28d9' }}>
  <ProcurementModule />
</ConfigProvider>`}</CodeBlock>

      <Note title="Light shades for dark mode">
        In dark mode, colored text (links, icons) uses a lighter shade of the main color so it stays readable. When you
        do not set it, that shade is worked out from the main color; set <C>primaryLight</C> and the like to choose it
        yourself.
      </Note>
      <Note type="warning" title="Check the contrast">
        Primary buttons put white text on the primary color. Colors that are too light (yellow, light green) make that
        text hard to read; the contrast checker above flags ratios under 4.5 : 1.
      </Note>
      <P>
        Language and number format are set through <C>ConfigProvider</C> too; see <A href="#/configprovider">ConfigProvider</A>.
      </P>
    </>
  );
}
