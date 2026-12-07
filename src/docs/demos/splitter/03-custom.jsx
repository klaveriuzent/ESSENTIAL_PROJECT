/**
 * title: Pegangan sendiri dan gaya per bagian
 * title.en: Own grip and per-part styles
 * description: handleRender mengganti pegangan kecil di tengah pembatas dan menerima { index, dragging, vertical }. classNames mengatur bagian panel, divider, handle, dan collapse.
 * description.en: handleRender replaces the small grip in the middle of a divider and gets { index, dragging, vertical }. classNames styles the panel, divider, handle and collapse parts.
 */
import { GripVerticalIcon, Splitter } from '@/components';

export default function Demo() {
  return (
    <Splitter
      className="h-48 rounded-md border border-line dark:border-line-dark"
      classNames={{ panel: 'p-4', divider: 'bg-primary/30' }}
      handleRender={({ dragging }) => (
        <span className={`flex h-8 w-4 items-center justify-center rounded bg-surface shadow-sm dark:bg-surface-dark ${dragging ? 'text-primary' : 'text-ink/50 dark:text-ink-dark/50'}`}>
          <GripVerticalIcon className="size-3.5" />
        </span>
      )}
    >
      <Splitter.Panel defaultSize="40%" collapsible>
        Item list: office chairs, printer toner, safety helmets
      </Splitter.Panel>
      <Splitter.Panel className="bg-page dark:bg-page-dark">Selected item details</Splitter.Panel>
    </Splitter>
  );
}
