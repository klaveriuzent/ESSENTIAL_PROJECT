/*
 * Icons used inside the components, so apps do not have to install an icon package for them.
 * Same props as before: size (24), color (currentColor), strokeWidth (2), className, and any SVG
 * attribute. Without aria-label / title / children the icon is hidden from screen readers.
 * Apps import them from '@/components' with an Icon suffix (CheckIcon, SearchIcon, ...) and may also use
 * any other icon set for their own icons, e.g. icon={<Bell />}.
 *
 * To add one: add an `export const Name = icon('Name', [...shapes])` line (24x24 viewBox, stroke-based
 * shapes) and an alias in the export list at the bottom, both in alphabetical order. Shapes so far come from
 * v1.84.0 of the set below; a few keep their older, better known name (TriangleAlert, History, ...).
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
// the shapes live in the core package; this file turns them into React components
import * as shapes from '@klaveriuzent/essential-ui-core/icons.js';
import { createElement, forwardRef } from 'react';
import type { ComponentType, ForwardRefExoticComponent, RefAttributes, SVGProps } from 'react';

/** Props of an icon: size (24), color (currentColor), strokeWidth (2), className, title and any SVG attribute. */
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
  /** Width and height; a number is pixels (default 24) */
  size?: number | string;
  /** Stroke color (default currentColor) */
  color?: string;
  /** Stroke width (default 2) */
  strokeWidth?: number | string;
  /** Tooltip text; also makes the icon visible to screen readers */
  title?: string;
}

/** An icon: a component that takes IconProps (a built-in icon, createIcon(), or an app's own icon). */
export type IconComponent = ComponentType<IconProps>;

/** A built-in icon component (forwards its ref to the <svg>). */
export type BuiltinIcon = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>;

/** SVG shapes of an icon: [tag, attributes] pairs on a 24x24 grid, e.g. [['path', { d: 'M5 12h14' }]]. */
export type IconShapes = ReadonlyArray<ReadonlyArray<string | Record<string, string>>>;

/** Built-in icon names ('ChevronDown', 'X', ...): the keys of ConfigProvider `icons`. */
export type IconName = Exclude<keyof typeof import('./icons.tsx'), `${string}Icon` | 'createIcon'>;

interface IconBaseProps extends IconProps {
  node: IconShapes;
}

const Icon = forwardRef<SVGSVGElement, IconBaseProps>(function Icon(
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
    // a shape is [tag, attributes]; the core data is typed loosely (string | attributes per entry)
    ...node.map(([tag, attrs], i) => createElement(tag as string, { key: i, ...(attrs as Record<string, string>) })),
    children,
  );
});

/** Builds an icon component from SVG shapes ([tag, attributes] pairs on a 24x24 grid). Exported as createIcon. */
function icon(name: string, node: IconShapes): BuiltinIcon {
  const Component = forwardRef<SVGSVGElement, IconProps>((props, ref) => createElement(Icon, { ref, node, ...props }));
  Component.displayName = name;
  return Component;
}

