// Chat and Conversations: parts and customization, own messages on the right, sending (Enter, Shift + Enter,
// a rejected Promise keeps the text), replies with quotes, files, failed messages with Retry, the unread line,
// and the conversation list (pinned first, counters, search, picking, keyboard).
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Chat from '@/components/Chat/Chat.tsx';
import Conversations from '@/components/Conversations/Conversations.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];

const t = new Date(2026, 11, 9, 10, 0).getTime();
const messages = [
  { key: 1, author: 'Rina', content: 'Hello', time: t },
  { key: 2, author: 'Rina', content: 'Quote attached https://x.id/q', time: t + 6e4, attachments: [{ name: 'q.pdf', size: '1 KB' }] },
  { key: 3, author: 'Me', content: 'Thanks', time: t + 2 * 6e4, status: 'read', replyTo: 2 },
  { key: 4, type: 'system', content: 'Budi joined', time: t + 3 * 6e4 },
  { key: 5, author: 'Me', content: 'Oops', time: t + 4 * 6e4, status: 'failed' },
];

describe('Chat', () => {
  it('marks its parts and takes classNames / styles, rest props and presets', () => {
    const { container } = render(
      <ConfigProvider components={{ Chat: { showAvatar: false } }}>
        <Chat messages={messages} currentUser="Me" title="Rina" onSend={() => {}} id="c" classNames={{ bubble: 'my-bubble' }} styles={{ header: { color: 'red' } }} />
      </ConfigProvider>
    );
    const root = part(container, 'chat');
    expect(root.id).toBe('c');
    expect(root.style.height).toBe('480px');
    expect(part(container, 'chat-header').style.color).toBe('red');
    expect(parts(container, 'chat-bubble').every((b) => b.classList.contains('my-bubble'))).toBe(true);
    expect(part(container, 'chat-avatar')).toBeNull(); // preset showAvatar: false
    expect(part(container, 'chat-day')).not.toBeNull();
    expect(part(container, 'chat-system').textContent).toContain('Budi joined');
    expect(part(container, 'chat-editor')).not.toBeNull();
  });

  it('joins runs, puts own messages on the right, quotes replies and links urls', () => {
    const { container } = render(<Chat messages={messages} currentUser="Me" />);
    const rows = parts(container, 'chat-message');
    expect(rows).toHaveLength(4);
    expect(rows[2].className).toContain('flex-row-reverse');
    expect(rows[0].className).not.toContain('flex-row-reverse');
    // one avatar for the run of two messages from Rina
    expect(parts(container, 'chat-avatar')).toHaveLength(1);
    expect(part(container, 'chat-quote').textContent).toContain('Rina');
    expect(screen.getByRole('link', { name: 'https://x.id/q' }).getAttribute('href')).toBe('https://x.id/q');
    expect(part(container, 'chat-attachment').textContent).toContain('q.pdf');
    // no composer without onSend, no Reply buttons either
    expect(part(container, 'chat-editor')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reply' })).toBeNull();
  });

  it('sends with Enter, adds a line with Shift + Enter, keeps the text when sending fails', async () => {
    const user = userEvent.setup();
    let fail = true;
    const onSend = vi.fn(() => (fail ? Promise.reject(new Error('offline')) : undefined));
    render(<Chat messages={messages} currentUser="Me" onSend={onSend} />);
    const box = screen.getByRole('textbox', { name: 'Type a message…' });
    await user.type(box, 'one{Shift>}{Enter}{/Shift}two');
    expect(box.value).toBe('one\ntwo');
    await user.keyboard('{Enter}');
    expect(onSend).toHaveBeenCalledWith('one\ntwo', { files: [] });
    expect(box.value).toBe('one\ntwo');
    fail = false;
    await user.keyboard('{Enter}');
    expect(box.value).toBe('');
  });

  it('replies with a quote and sends replyTo', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    const { container } = render(<Chat messages={messages} currentUser="Me" onSend={onSend} />);
    await user.click(screen.getAllByRole('button', { name: 'Reply' })[0]);
    expect(part(container, 'chat-reply-preview').textContent).toContain('Replying to Rina');
    await user.keyboard('ok{Enter}');
    expect(onSend).toHaveBeenCalledWith('ok', { files: [], replyTo: 1 });
    expect(part(container, 'chat-reply-preview')).toBeNull();
  });

  it('drops a reply whose message is gone', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    const { container, rerender } = render(<Chat messages={messages} currentUser="Me" onSend={onSend} />);
    await user.click(screen.getAllByRole('button', { name: 'Reply' })[0]);
    rerender(<Chat messages={messages.slice(1)} currentUser="Me" onSend={onSend} />);
    expect(part(container, 'chat-reply-preview')).toBeNull();
    await user.type(screen.getByRole('textbox'), 'hi{Enter}');
    expect(onSend).toHaveBeenCalledWith('hi', { files: [] });
  });

  it('keeps text typed while a message is sending', async () => {
    const user = userEvent.setup();
    let done;
    const onSend = vi.fn(() => new Promise((resolve) => (done = resolve)));
    render(<Chat messages={messages} currentUser="Me" onSend={onSend} />);
    const box = screen.getByRole('textbox');
    await user.type(box, 'one{Enter}');
    await user.type(box, ' two');
    done();
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Send' }).disabled).toBe(false));
    expect(box.value).toBe('one two');
  });

  it('sends picked files', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    const { container } = render(<Chat messages={[]} currentUser="Me" onSend={onSend} attachment />);
    const file = new File(['x'], 'photo.png', { type: 'image/png' });
    await user.upload(container.querySelector('input[type="file"]'), file);
    expect(screen.getByText('photo.png')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSend).toHaveBeenCalledWith('', { files: [file] });
  });

  it('offers Retry on failed messages and shows typing, unread line and empty text', async () => {
    const onRetry = vi.fn();
    const { container, rerender } = render(<Chat messages={messages} currentUser="Me" onRetry={onRetry} typing={['Rina', 'Budi']} unreadFrom={2} />);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledWith(messages[4]);
    expect(part(container, 'chat-typing').textContent).toContain('Rina and Budi are typing…');
    expect(part(container, 'chat-unread').textContent).toBe('Unread messages');
    rerender(<Chat messages={[]} />);
    expect(part(container, 'chat-empty').textContent).toContain('No messages yet');
  });

  it('loads older messages', async () => {
    const onLoadMore = vi.fn();
    render(<Chat messages={messages} hasMore onLoadMore={onLoadMore} />);
    fireEvent.click(screen.getByRole('button', { name: 'Load earlier messages' }));
    expect(onLoadMore).toHaveBeenCalled();
  });

  it('turns the composer off when disabled', () => {
    render(<Chat messages={messages} currentUser="Me" onSend={() => {}} disabled />);
    expect(screen.getByRole('textbox').disabled).toBe(true);
    expect(screen.queryByRole('button', { name: 'Reply' })).toBeNull();
  });
});

