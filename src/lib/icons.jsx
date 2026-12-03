/*
 * Icons used inside the components, so apps do not have to install an icon package for them.
 * Same props as before: size (24), color (currentColor), strokeWidth (2), className, and any SVG
 * attribute. Without aria-label / title / children the icon is hidden from screen readers.
 * Apps import them from '@/components' with an Icon suffix (CheckIcon, SearchIcon, ...) and may also use
 * any other icon set for their own icons, e.g. icon={<Bell />}.
 *
 * To add one: add an `export const Name = icon('Name', [...shapes])` line (24x24 viewBox, stroke-based
 * shapes) and an alias in the export list at the bottom. Shapes so far come from v1.84.0 of the set below.
 *
 * Shapes from Lucide, used under its license:
 * ISC License
 *
 * Copyright (c) 2026 Lucide Icons and Contributors
 *
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 *
 * ---
 *
 * The following Lucide icons are derived from the Feather project:
 *
 * airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out
 *
 * The MIT License (MIT) (for the icons listed above)
 *
 * Copyright (c) 2013-present Cole Bemis
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import { createElement, forwardRef } from 'react';

const Icon = forwardRef(function Icon(
  { node, size = 24, color = 'currentColor', strokeWidth = 2, className, children, ...rest },
  ref,
) {
  const labelled = children || rest['aria-label'] || rest['aria-labelledby'] || rest.title || rest.role;
  return createElement(
    'svg',
    {
      ref,
      xmlns: 'http://www.w3.org/2000/svg',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      className,
      'aria-hidden': labelled ? undefined : 'true',
      ...rest,
    },
    ...node.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs })),
    children,
  );
});

/** Builds an icon component from SVG shapes ([tag, attributes] pairs on a 24x24 grid). Exported as createIcon. */
function icon(name, node) {
  const Component = forwardRef((props, ref) => createElement(Icon, { ref, node, ...props }));
  Component.displayName = name;
  return Component;
}