export const Activity = icon('Activity', shapes.Activity);
export const AlarmClock = icon('AlarmClock', shapes.AlarmClock);
export const Archive = icon('Archive', shapes.Archive);
export const ArrowDown = icon('ArrowDown', shapes.ArrowDown);
export const ArrowDownRight = icon('ArrowDownRight', shapes.ArrowDownRight);
export const ArrowLeft = icon('ArrowLeft', shapes.ArrowLeft);
export const ArrowLeftRight = icon('ArrowLeftRight', shapes.ArrowLeftRight);
export const ArrowRight = icon('ArrowRight', shapes.ArrowRight);
export const ArrowRightLeft = icon('ArrowRightLeft', shapes.ArrowRightLeft);
export const ArrowUp = icon('ArrowUp', shapes.ArrowUp);
export const ArrowUpDown = icon('ArrowUpDown', shapes.ArrowUpDown);
export const ArrowUpRight = icon('ArrowUpRight', shapes.ArrowUpRight);
export const AtSign = icon('AtSign', shapes.AtSign);
export const BadgeCheck = icon('BadgeCheck', shapes.BadgeCheck);
export const Ban = icon('Ban', shapes.Ban);
export const Banknote = icon('Banknote', shapes.Banknote);
export const Bell = icon('Bell', shapes.Bell);
export const BellOff = icon('BellOff', shapes.BellOff);
export const BellRing = icon('BellRing', shapes.BellRing);
export const Bookmark = icon('Bookmark', shapes.Bookmark);
export const BookOpen = icon('BookOpen', shapes.BookOpen);
export const Bot = icon('Bot', shapes.Bot);
export const Box = icon('Box', shapes.Box);
export const Boxes = icon('Boxes', shapes.Boxes);
export const Briefcase = icon('Briefcase', shapes.Briefcase);
export const Building = icon('Building', shapes.Building);
export const Building2 = icon('Building2', shapes.Building2);
export const Calculator = icon('Calculator', shapes.Calculator);
export const Calendar = icon('Calendar', shapes.Calendar);
export const CalendarCheck = icon('CalendarCheck', shapes.CalendarCheck);
export const CalendarClock = icon('CalendarClock', shapes.CalendarClock);
export const CalendarDays = icon('CalendarDays', shapes.CalendarDays);
export const CalendarOff = icon('CalendarOff', shapes.CalendarOff);
export const CalendarPlus = icon('CalendarPlus', shapes.CalendarPlus);
export const CalendarRange = icon('CalendarRange', shapes.CalendarRange);
export const CalendarX = icon('CalendarX', shapes.CalendarX);
export const Camera = icon('Camera', shapes.Camera);
export const Car = icon('Car', shapes.Car);
export const ChartArea = icon('ChartArea', shapes.ChartArea);
export const ChartBar = icon('ChartBar', shapes.ChartBar);
export const ChartColumn = icon('ChartColumn', shapes.ChartColumn);
export const ChartLine = icon('ChartLine', shapes.ChartLine);
export const ChartPie = icon('ChartPie', shapes.ChartPie);
export const Check = icon('Check', shapes.Check);
export const CheckCheck = icon('CheckCheck', shapes.CheckCheck);
export const ChevronDown = icon('ChevronDown', shapes.ChevronDown);
export const ChevronLeft = icon('ChevronLeft', shapes.ChevronLeft);
export const ChevronRight = icon('ChevronRight', shapes.ChevronRight);
export const ChevronsLeft = icon('ChevronsLeft', shapes.ChevronsLeft);
export const ChevronsRight = icon('ChevronsRight', shapes.ChevronsRight);
export const ChevronsUpDown = icon('ChevronsUpDown', shapes.ChevronsUpDown);
export const ChevronUp = icon('ChevronUp', shapes.ChevronUp);
export const Circle = icon('Circle', shapes.Circle);
export const CircleAlert = icon('CircleAlert', shapes.CircleAlert);
export const CircleCheck = icon('CircleCheck', shapes.CircleCheck);
export const CircleHelp = icon('CircleHelp', shapes.CircleHelp);
export const CirclePause = icon('CirclePause', shapes.CirclePause);
export const CirclePlus = icon('CirclePlus', shapes.CirclePlus);
export const CircleSlash = icon('CircleSlash', shapes.CircleSlash);
export const CircleUser = icon('CircleUser', shapes.CircleUser);
export const CircleX = icon('CircleX', shapes.CircleX);
export const Clipboard = icon('Clipboard', shapes.Clipboard);
export const ClipboardCheck = icon('ClipboardCheck', shapes.ClipboardCheck);
export const ClipboardList = icon('ClipboardList', shapes.ClipboardList);
export const ClipboardPaste = icon('ClipboardPaste', shapes.ClipboardPaste);
export const Clock = icon('Clock', shapes.Clock);
export const Cloud = icon('Cloud', shapes.Cloud);
export const CloudUpload = icon('CloudUpload', shapes.CloudUpload);
export const Code = icon('Code', shapes.Code);
export const Coins = icon('Coins', shapes.Coins);
export const Columns3 = icon('Columns3', shapes.Columns3);
export const Container = icon('Container', shapes.Container);
export const Copy = icon('Copy', shapes.Copy);
export const CopyCheck = icon('CopyCheck', shapes.CopyCheck);
export const CornerDownLeft = icon('CornerDownLeft', shapes.CornerDownLeft);
export const CreditCard = icon('CreditCard', shapes.CreditCard);
export const Database = icon('Database', shapes.Database);
export const DollarSign = icon('DollarSign', shapes.DollarSign);
export const Download = icon('Download', shapes.Download);
export const Ellipsis = icon('Ellipsis', shapes.Ellipsis);
export const EllipsisVertical = icon('EllipsisVertical', shapes.EllipsisVertical);
export const ExternalLink = icon('ExternalLink', shapes.ExternalLink);
export const Eye = icon('Eye', shapes.Eye);
export const EyeOff = icon('EyeOff', shapes.EyeOff);
export const Factory = icon('Factory', shapes.Factory);
export const File = icon('File', shapes.File);
export const FileChartColumn = icon('FileChartColumn', shapes.FileChartColumn);
export const FileCheck = icon('FileCheck', shapes.FileCheck);
export const FileCheck2 = icon('FileCheck2', shapes.FileCheck2);
export const FileDown = icon('FileDown', shapes.FileDown);
export const FilePen = icon('FilePen', shapes.FilePen);
export const FilePlus = icon('FilePlus', shapes.FilePlus);
export const FilePlus2 = icon('FilePlus2', shapes.FilePlus2);
export const FileSearch = icon('FileSearch', shapes.FileSearch);
export const FileSpreadsheet = icon('FileSpreadsheet', shapes.FileSpreadsheet);
export const FileText = icon('FileText', shapes.FileText);
export const FileUp = icon('FileUp', shapes.FileUp);
export const FileX = icon('FileX', shapes.FileX);
export const Filter = icon('Filter', shapes.Filter);
export const FilterX = icon('FilterX', shapes.FilterX);
export const Flag = icon('Flag', shapes.Flag);
export const Folder = icon('Folder', shapes.Folder);
export const FolderOpen = icon('FolderOpen', shapes.FolderOpen);
export const Forklift = icon('Forklift', shapes.Forklift);
export const Forward = icon('Forward', shapes.Forward);
export const Fuel = icon('Fuel', shapes.Fuel);
export const Gauge = icon('Gauge', shapes.Gauge);
export const GitBranch = icon('GitBranch', shapes.GitBranch);
export const Globe = icon('Globe', shapes.Globe);
export const GripVertical = icon('GripVertical', shapes.GripVertical);
export const Group = icon('Group', shapes.Group);
export const Hand = icon('Hand', shapes.Hand);
export const HandCoins = icon('HandCoins', shapes.HandCoins);
export const Handshake = icon('Handshake', shapes.Handshake);
export const HardDrive = icon('HardDrive', shapes.HardDrive);
export const Headset = icon('Headset', shapes.Headset);
export const History = icon('History', shapes.History);
export const Hourglass = icon('Hourglass', shapes.Hourglass);
export const House = icon('House', shapes.House);
export const IdCard = icon('IdCard', shapes.IdCard);
export const Image = icon('Image', shapes.Image);
export const Inbox = icon('Inbox', shapes.Inbox);
export const Info = icon('Info', shapes.Info);
export const Key = icon('Key', shapes.Key);
export const KeyRound = icon('KeyRound', shapes.KeyRound);
export const Landmark = icon('Landmark', shapes.Landmark);
export const Laptop = icon('Laptop', shapes.Laptop);
export const LayoutDashboard = icon('LayoutDashboard', shapes.LayoutDashboard);
export const LayoutGrid = icon('LayoutGrid', shapes.LayoutGrid);
export const Leaf = icon('Leaf', shapes.Leaf);
export const LifeBuoy = icon('LifeBuoy', shapes.LifeBuoy);
export const Link = icon('Link', shapes.Link);
export const List = icon('List', shapes.List);
export const ListFilter = icon('ListFilter', shapes.ListFilter);
export const Loader2 = icon('Loader2', shapes.Loader2);
export const Lock = icon('Lock', shapes.Lock);
export const LockOpen = icon('LockOpen', shapes.LockOpen);
export const LogIn = icon('LogIn', shapes.LogIn);
export const LogOut = icon('LogOut', shapes.LogOut);
export const Mail = icon('Mail', shapes.Mail);
export const Map = icon('Map', shapes.Map);
export const MapPin = icon('MapPin', shapes.MapPin);
export const Maximize = icon('Maximize', shapes.Maximize);
export const Menu = icon('Menu', shapes.Menu);
export const MessageCircle = icon('MessageCircle', shapes.MessageCircle);
export const MessageSquare = icon('MessageSquare', shapes.MessageSquare);
export const MessagesSquare = icon('MessagesSquare', shapes.MessagesSquare);
export const Minimize = icon('Minimize', shapes.Minimize);
export const Minus = icon('Minus', shapes.Minus);
export const MinusCircle = icon('MinusCircle', shapes.MinusCircle);
export const Monitor = icon('Monitor', shapes.Monitor);
export const Moon = icon('Moon', shapes.Moon);
export const OctagonAlert = icon('OctagonAlert', shapes.OctagonAlert);
export const Package = icon('Package', shapes.Package);
export const PackageCheck = icon('PackageCheck', shapes.PackageCheck);
export const PackagePlus = icon('PackagePlus', shapes.PackagePlus);
export const PackageSearch = icon('PackageSearch', shapes.PackageSearch);
export const PanelLeft = icon('PanelLeft', shapes.PanelLeft);
export const Paperclip = icon('Paperclip', shapes.Paperclip);
export const Pencil = icon('Pencil', shapes.Pencil);
export const Percent = icon('Percent', shapes.Percent);
export const Phone = icon('Phone', shapes.Phone);
export const PiggyBank = icon('PiggyBank', shapes.PiggyBank);
export const Pin = icon('Pin', shapes.Pin);
export const Plane = icon('Plane', shapes.Plane);
export const Play = icon('Play', shapes.Play);
export const Plug = icon('Plug', shapes.Plug);
export const Plus = icon('Plus', shapes.Plus);
export const Power = icon('Power', shapes.Power);
export const Printer = icon('Printer', shapes.Printer);
export const QrCode = icon('QrCode', shapes.QrCode);
export const Receipt = icon('Receipt', shapes.Receipt);
export const ReceiptText = icon('ReceiptText', shapes.ReceiptText);
export const Redo2 = icon('Redo2', shapes.Redo2);
export const RefreshCw = icon('RefreshCw', shapes.RefreshCw);
export const Reply = icon('Reply', shapes.Reply);
export const RotateCcw = icon('RotateCcw', shapes.RotateCcw);
export const RotateCw = icon('RotateCw', shapes.RotateCw);
export const Route = icon('Route', shapes.Route);
export const Save = icon('Save', shapes.Save);
export const Scale = icon('Scale', shapes.Scale);
export const ScanBarcode = icon('ScanBarcode', shapes.ScanBarcode);
export const ScanLine = icon('ScanLine', shapes.ScanLine);
export const Scissors = icon('Scissors', shapes.Scissors);
export const Search = icon('Search', shapes.Search);
export const SearchX = icon('SearchX', shapes.SearchX);
export const Send = icon('Send', shapes.Send);
export const Server = icon('Server', shapes.Server);
export const ServerCrash = icon('ServerCrash', shapes.ServerCrash);
export const Settings = icon('Settings', shapes.Settings);
export const Share2 = icon('Share2', shapes.Share2);
export const Shield = icon('Shield', shapes.Shield);
export const ShieldAlert = icon('ShieldAlert', shapes.ShieldAlert);
export const ShieldCheck = icon('ShieldCheck', shapes.ShieldCheck);
export const Ship = icon('Ship', shapes.Ship);
export const ShoppingCart = icon('ShoppingCart', shapes.ShoppingCart);
export const Siren = icon('Siren', shapes.Siren);
export const SlidersHorizontal = icon('SlidersHorizontal', shapes.SlidersHorizontal);
export const Smartphone = icon('Smartphone', shapes.Smartphone);
export const Sparkles = icon('Sparkles', shapes.Sparkles);
export const Split = icon('Split', shapes.Split);
export const Sprout = icon('Sprout', shapes.Sprout);
export const SquareCheck = icon('SquareCheck', shapes.SquareCheck);
export const SquareDashed = icon('SquareDashed', shapes.SquareDashed);
export const SquareKanban = icon('SquareKanban', shapes.SquareKanban);
export const SquarePen = icon('SquarePen', shapes.SquarePen);
export const Star = icon('Star', shapes.Star);
export const StickyNote = icon('StickyNote', shapes.StickyNote);
export const Store = icon('Store', shapes.Store);
export const Sun = icon('Sun', shapes.Sun);
export const Table = icon('Table', shapes.Table);
export const Tablet = icon('Tablet', shapes.Tablet);
export const Tag = icon('Tag', shapes.Tag);
export const Target = icon('Target', shapes.Target);
export const ThumbsUp = icon('ThumbsUp', shapes.ThumbsUp);
export const Ticket = icon('Ticket', shapes.Ticket);
export const Timer = icon('Timer', shapes.Timer);
export const Tractor = icon('Tractor', shapes.Tractor);
export const Trash = icon('Trash', shapes.Trash);
export const Trash2 = icon('Trash2', shapes.Trash2);
export const TrendingDown = icon('TrendingDown', shapes.TrendingDown);
export const TrendingUp = icon('TrendingUp', shapes.TrendingUp);
export const TriangleAlert = icon('TriangleAlert', shapes.TriangleAlert);
export const Truck = icon('Truck', shapes.Truck);
export const Undo2 = icon('Undo2', shapes.Undo2);
export const Ungroup = icon('Ungroup', shapes.Ungroup);
export const Unlink = icon('Unlink', shapes.Unlink);
export const Upload = icon('Upload', shapes.Upload);
export const User = icon('User', shapes.User);
export const UserCheck = icon('UserCheck', shapes.UserCheck);
export const UserCog = icon('UserCog', shapes.UserCog);
export const UserMinus = icon('UserMinus', shapes.UserMinus);
export const UserPlus = icon('UserPlus', shapes.UserPlus);
export const UserRound = icon('UserRound', shapes.UserRound);
export const Users = icon('Users', shapes.Users);
export const UserX = icon('UserX', shapes.UserX);
export const Wallet = icon('Wallet', shapes.Wallet);
export const WandSparkles = icon('WandSparkles', shapes.WandSparkles);
export const Warehouse = icon('Warehouse', shapes.Warehouse);
export const Wheat = icon('Wheat', shapes.Wheat);
export const Wifi = icon('Wifi', shapes.Wifi);
export const WifiOff = icon('WifiOff', shapes.WifiOff);
export const Workflow = icon('Workflow', shapes.Workflow);
export const Wrench = icon('Wrench', shapes.Wrench);
export const X = icon('X', shapes.X);
export const ZoomIn = icon('ZoomIn', shapes.ZoomIn);
export const ZoomOut = icon('ZoomOut', shapes.ZoomOut);