describe('Conversations', () => {
  const items = [
    { key: 'a', title: 'Rina Wati', description: 'Quotation attached', unread: 3, online: true },
    { key: 'b', title: 'Warehouse', description: 'Stock count done', unread: 120, muted: true },
    { key: 'c', title: 'PR-2026-0012', description: 'Budget code ok', pinned: true },
    { key: 'd', title: 'Old vendor', disabled: true },
  ];

  it('lists pinned first, shows counters and takes parts', () => {
    const { container } = render(<Conversations items={items} id="cv" classNames={{ item: 'my-row' }} />);
    expect(part(container, 'conversations').id).toBe('cv');
    const rows = parts(container, 'conversations-item');
    expect(parts(container, 'conversations-title').map((r) => r.textContent)).toEqual(['PR-2026-0012', 'Rina Wati', 'Warehouse', 'Old vendor']);
    expect(rows.every((r) => r.classList.contains('my-row'))).toBe(true);
    const counts = parts(container, 'conversations-count');
    expect(counts.map((c) => c.firstChild.textContent)).toEqual(['3', '99+']);
    // screen readers hear the full text, not just the number
    expect(counts[0].textContent).toContain('3 unread messages');
    expect(rows[3].disabled).toBe(true);
  });

  it('picks a conversation (uncontrolled) and moves with the arrow keys', async () => {
    const user = userEvent.setup();
    const onActiveChange = vi.fn();
    const { container } = render(<Conversations items={items} defaultActiveKey="c" onActiveChange={onActiveChange} />);
    const rows = parts(container, 'conversations-item');
    expect(rows[0].getAttribute('aria-current')).toBe('true');
    await user.click(rows[1]);
    expect(onActiveChange).toHaveBeenCalledWith('a', items[0]);
    expect(rows[1].getAttribute('aria-current')).toBe('true');
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(rows[2]);
    await user.keyboard('{ArrowDown}'); // the disabled row is skipped
    expect(document.activeElement).toBe(rows[0]);
  });

  it('searches title and description', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const { container } = render(<Conversations items={items} showSearch onSearch={onSearch} />);
    await user.type(screen.getByRole('searchbox'), 'stock');
    expect(onSearch).toHaveBeenLastCalledWith('stock');
    expect(parts(container, 'conversations-item')).toHaveLength(1);
    await user.type(screen.getByRole('searchbox'), 'zzz');
    expect(part(container, 'conversations-empty').textContent).toContain('No conversations found');
  });
});
