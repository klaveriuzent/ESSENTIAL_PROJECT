using System.Globalization;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Conversations (<c>&lt;eui-conversations&gt;</c>): the list of chats beside an <see cref="EuiChat"/>, with
/// the last message, time, unread counter, pinned and muted marks, an online dot, and a search box.
/// <code>
/// &lt;EuiConversations Title="Chats" ShowSearch Items="chats" @bind-ActiveKey="active" /&gt;
/// @code {
///     string active = "rina";
///     ConversationItem[] chats = [new("rina", "Rina Wati") { Description = "Quotation attached", Unread = 2, Online = true }];
/// }
/// </code>
/// With <see cref="ActiveKey"/> set the list is controlled: it shows that key and reports picks through
/// <see cref="ActiveKeyChanged"/>. Pinned conversations go first.
/// Parts: root, header, search, list, item, avatar, title, description, time, count, empty.
/// </summary>
public sealed class EuiConversations : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-conversations";

    /// <summary>The conversations.</summary>
    [Parameter, EditorRequired] public IReadOnlyList<ConversationItem>? Items { get; set; }

    /// <summary>The open conversation (controlled). Null: the list keeps its own state.</summary>
    [Parameter] public string? ActiveKey { get; set; }

    /// <summary>A conversation was picked: its key (for <c>@bind-ActiveKey</c>).</summary>
    [Parameter] public EventCallback<string> ActiveKeyChanged { get; set; }

    /// <summary>The conversation open at first (uncontrolled).</summary>
    [Parameter] public string? DefaultActiveKey { get; set; }

    /// <summary>A search box that filters by title and description.</summary>
    [Parameter] public bool ShowSearch { get; set; }

    /// <summary>Title above the list.</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Texts, e.g. <c>{ "search": "Cari percakapan" }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Buttons beside the title (rendered as <c>&lt;span slot="extra"&gt;</c>).</summary>
    [Parameter] public RenderFragment? Extra { get; set; }

    /// <summary>The search text changed (e.g. to search on the server as well).</summary>
    [Parameter] public EventCallback<string> OnSearch { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange", "euisearch"];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        var items = new JsonArray();
        foreach (var item in Items ?? []) items.Add((JsonNode)item.ToJson());
        a.AddJson("items", items);
        a.Add("active-key", ActiveKey);
        a.Add("default-active-key", DefaultActiveKey);
        a.Add("show-search", ShowSearch);
        a.Add("title", Title);
        a.AddJson("locale", Locale);
        if (ActiveKeyChanged.HasDelegate)
            AddHandler(a, "euichange", e => EuiDetail.Str(e.Detail, "activeKey") is { } key ? ActiveKeyChanged.InvokeAsync(key) : Task.CompletedTask);
        if (OnSearch.HasDelegate)
            AddHandler(a, "euisearch", e => OnSearch.InvokeAsync(EuiDetail.Str(e.Detail, "value") ?? ""));
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder) => AddSlot(builder, 0, "extra", Extra);
}

/// <summary>One conversation of <see cref="EuiConversations"/>.</summary>
/// <param name="Key">Unique key.</param>
/// <param name="Title">Name of the person, group or document.</param>
public sealed record ConversationItem(string Key, string Title)
{
    /// <summary>Line under the title, usually the last message.</summary>
    public string? Description { get; init; }
    /// <summary>Time of the last message: the clock time today, a day name or date before.</summary>
    public DateTimeOffset? Time { get; init; }
    /// <summary>Image address of the avatar. Default: the title's initials.</summary>
    public string? Avatar { get; init; }
    /// <summary>Unread messages: a counter and a bold title.</summary>
    public int Unread { get; init; }
    /// <summary>Muted: a grey counter and a muted icon.</summary>
    public bool Muted { get; init; }
    /// <summary>Pinned: listed first, with a pin icon.</summary>
    public bool Pinned { get; init; }
    /// <summary>Online: a green dot on the avatar.</summary>
    public bool Online { get; init; }
    /// <summary>Cannot be picked.</summary>
    public bool Disabled { get; init; }

    /// <summary>The conversation as the JSON the element reads.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject { ["key"] = Key, ["title"] = Title };
        if (Description is not null) o["description"] = Description;
        if (Time is DateTimeOffset t) o["time"] = t.ToString("o", CultureInfo.InvariantCulture);
        if (Avatar is not null) o["avatar"] = Avatar;
        if (Unread > 0) o["unread"] = Unread;
        if (Muted) o["muted"] = true;
        if (Pinned) o["pinned"] = true;
        if (Online) o["online"] = true;
        if (Disabled) o["disabled"] = true;
        return o;
    }
}
