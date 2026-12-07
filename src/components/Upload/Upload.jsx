import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react';
import { CircleAlert, Eye, FileText, Image as ImageIcon, Loader2, Trash2 } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useFieldPreset, useFieldProps } from '../Form/context.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, Eye, FileText, Image: ImageIcon, Loader2, Trash2 };

/** Return this from beforeUpload to drop the file completely (Upload.LIST_IGNORE). */
const LIST_IGNORE = Symbol('LIST_IGNORE');

let uidCounter = 0;
const newUid = () => `essential-upload-${Date.now()}-${++uidCounter}`;
const isSvg = (file) => /svg/i.test(file.type ?? '') || /\.svg$/i.test(file.name ?? '');
const isImage = (file) => /^image\//.test(file.type ?? '') || /\.(png|jpe?g|gif|webp|svg)$/i.test(file.name ?? file.url ?? '');

/** Default request: multipart POST with progress's built-in uploader. */
function xhrRequest({ action, method, filename, file, data, headers, withCredentials, onProgress, onSuccess, onError }) {
  const xhr = new XMLHttpRequest();
  const form = new FormData();
  Object.entries(data ?? {}).forEach(([k, v]) => form.append(k, v));
  form.append(filename, file);
  xhr.upload.onprogress = (e) => e.total > 0 && onProgress({ percent: (e.loaded / e.total) * 100 });
  xhr.onerror = () => onError(new Error('Network error'));
  xhr.onload = () => {
    let body = xhr.responseText;
    try {
      body = JSON.parse(body);
    } catch {
      // not JSON; keep the text
    }
    if (xhr.status < 200 || xhr.status >= 300) onError(new Error(`Upload failed (${xhr.status})`), body);
    else onSuccess(body);
  };
  xhr.open(method, action, true);
  xhr.withCredentials = !!withCredentials;
  Object.entries(headers ?? {}).forEach(([k, v]) => v !== null && xhr.setRequestHeader(k, v));
  xhr.send(form);
  return { abort: () => xhr.abort() };
}

function ProgressBar({ percent, slot }) {
  return (
    <span {...slot('progress', 'mt-1 block h-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/15')}>
      <span className="block h-full rounded-full bg-primary transition-[width]" style={{ width: `${Math.round(percent ?? 0)}%` }} />
    </span>
  );
}

const iconButton =
  'flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 dark:text-ink-dark/65 transition-colors hover:bg-black/5 hover:text-ink dark:hover:text-ink-dark dark:hover:bg-white/10 [&_svg]:size-4';

