# Changelog

All notable changes to ESSENTIAL UI are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/) (see [RELEASING.md](RELEASING.md)).

## [Unreleased]

### Added
- `ConfigProvider`: app-wide texts (locale), field size / disabled / variant, and theme colors.
- Page templates in the docs: purchase request list, detail and form pages, a purchasing
  dashboard, and a settings page, each a full page inside AdminLayout, ready to copy.
- `npm run visual`: screenshot every demo in light and dark mode and compare with baseline images
  (`--update` to accept changes); HTML report with baseline / current / diff.
- `npm run a11y`: accessibility check of every demo (accessible names, alt text, duplicate ids,
  tab order, keyboard reach, aria references, roles, WCAG AA text contrast).
- `CHANGELOG.md` and `RELEASING.md`.

## [0.1.0] - 2026-12-04

First version: a React component kit (Tailwind CSS v4) for business apps such as purchasing and
approvals, with bilingual (Indonesian / English) docs, a library build, and an MCP server for AI
assistants.

### Added
- **Components (2026-12-04):** 17 more components and three docs pages (Advanced Choices,
  Calendar, Documents & Labels):
  - Data entry: AutoComplete, TagInput, InputOTP (also `Input.OTP`), Rate, TreeSelect, Cascader,
    Transfer, ColorPicker.
  - Data display: Tree, Image with full-screen preview and PreviewGroup, Calendar, Watermark,
    QRCode (own encoder, SVG), Barcode (Code 128).
  - Layout and feedback: Splitter, FloatButton (with Group and BackTop), Tour.
- Slider (single value or range, marks, value tooltip), Carousel (scroll or fade, seamless loop,
  autoplay that pauses for hover / focus / reduced motion, swipe) and DiffViewer (text diff line by
  line with changed words marked, record diff field by field with number deltas).
- MCP server (`npm run mcp`) with `list_components`, `get_component`, `search_docs` and
  `get_guide`, plus a "Using with AI (MCP)" guide; bilingual README.
- FlowDiagram editor (menus, groups, notes, inspector, validation, multi-select, minimap),
  CommentThread, FilterBar, NotificationCenter, SlaBadge, RangePicker with presets, Countdown.
- KanbanBoard (styles, swimlanes), lookup Select with columns, Table groups with subtotals, CSV
  export and print, Card tools, Signature.
- Workflow components (ApprovalFlow, ReasonModal, LineItems, CurrencyInput) and component
  variants; charts (Column, Bar, Line, Area, Pie, Tiny) and loading components (Skeleton,
  LoadingBar).
- Admin layout demo pages (dashboard, items, vendors, purchase request, purchase order, reports,
  settings).
- Row / Col, Space, Spin, Empty, Result, Tag, message, notification; Table expandable rows,
  summary rows and fixed columns.
- Library build so other apps can install the kit (`npm run build:lib`, `npm run pack:lib`), with
  prebuilt CSS, a Tailwind entry and the theme tokens.
- Demo preview page and docs site with lazily loaded demos.

### Changed
- Dark mode pass across components, docs theme switch, header theme switch.
- Own default looks; redesigned message, notification, Breadcrumb, Descriptions, Result, choice
  controls, popups, Upload and picker panels.
- Linting moved to Oxlint; icons are built into the kit; hardened npm installs.

### Fixed
- Priority 1–3 UI bugs from the component audit; keyboard and screen reader improvements.

[Unreleased]: https://github.com/klaveriuzent/ESSENTIAL_PROJECT/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/klaveriuzent/ESSENTIAL_PROJECT/releases/tag/v0.1.0