export const ArrowDownRight = icon('ArrowDownRight', [['path',{d:'m7 7 10 10'}],['path',{d:'M17 7v10H7'}]]);
export const ArrowUpRight = icon('ArrowUpRight', [['path',{d:'M7 7h10v10'}],['path',{d:'M7 17 17 7'}]]);
export const Bell = icon('Bell', [['path',{d:'M10.268 21a2 2 0 0 0 3.464 0'}],['path',{d:'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326'}]]);
export const Bookmark = icon('Bookmark', [['path',{d:'m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z'}]]);
export const Calendar = icon('Calendar', [['path',{d:'M8 2v3'}],['path',{d:'M16 2v3'}],['rect',{x:'3',y:'3',width:'18',height:'18',rx:'2'}],['path',{d:'M3 9h18'}]]);
export const Check = icon('Check', [['path',{d:'M20 6 9 17l-5-5'}]]);
export const CheckCheck = icon('CheckCheck', [['path',{d:'M18 6 7 17l-5-5'}],['path',{d:'m22 10-7.5 7.5L13 16'}]]);
export const ChevronDown = icon('ChevronDown', [['path',{d:'m6 9 6 6 6-6'}]]);
export const ChevronLeft = icon('ChevronLeft', [['path',{d:'m15 18-6-6 6-6'}]]);
export const ChevronRight = icon('ChevronRight', [['path',{d:'m9 18 6-6-6-6'}]]);
export const ChevronUp = icon('ChevronUp', [['path',{d:'m18 15-6-6-6 6'}]]);
export const ChevronsLeft = icon('ChevronsLeft', [['path',{d:'m11 17-5-5 5-5'}],['path',{d:'m18 17-5-5 5-5'}]]);
export const ChevronsRight = icon('ChevronsRight', [['path',{d:'m6 17 5-5-5-5'}],['path',{d:'m13 17 5-5-5-5'}]]);
export const ClipboardPaste = icon('ClipboardPaste', [['path',{d:'M12 14h8'}],['path',{d:'M16 4h2a2 2 0 012 2v2.37'}],['path',{d:'m17 17 3-3-3-3'}],['path',{d:'M8 4H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2v-.37'}],['rect',{x:'8',y:'2',width:'8',height:'4',rx:'1'}]]);
export const Columns3 = icon('Columns3', [['rect',{width:'18',height:'18',x:'3',y:'3',rx:'2'}],['path',{d:'M9 3v18'}],['path',{d:'M15 3v18'}]]);
export const Copy = icon('Copy', [['rect',{width:'14',height:'14',x:'8',y:'8',rx:'2',ry:'2'}],['path',{d:'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'}]]);
export const Circle = icon('Circle', [['circle',{cx:'12',cy:'12',r:'10'}]]);
export const CircleAlert = icon('CircleAlert', [['circle',{cx:'12',cy:'12',r:'10'}],['line',{'x1':'12','x2':'12','y1':'8','y2':'12'}],['line',{'x1':'12','x2':'12.01','y1':'16','y2':'16'}]]);
export const CircleCheck = icon('CircleCheck', [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'m16 9-5.5 5.5L8 12'}]]);
export const CircleX = icon('CircleX', [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'m15 9-6 6'}],['path',{d:'m9 9 6 6'}]]);
export const Clock = icon('Clock', [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'M12 6v6l4 2'}]]);
export const Download = icon('Download', [['path',{d:'M12 15V3'}],['path',{d:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'}],['path',{d:'m7 10 5 5 5-5'}]]);
export const Eye = icon('Eye', [['path',{d:'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0'}],['circle',{cx:'12',cy:'12',r:'3'}]]);
export const EyeOff = icon('EyeOff', [['path',{d:'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49'}],['path',{d:'M14.084 14.158a3 3 0 0 1-4.242-4.242'}],['path',{d:'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143'}],['path',{d:'m2 2 20 20'}]]);
export const FileText = icon('FileText', [['path',{d:'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['path',{d:'M10 9H8'}],['path',{d:'M16 13H8'}],['path',{d:'M16 17H8'}]]);
export const Filter = icon('Filter', [['path',{d:'M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z'}]]);
export const Group = icon('Group', [['path',{d:'M3 7V5c0-1.1.9-2 2-2h2'}],['path',{d:'M17 3h2c1.1 0 2 .9 2 2v2'}],['path',{d:'M21 17v2c0 1.1-.9 2-2 2h-2'}],['path',{d:'M7 21H5c-1.1 0-2-.9-2-2v-2'}],['rect',{width:'7',height:'5',x:'7',y:'7',rx:'1'}],['rect',{width:'7',height:'5',x:'10',y:'12',rx:'1'}]]);
export const Image = icon('Image', [['rect',{width:'18',height:'18',x:'3',y:'3',rx:'2',ry:'2'}],['circle',{cx:'9',cy:'9',r:'2'}],['path',{d:'m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'}]]);
export const Inbox = icon('Inbox', [['polyline',{points:'22 12 16 12 14 15 10 15 8 12 2 12'}],['path',{d:'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z'}]]);
export const Info = icon('Info', [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'M12 16v-4'}],['path',{d:'M12 8h.01'}]]);
export const Loader2 = icon('Loader2', [['path',{d:'M21 12a9 9 0 1 1-6.219-8.56'}]]);
export const Lock = icon('Lock', [['rect',{width:'18',height:'11',x:'3',y:'11',rx:'2',ry:'2'}],['path',{d:'M7 11V7a5 5 0 0 1 10 0v4'}]]);
export const Maximize = icon('Maximize', [['path',{d:'M8 3H5a2 2 0 0 0-2 2v3'}],['path',{d:'M21 8V5a2 2 0 0 0-2-2h-3'}],['path',{d:'M3 16v3a2 2 0 0 0 2 2h3'}],['path',{d:'M16 21h3a2 2 0 0 0 2-2v-3'}]]);
export const Menu = icon('Menu', [['path',{d:'M4 5h16'}],['path',{d:'M4 12h16'}],['path',{d:'M4 19h16'}]]);
export const MessageSquare = icon('MessageSquare', [['path',{d:'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'}]]);
export const Minimize = icon('Minimize', [['path',{d:'M8 3v3a2 2 0 0 1-2 2H3'}],['path',{d:'M21 8h-3a2 2 0 0 1-2-2V3'}],['path',{d:'M3 16h3a2 2 0 0 1 2 2v3'}],['path',{d:'M16 21v-3a2 2 0 0 1 2-2h3'}]]);
export const Minus = icon('Minus', [['path',{d:'M5 12h14'}]]);
export const MinusCircle = icon('MinusCircle', [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'M8 12h8'}]]);
export const Moon = icon('Moon', [['path',{d:'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401'}]]);
export const Paperclip = icon('Paperclip', [['path',{d:'m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551'}]]);
export const Pencil = icon('Pencil', [['path',{d:'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z'}],['path',{d:'m15 5 4 4'}]]);
export const Plus = icon('Plus', [['path',{d:'M5 12h14'}],['path',{d:'M12 5v14'}]]);
export const Printer = icon('Printer', [['path',{d:'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2'}],['path',{d:'M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6'}],['rect',{x:'6',y:'14',width:'12',height:'8',rx:'1'}]]);
export const Redo2 = icon('Redo2', [['path',{d:'m15 14 5-5-5-5'}],['path',{d:'M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13'}]]);
export const Reply = icon('Reply', [['polyline',{points:'9 17 4 12 9 7'}],['path',{d:'M20 18v-2a4 4 0 0 0-4-4H4'}]]);
export const RotateCcw = icon('RotateCcw', [['path',{d:'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8'}],['path',{d:'M3 3v5h5'}]]);
export const Scissors = icon('Scissors', [['circle',{cx:'6',cy:'6',r:'3'}],['path',{d:'M8.12 8.12 12 12'}],['path',{d:'M20 4 8.12 15.88'}],['circle',{cx:'6',cy:'18',r:'3'}],['path',{d:'M14.8 14.8 20 20'}]]);
export const Search = icon('Search', [['path',{d:'m21 21-4.34-4.34'}],['circle',{cx:'11',cy:'11',r:'8'}]]);
export const SearchX = icon('SearchX', [['path',{d:'m13.5 8.5-5 5'}],['path',{d:'m8.5 8.5 5 5'}],['circle',{cx:'11',cy:'11',r:'8'}],['path',{d:'m21 21-4.3-4.3'}]]);
export const Send = icon('Send', [['path',{d:'M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z'}],['path',{d:'m21.854 2.147-10.94 10.939'}]]);
export const ServerCrash = icon('ServerCrash', [['path',{d:'M6 10H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2'}],['path',{d:'M6 14H4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2h-2'}],['path',{d:'M6 6h.01'}],['path',{d:'M6 18h.01'}],['path',{d:'m13 6-4 6h6l-4 6'}]]);
export const SquareDashed = icon('SquareDashed', [['path',{d:'M5 3a2 2 0 0 0-2 2'}],['path',{d:'M19 3a2 2 0 0 1 2 2'}],['path',{d:'M21 19a2 2 0 0 1-2 2'}],['path',{d:'M5 21a2 2 0 0 1-2-2'}],['path',{d:'M9 3h1'}],['path',{d:'M9 21h1'}],['path',{d:'M14 3h1'}],['path',{d:'M14 21h1'}],['path',{d:'M3 9v1'}],['path',{d:'M21 9v1'}],['path',{d:'M3 14v1'}],['path',{d:'M21 14v1'}]]);
export const StickyNote = icon('StickyNote', [['path',{d:'M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z'}],['path',{d:'M15 3v5a1 1 0 0 0 1 1h5'}]]);
export const Sun = icon('Sun', [['circle',{cx:'12',cy:'12',r:'4'}],['path',{d:'M12 2v2'}],['path',{d:'M12 20v2'}],['path',{d:'m4.93 4.93 1.41 1.41'}],['path',{d:'m17.66 17.66 1.41 1.41'}],['path',{d:'M2 12h2'}],['path',{d:'M20 12h2'}],['path',{d:'m6.34 17.66-1.41 1.41'}],['path',{d:'m19.07 4.93-1.41 1.41'}]]);
export const Trash2 = icon('Trash2', [['path',{d:'M10 11v6'}],['path',{d:'M14 11v6'}],['path',{d:'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6'}],['path',{d:'M3 6h18'}],['path',{d:'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'}]]);
export const Ungroup = icon('Ungroup', [['rect',{x:'11',y:'14',width:'10',height:'7',rx:'2'}],['rect',{x:'3',y:'3',width:'10',height:'7',rx:'2'}]]);
export const Unlink = icon('Unlink', [['path',{d:'m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71'}],['path',{d:'m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71'}],['line',{x1:'8',x2:'8',y1:'2',y2:'5'}],['line',{x1:'2',x2:'5',y1:'8',y2:'8'}],['line',{x1:'16',x2:'16',y1:'19',y2:'22'}],['line',{x1:'19',x2:'22',y1:'16',y2:'16'}]]);
export const Undo2 = icon('Undo2', [['path',{d:'M9 14 4 9l5-5'}],['path',{d:'M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11'}]]);
export const WandSparkles = icon('WandSparkles', [['path',{d:'m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72'}],['path',{d:'m14 7 3 3'}],['path',{d:'M5 6v4'}],['path',{d:'M19 14v4'}],['path',{d:'M10 2v2'}],['path',{d:'M7 8H3'}],['path',{d:'M21 16h-4'}],['path',{d:'M11 3H9'}]]);
export const X = icon('X', [['path',{d:'M18 6 6 18'}],['path',{d:'m6 6 12 12'}]]);

// Public names (exported from '@/components' with an Icon suffix, so they never clash with a component)
export {
  icon as createIcon,
  ArrowDownRight as ArrowDownRightIcon,
  ArrowUpRight as ArrowUpRightIcon,
  Bell as BellIcon,
  Bookmark as BookmarkIcon,
  Calendar as CalendarIcon,
  Check as CheckIcon,
  CheckCheck as CheckCheckIcon,
  ChevronDown as ChevronDownIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  ChevronUp as ChevronUpIcon,
  ChevronsLeft as ChevronsLeftIcon,
  ChevronsRight as ChevronsRightIcon,
  ClipboardPaste as ClipboardPasteIcon,
  Columns3 as Columns3Icon,
  Copy as CopyIcon,
  Circle as CircleIcon,
  CircleAlert as CircleAlertIcon,
  CircleCheck as CircleCheckIcon,
  CircleX as CircleXIcon,
  Clock as ClockIcon,
  Download as DownloadIcon,
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  FileText as FileTextIcon,
  Filter as FilterIcon,
  Group as GroupIcon,
  Image as ImageIcon,
  Inbox as InboxIcon,
  Info as InfoIcon,
  Loader2 as Loader2Icon,
  Lock as LockIcon,
  Maximize as MaximizeIcon,
  Menu as MenuIcon,
  MessageSquare as MessageSquareIcon,
  Minimize as MinimizeIcon,
  Minus as MinusIcon,
  MinusCircle as MinusCircleIcon,
  Moon as MoonIcon,
  Paperclip as PaperclipIcon,
  Pencil as PencilIcon,
  Plus as PlusIcon,
  Printer as PrinterIcon,
  Redo2 as Redo2Icon,
  Reply as ReplyIcon,
  RotateCcw as RotateCcwIcon,
  Scissors as ScissorsIcon,
  Search as SearchIcon,
  SearchX as SearchXIcon,
  Send as SendIcon,
  ServerCrash as ServerCrashIcon,
  SquareDashed as SquareDashedIcon,
  StickyNote as StickyNoteIcon,
  Sun as SunIcon,
  Trash2 as Trash2Icon,
  Undo2 as Undo2Icon,
  Ungroup as UngroupIcon,
  Unlink as UnlinkIcon,
  WandSparkles as WandSparklesIcon,
  X as XIcon,
};
