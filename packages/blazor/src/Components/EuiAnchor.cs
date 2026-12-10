using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Anchor (<c>&lt;eui-anchor&gt;</c>): links to the sections of a long page. The section in view is marked
/// while the page scrolls, and a click scrolls to its section.
/// <code>
/// &lt;EuiAnchor Items="links" AffixTop="64" OnChange="Changed" /&gt;
/// @code {
///     AnchorItem[] links = [new("#vendor", "Vendor"), new("#items", "Items") { Children = [new("#tax", "Tax")] }];
/// }
/// </code>
/// Sections need an <c>id</c> (<c>&lt;section id="vendor"&gt;</c>). With a router that uses the hash, set
/// <c>UpdateHash="false"</c>. Parts: root, list, item, link.
/// </summary>
public sealed class EuiAnchor : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-anchor";

    /// <summary>The links.</summary>
    [Parameter] public IReadOnlyList<AnchorItem>? Items { get; set; }

    /// <summary>Vertical list beside the content (default) or a row of links above it.</summary>
    [Parameter] public AnchorDirection? Direction { get; set; }

    /// <summary>Stays in view while the page scrolls. Default: true.</summary>
    [Parameter] public bool? Affix { get; set; }

    /// <summary>Distance from the top while affixed, e.g. the height of a fixed header (px). Called offsetTop in React.</summary>
    [Parameter] public int? AffixTop { get; set; }

    /// <summary>Space left above a section after a click, and where a section counts as reached (px). Default: <see cref="AffixTop"/>.</summary>
    [Parameter] public int? TargetOffset { get; set; }

    /// <summary>Extra margin for reaching a section (px). Default: 5.</summary>
    [Parameter] public int? Bounds { get; set; }

    /// <summary>CSS selector of the scroll area holding the sections. Default: the page.</summary>
    [Parameter] public string? Container { get; set; }

    /// <summary>Replace the current history entry instead of adding one.</summary>
    [Parameter] public bool Replace { get; set; }

    /// <summary>Write the link to the address bar. Default: true.</summary>
    [Parameter] public bool? UpdateHash { get; set; }

    /// <summary>Texts, e.g. <c>{ "label": "Di halaman ini" }</c>.</summary>
    [Parameter] public System.Text.Json.Nodes.JsonObject? Locale { get; set; }

    /// <summary>The active link changed: its href ("" when none).</summary>
    [Parameter] public EventCallback<string> OnChange { get; set; }

    /// <summary>A link was clicked.</summary>
    [Parameter] public EventCallback<AnchorNavigateEventArgs> OnNavigate { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange", "euinavigate"];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        if (Items is { Count: > 0 })
        {
            var items = new System.Text.Json.Nodes.JsonArray();
            foreach (var item in Items) items.Add((System.Text.Json.Nodes.JsonNode)item.ToJson());
            a.AddJson("items", items);
        }
        a.Add("direction", Direction);
        a.AddState("affix", Affix);
        a.Add("affix-top", AffixTop);
        a.Add("target-offset", TargetOffset);
        a.Add("bounds", Bounds);
        a.Add("container", Container);
        a.Add("replace", Replace);
        a.AddState("update-hash", UpdateHash);
        a.AddJson("locale", Locale);
        if (OnChange.HasDelegate)
            AddHandler(a, "euichange", e => OnChange.InvokeAsync(EuiDetail.Str(e.Detail, "activeHref") ?? ""));
        if (OnNavigate.HasDelegate)
            AddHandler(a, "euinavigate", e => OnNavigate.InvokeAsync(new AnchorNavigateEventArgs(EuiDetail.Str(e.Detail, "href") ?? "", EuiDetail.Str(e.Detail, "title") ?? "")));
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
    }
}

/// <summary>One link of <see cref="EuiAnchor"/>.</summary>
/// <param name="Href">"#id" of a section on this page.</param>
/// <param name="Title">Link text.</param>
public sealed record AnchorItem(string Href, string Title)
{
    /// <summary>Unique key. Default: the href.</summary>
    public string? Key { get; init; }

    /// <summary>Links shown indented under this one (vertical only).</summary>
    public IReadOnlyList<AnchorItem>? Children { get; init; }

    /// <summary>The link as the JSON the element reads.</summary>
    public System.Text.Json.Nodes.JsonObject ToJson()
    {
        var o = new System.Text.Json.Nodes.JsonObject { ["href"] = Href, ["title"] = Title };
        if (Key is not null) o["key"] = Key;
        if (Children is { Count: > 0 })
        {
            var kids = new System.Text.Json.Nodes.JsonArray();
            foreach (var c in Children) kids.Add((System.Text.Json.Nodes.JsonNode)c.ToJson());
            o["children"] = kids;
        }
        return o;
    }
}

/// <summary>A link of an <see cref="EuiAnchor"/> was clicked.</summary>
/// <param name="Href">The link.</param>
/// <param name="Title">Its text.</param>
public sealed record AnchorNavigateEventArgs(string Href, string Title);