// Public names (exported from '@/components' with an Icon suffix, so they never clash with a component)
export {
  icon as createIcon,
  Activity as ActivityIcon,
  AlarmClock as AlarmClockIcon,
  Archive as ArchiveIcon,
  ArrowDown as ArrowDownIcon,
  ArrowDownRight as ArrowDownRightIcon,
  ArrowLeft as ArrowLeftIcon,
  ArrowLeftRight as ArrowLeftRightIcon,
  ArrowRight as ArrowRightIcon,
  ArrowRightLeft as ArrowRightLeftIcon,
  ArrowUp as ArrowUpIcon,
  ArrowUpDown as ArrowUpDownIcon,
  ArrowUpRight as ArrowUpRightIcon,
  AtSign as AtSignIcon,
  BadgeCheck as BadgeCheckIcon,
  Ban as BanIcon,
  Banknote as BanknoteIcon,
  Bell as BellIcon,
  BellOff as BellOffIcon,
  BellRing as BellRingIcon,
  Bookmark as BookmarkIcon,
  BookOpen as BookOpenIcon,
  Bot as BotIcon,
  Box as BoxIcon,
  Boxes as BoxesIcon,
  Briefcase as BriefcaseIcon,
  Building as BuildingIcon,
  Building2 as Building2Icon,
  Calculator as CalculatorIcon,
  Calendar as CalendarIcon,
  CalendarCheck as CalendarCheckIcon,
  CalendarClock as CalendarClockIcon,
  CalendarDays as CalendarDaysIcon,
  CalendarOff as CalendarOffIcon,
  CalendarPlus as CalendarPlusIcon,
  CalendarRange as CalendarRangeIcon,
  CalendarX as CalendarXIcon,
  Camera as CameraIcon,
  Car as CarIcon,
  ChartArea as ChartAreaIcon,
  ChartBar as ChartBarIcon,
  ChartColumn as ChartColumnIcon,
  ChartLine as ChartLineIcon,
  ChartPie as ChartPieIcon,
  Check as CheckIcon,
  CheckCheck as CheckCheckIcon,
  ChevronDown as ChevronDownIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  ChevronsLeft as ChevronsLeftIcon,
  ChevronsRight as ChevronsRightIcon,
  ChevronsUpDown as ChevronsUpDownIcon,
  ChevronUp as ChevronUpIcon,
  Circle as CircleIcon,
  CircleAlert as CircleAlertIcon,
  CircleCheck as CircleCheckIcon,
  CircleHelp as CircleHelpIcon,
  CirclePause as CirclePauseIcon,
  CirclePlus as CirclePlusIcon,
  CircleSlash as CircleSlashIcon,
  CircleUser as CircleUserIcon,
  CircleX as CircleXIcon,
  Clipboard as ClipboardIcon,
  ClipboardCheck as ClipboardCheckIcon,
  ClipboardList as ClipboardListIcon,
  ClipboardPaste as ClipboardPasteIcon,
  Clock as ClockIcon,
  Cloud as CloudIcon,
  CloudUpload as CloudUploadIcon,
  Code as CodeIcon,
  Coins as CoinsIcon,
  Columns3 as Columns3Icon,
  Container as ContainerIcon,
  Copy as CopyIcon,
  CopyCheck as CopyCheckIcon,
  CornerDownLeft as CornerDownLeftIcon,
  CreditCard as CreditCardIcon,
  Database as DatabaseIcon,
  DollarSign as DollarSignIcon,
  Download as DownloadIcon,
  Ellipsis as EllipsisIcon,
  EllipsisVertical as EllipsisVerticalIcon,
  ExternalLink as ExternalLinkIcon,
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  Factory as FactoryIcon,
  File as FileIcon,
  FileChartColumn as FileChartColumnIcon,
  FileCheck as FileCheckIcon,
  FileCheck2 as FileCheck2Icon,
  FileDown as FileDownIcon,
  FilePen as FilePenIcon,
  FilePlus as FilePlusIcon,
  FilePlus2 as FilePlus2Icon,
  FileSearch as FileSearchIcon,
  FileSpreadsheet as FileSpreadsheetIcon,
  FileText as FileTextIcon,
  FileUp as FileUpIcon,
  FileX as FileXIcon,
  Filter as FilterIcon,
  FilterX as FilterXIcon,
  Flag as FlagIcon,
  Folder as FolderIcon,
  FolderOpen as FolderOpenIcon,
  Forklift as ForkliftIcon,
  Forward as ForwardIcon,
  Fuel as FuelIcon,
  Gauge as GaugeIcon,
  GitBranch as GitBranchIcon,
  Globe as GlobeIcon,
  GripVertical as GripVerticalIcon,
  Group as GroupIcon,
  Hand as HandIcon,
  HandCoins as HandCoinsIcon,
  Handshake as HandshakeIcon,
  HardDrive as HardDriveIcon,
  Headset as HeadsetIcon,
  History as HistoryIcon,
  Hourglass as HourglassIcon,
  House as HouseIcon,
  IdCard as IdCardIcon,
  Image as ImageIcon,
  Inbox as InboxIcon,
  Info as InfoIcon,
  Key as KeyIcon,
  KeyRound as KeyRoundIcon,
  Landmark as LandmarkIcon,
  Laptop as LaptopIcon,
  LayoutDashboard as LayoutDashboardIcon,
  LayoutGrid as LayoutGridIcon,
  Leaf as LeafIcon,
  LifeBuoy as LifeBuoyIcon,
  Link as LinkIcon,
  List as ListIcon,
  ListFilter as ListFilterIcon,
  Loader2 as Loader2Icon,
  Lock as LockIcon,
  LockOpen as LockOpenIcon,
  LogIn as LogInIcon,
  LogOut as LogOutIcon,
  Mail as MailIcon,
  Map as MapIcon,
  MapPin as MapPinIcon,
  Maximize as MaximizeIcon,
  Menu as MenuIcon,
  MessageCircle as MessageCircleIcon,
  MessageSquare as MessageSquareIcon,
  MessagesSquare as MessagesSquareIcon,
  Minimize as MinimizeIcon,
  Minus as MinusIcon,
  MinusCircle as MinusCircleIcon,
  Monitor as MonitorIcon,
  Moon as MoonIcon,
  OctagonAlert as OctagonAlertIcon,
  Package as PackageIcon,
  PackageCheck as PackageCheckIcon,
  PackagePlus as PackagePlusIcon,
  PackageSearch as PackageSearchIcon,
  PanelLeft as PanelLeftIcon,
  Paperclip as PaperclipIcon,
  Pencil as PencilIcon,
  Percent as PercentIcon,
  Phone as PhoneIcon,
  PiggyBank as PiggyBankIcon,
  Pin as PinIcon,
  Plane as PlaneIcon,
  Play as PlayIcon,
  Plug as PlugIcon,
  Plus as PlusIcon,
  Power as PowerIcon,
  Printer as PrinterIcon,
  QrCode as QrCodeIcon,
  Receipt as ReceiptIcon,
  ReceiptText as ReceiptTextIcon,
  Redo2 as Redo2Icon,
  RefreshCw as RefreshCwIcon,
  Reply as ReplyIcon,
  RotateCcw as RotateCcwIcon,
  RotateCw as RotateCwIcon,
  Route as RouteIcon,
  Save as SaveIcon,
  Scale as ScaleIcon,
  ScanBarcode as ScanBarcodeIcon,
  ScanLine as ScanLineIcon,
  Scissors as ScissorsIcon,
  Search as SearchIcon,
  SearchX as SearchXIcon,
  Send as SendIcon,
  Server as ServerIcon,
  ServerCrash as ServerCrashIcon,
  Settings as SettingsIcon,
  Share2 as Share2Icon,
  Shield as ShieldIcon,
  ShieldAlert as ShieldAlertIcon,
  ShieldCheck as ShieldCheckIcon,
  Ship as ShipIcon,
  ShoppingCart as ShoppingCartIcon,
  Siren as SirenIcon,
  SlidersHorizontal as SlidersHorizontalIcon,
  Smartphone as SmartphoneIcon,
  Sparkles as SparklesIcon,
  Split as SplitIcon,
  Sprout as SproutIcon,
  SquareCheck as SquareCheckIcon,
  SquareDashed as SquareDashedIcon,
  SquareKanban as SquareKanbanIcon,
  SquarePen as SquarePenIcon,
  Star as StarIcon,
  StickyNote as StickyNoteIcon,
  Store as StoreIcon,
  Sun as SunIcon,
  Table as TableIcon,
  Tablet as TabletIcon,
  Tag as TagIcon,
  Target as TargetIcon,
  ThumbsUp as ThumbsUpIcon,
  Ticket as TicketIcon,
  Timer as TimerIcon,
  Tractor as TractorIcon,
  Trash as TrashIcon,
  Trash2 as Trash2Icon,
  TrendingDown as TrendingDownIcon,
  TrendingUp as TrendingUpIcon,
  TriangleAlert as TriangleAlertIcon,
  Truck as TruckIcon,
  Undo2 as Undo2Icon,
  Ungroup as UngroupIcon,
  Unlink as UnlinkIcon,
  Upload as UploadIcon,
  User as UserIcon,
  UserCheck as UserCheckIcon,
  UserCog as UserCogIcon,
  UserMinus as UserMinusIcon,
  UserPlus as UserPlusIcon,
  UserRound as UserRoundIcon,
  Users as UsersIcon,
  UserX as UserXIcon,
  Wallet as WalletIcon,
  WandSparkles as WandSparklesIcon,
  Warehouse as WarehouseIcon,
  Wheat as WheatIcon,
  Wifi as WifiIcon,
  WifiOff as WifiOffIcon,
  Workflow as WorkflowIcon,
  Wrench as WrenchIcon,
  X as XIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
};