function ListItem({ file, listType, onRemove, onPreview, disabled, locale, slot, showRemove = true, showPreview = true, as: Tag = 'li' }) {
  const { CircleAlert, Eye, FileText, Image: ImageIcon, Loader2, Trash2 } = useIcons(ICONS);
  const error = file.status === 'error';
  const uploading = file.status === 'uploading';
  const thumb = file.thumbUrl ?? file.url;
  const canRemove = !disabled && showRemove;
  // a local (blob:) SVG opened as a page would run its scripts in the app's origin: download it instead
  const localSvg = /^blob:/i.test(file.url ?? '') && isSvg(file);
  const name = file.url && !/^\s*javascript:/i.test(file.url) ? (
    <a
      href={file.url}
      target="_blank"
      rel="noreferrer"
      download={localSvg ? file.name || true : undefined}
      onClick={(e) => onPreview && (e.preventDefault(), onPreview(file))}
      {...slot('item-name', 'truncate hover:text-primary dark:hover:text-primary-light')}
    >
      {file.name}
    </a>
  ) : (
    <span {...slot('item-name', 'truncate')}>{file.name}</span>
  );

  if (listType === 'picture-card') {
    const canPreview = showPreview && !uploading && (file.url || thumb);
    return (
      <Tag {...slot('item', cx('group relative size-26 overflow-hidden rounded-md border p-1.5', error ? 'border-danger' : 'border-line dark:border-line-dark'))}>
        {uploading ? (
          <div className="flex size-full flex-col items-center justify-center gap-1 text-xs text-ink/65 dark:text-ink-dark/65">
            Uploading
            <span className="w-4/5">
              <ProgressBar percent={file.percent} slot={slot} />
            </span>
          </div>
        ) : thumb && isImage(file) ? (
          <img src={thumb} alt={file.name} {...slot('item-icon', 'size-full rounded object-cover')} />
        ) : (
          <div className={cx('flex size-full flex-col items-center justify-center gap-1 px-1 text-center text-xs', error ? 'text-danger dark:text-danger-light' : 'text-ink/65 dark:text-ink-dark/65')}>
            <FileText {...slot('item-icon', 'size-6')} />
            <span {...slot('item-name', 'line-clamp-2 break-all')}>{file.name}</span>
          </div>
        )}
        {(canPreview || canRemove) && (
          <div {...slot('item-actions', 'absolute inset-1.5 flex items-center justify-center gap-1 rounded bg-black/50 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100')}>
            {canPreview && (
              <button type="button" aria-label={locale.preview(file.name)} onClick={() => onPreview?.(file)} {...slot('item-action', cx(iconButton, 'text-white/85 hover:bg-white/20 hover:text-white'))}>
                <Eye />
              </button>
            )}
            {canRemove && (
              <button type="button" aria-label={locale.remove(file.name)} onClick={() => onRemove(file)} {...slot('item-action', cx(iconButton, 'text-white/85 hover:bg-white/20 hover:text-white'))}>
                <Trash2 />
              </button>
            )}
          </div>
        )}
      </Tag>
    );
  }

  const picture = listType === 'picture';
  return (
    <Tag
      {...slot(
        'item',
        cx(
          // every file is a small card: icon tile (or thumbnail), name, progress / error, remove button
          'group flex items-center gap-2.5 rounded-md border bg-surface text-sm dark:bg-surface-dark',
          picture ? 'p-2' : 'py-1.5 pr-1.5 pl-2',
          error ? 'border-danger/60' : 'border-line dark:border-line-dark'
        )
      )}
    >
      {picture ? (
        <span {...slot('item-icon', 'flex size-12 shrink-0 items-center justify-center overflow-hidden rounded bg-page dark:bg-page-dark')}>
          {uploading ? (
            <Loader2 className="size-5 animate-spin text-primary dark:text-primary-light" />
          ) : thumb && isImage(file) ? (
            <img src={thumb} alt="" className="size-full object-cover" />
          ) : (
            <ImageIcon className={cx('size-5', error ? 'text-danger dark:text-danger-light' : 'text-ink/65 dark:text-ink-dark/65')} />
          )}
        </span>
      ) : (
        <span
          aria-hidden="true"
          {...slot(
            'item-icon',
            cx('flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-4', error ? 'bg-danger/10 text-danger-strong dark:text-danger-light' : 'bg-primary/10 text-primary-strong dark:text-primary-light')
          )}
        >
          {uploading ? <Loader2 className="animate-spin" /> : <FileText />}
        </span>
      )}
      <span className={cx('flex min-w-0 flex-1 flex-col', error && 'text-danger dark:text-danger-light')}>
        <span className="flex min-w-0 items-center gap-1.5">
          {name}
          {error && <CircleAlert className="size-3.5 shrink-0" title={file.error?.message} />}
        </span>
        {uploading && <ProgressBar percent={file.percent} slot={slot} />}
        {error && file.error?.message && <span className="text-xs">{file.error.message}</span>}
      </span>
      {canRemove && (
        <button
          type="button"
          aria-label={locale.remove(file.name)}
          onClick={() => onRemove(file)}
          {...slot('item-action', cx(iconButton, !picture && 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'))}
        >
          <Trash2 />
        </button>
      )}
    </Tag>
  );
}

const DEFAULT_LOCALE = { remove: (name) => `Remove ${name}`, preview: (name) => `Preview ${name}` };

/**
 * File upload.
 *
 * @param {string} action                 upload URL (multipart POST); or use customRequest
 * @param {(options) => {abort?}} customRequest   your own upload: call onProgress / onSuccess / onError
 * @param {object[]} fileList / defaultFileList    { uid, name, status, percent, url, thumbUrl, response, error }
 * @param {({file, fileList}) => void} onChange    every add / progress / finish / remove
 * @param {(file, fileList) => boolean|Promise|LIST_IGNORE} beforeUpload   false = add without uploading
 * @param {string} accept                 e.g. ".pdf,image/*"
 * @param {boolean} multiple
 * @param {number} maxCount               1 = new file replaces the old one
 * @param {'text'|'picture'|'picture-card'} listType
 * @param {boolean|{showRemoveIcon?, showPreviewIcon?}} showUploadList   false hides the list; the object
 *                                        hides the remove / preview buttons (preview: picture-card)
 * @param {(originNode, file, fileList, actions: { remove, preview }) => ReactNode} itemRender
 *                                        your own row per file; originNode is the built-in row
 * @param {(file) => boolean|void} onRemove   return false to keep the file
 * @param {(file) => void} onPreview
 * @param {string} name                   form field name of the file
 * @param {object} data / headers
 * @param {boolean} withCredentials
 * @param {boolean} disabled
 * @param {object} classNames / styles    class / style per part: root, trigger (the button area or the
 *                                        drop area), list, item, item-icon, item-name, item-actions
 *                                        (picture-card overlay), item-action (each button), progress
 * Other props (aria-*, data-*, ...) reach the root. Defaults for every Upload can come from
 * <ConfigProvider components={{ Upload: {...} }}> (Upload.Dragger: 'Upload.Dragger' on top of it).
 */
export default function Upload(props) {
  const {
    locale: localeProp,
    action,
    method = 'post',
    name = 'file',
    data,
    headers,
    withCredentials,
    customRequest,
    fileList: fileListProp,
    defaultFileList = [],
    onChange,
    beforeUpload,
    accept,
    multiple = false,
    maxCount,
    listType = 'text',
    showUploadList = true,
    onRemove,
    onPreview,
    itemRender,
    disabled: _disabled,
    className,
    style,
    classNames,
    styles,
    children,
    _dragger = false,
    ...rest
  } = useComponentProps('Upload', props);
  const locale = useComponentLocale('Upload', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Upload');
  const { disabled, id } = useFieldProps({ disabled: props.disabled, preset });
  const slot = slots('upload', { className, style, classNames, styles });
  const [innerList, setInnerList] = useState(defaultFileList);
  const list = fileListProp ?? innerList;
  const listRef = useRef(list);
  listRef.current = list; // latest list for async progress updates
  const requests = useRef({});
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const inputId = useId();

  // Abort running uploads when unmounting. Object URLs stay valid: a controlled fileList can be shown
  // again by a new Upload.
  useEffect(
    () => () => {
      Object.values(requests.current).forEach((r) => r?.abort?.());
    },
    []
  );

  /** Stops a file's upload and frees its preview URL. */
  const release = (file) => {
    requests.current[file.uid]?.abort?.();
    delete requests.current[file.uid];
    if (file.thumbUrl?.startsWith('blob:')) URL.revokeObjectURL(file.thumbUrl);
  };

  const commit = (fileList, file) => {
    listRef.current = fileList;
    if (fileListProp === undefined) setInnerList(fileList);
    onChange?.({ file, fileList });
  };
  const update = (uid, patch) => {
    let changed;
    const next = listRef.current.map((f) => (f.uid === uid ? (changed = { ...f, ...patch }) : f));
    if (changed) commit(next, changed);
  };

  const upload = (item, file) => {
    const request = customRequest ?? xhrRequest;
    requests.current[item.uid] = request({
      action,
      method,
      filename: name,
      file,
      data,
      headers,
      withCredentials,
      onProgress: ({ percent }) => update(item.uid, { percent }),
      onSuccess: (response) => {
        delete requests.current[item.uid];
        update(item.uid, { status: 'done', percent: 100, response, url: response?.url ?? item.url });
      },
      onError: (error, response) => {
        delete requests.current[item.uid];
        update(item.uid, { status: 'error', error, response });
      },
    });
  };

  const addFiles = async (picked) => {
    if (disabled || !picked.length) return;
    let files = [...picked];
    if (accept) {
      const rules = accept.split(',').map((r) => r.trim().toLowerCase());
      files = files.filter((f) =>
        rules.some((r) => (r.startsWith('.') ? f.name.toLowerCase().endsWith(r) : r.endsWith('/*') ? f.type.startsWith(r.slice(0, -1)) : f.type === r))
      );
    }
    for (const file of files) {
      let toUpload = file;
      let send = true;
      if (beforeUpload) {
        try {
          const result = await beforeUpload(file, files);
          if (result === LIST_IGNORE) continue;
          if (result === false) send = false;
          else if (result instanceof Blob) toUpload = result;
        } catch {
          continue; // rejected = skip this file
        }
      }
      const item = {
        uid: newUid(),
        name: file.name,
        size: file.size,
        type: file.type,
        originFileObj: file,
        status: send ? 'uploading' : undefined,
        percent: 0,
        thumbUrl: isImage(file) && listType !== 'text' ? URL.createObjectURL(file) : undefined,
      };
      let next = [...listRef.current, item];
      if (maxCount && next.length > maxCount) {
        // the replaced files stop uploading and release their preview URLs
        next.slice(0, next.length - maxCount).forEach(release);
        next = next.slice(next.length - maxCount);
      }
      commit(next, item);
      if (send) upload(item, toUpload);
    }
  };

  const remove = async (file) => {
    const ok = onRemove ? await onRemove(file) : true;
    if (ok === false) return;
    release(file);
    commit(
      listRef.current.filter((f) => f.uid !== file.uid),
      { ...file, status: 'removed' }
    );
  };

  const open = () => !disabled && inputRef.current?.click();
  const reachedMax = maxCount && maxCount > 1 && list.length >= maxCount;

  const input = (
    <input
      ref={inputRef}
      id={id ?? inputId}
      type="file"
      className="sr-only"
      tabIndex={-1}
      accept={accept}
      multiple={multiple}
      disabled={disabled}
      onChange={(e) => {
        addFiles(e.target.files);
        e.target.value = ''; // allow picking the same file again
      }}
    />
  );

  const dropProps = {
    onDragOver: (e) => {
      e.preventDefault();
      if (!disabled) setDragging(true);
    },
    onDragLeave: (e) => !e.currentTarget.contains(e.relatedTarget) && setDragging(false),
    onDrop: (e) => {
      e.preventDefault();
      setDragging(false);
      addFiles(e.dataTransfer.files);
    },
  };

  const triggerProps = {
    role: 'button',
    tabIndex: disabled ? -1 : 0,
    'aria-disabled': disabled || undefined,
    onClick: open,
    onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open()),
  };

  let trigger = null;
  if (_dragger) {
    trigger = (
      <div
        {...triggerProps}
        {...dropProps}
        {...slot(
          'trigger',
          cx(
            'flex w-full flex-col items-center justify-center rounded-lg border border-dashed px-6 py-8 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
            disabled
              ? 'cursor-not-allowed border-line bg-page opacity-60 dark:border-line-dark dark:bg-page-dark'
              : dragging
                ? 'cursor-copy border-primary bg-primary/5'
                : 'cursor-pointer border-line bg-page hover:border-primary hover:bg-primary/[0.03] dark:border-line-dark dark:bg-page-dark'
          )
        )}
      >
        {children}
      </div>
    );
  } else if (listType === 'picture-card') {
    trigger = !reachedMax && children && (
      <li
        {...triggerProps}
        {...dropProps}
        {...slot(
          'trigger',
          cx(
            'flex size-26 flex-col items-center justify-center gap-1 rounded-md border border-dashed text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
            disabled ? 'cursor-not-allowed border-line opacity-60 dark:border-line-dark' : 'cursor-pointer border-line bg-page hover:border-primary dark:border-line-dark dark:bg-page-dark',
            dragging && 'border-primary'
          )
        )}
      >
        {children}
      </li>
    );
  } else if (isValidElement(children)) {
    // An element such as <Button> is the focusable control itself (its click bubbles up here), so the
    // wrapper is not a second tab stop; a disabled Upload disables the button too.
    trigger = (
      <span onClick={open} {...slot('trigger', cx('inline-flex', disabled && 'cursor-not-allowed'))}>
        {disabled ? cloneElement(children, { disabled: true }) : children}
      </span>
    );
  } else if (children) {
    trigger = (
      <span {...triggerProps} {...slot('trigger', cx('inline-flex rounded outline-none focus-visible:ring-2 focus-visible:ring-primary/30', disabled && 'cursor-not-allowed opacity-60'))}>
        {children}
      </span>
    );
  }

  const listOptions = typeof showUploadList === 'object' && showUploadList ? showUploadList : {};
  const itemProps = {
    listType,
    onRemove: remove,
    onPreview,
    disabled,
    locale,
    slot,
    showRemove: listOptions.showRemoveIcon ?? true,
    showPreview: listOptions.showPreviewIcon ?? true,
  };
  const items = showUploadList
    ? list.map((f) => {
        if (!itemRender) return <ListItem key={f.uid} file={f} {...itemProps} />;
        // your own row: the built-in one (as a div, so it can sit inside your markup) is passed along
        const origin = <ListItem file={f} {...itemProps} as="div" />;
        return (
          <li key={f.uid} className="list-none">
            {itemRender(origin, f, list, { remove: () => remove(f), preview: () => onPreview?.(f) })}
          </li>
        );
      })
    : null;

  if (listType === 'picture-card') {
    return (
      <div {...rest} {...slot('root', '')}>
        {input}
        <ul {...slot('list', 'flex flex-wrap gap-2')}>
          {items}
          {trigger}
        </ul>
      </div>
    );
  }

  return (
    <div {...rest} {...slot('root', 'w-full')}>
      {input}
      {trigger}
      {items?.length > 0 && <ul {...slot('list', 'mt-2 space-y-1.5')}>{items}</ul>}
    </div>
  );
}

/** Large drag-and-drop area (Upload.Dragger). Preset key: 'Upload.Dragger' (on top of 'Upload'). */
function Dragger(props) {
  return <Upload {...useComponentProps('Upload.Dragger', props)} _dragger />;
}

Upload.Dragger = Dragger;
Upload.LIST_IGNORE = LIST_IGNORE;
