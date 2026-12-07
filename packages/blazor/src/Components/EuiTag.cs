using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Tag (<c>&lt;eui-tag&gt;</c>): a short colored label such as a status.
/// <code>
/// &lt;EuiTag Color="success"&gt;Approved&lt;/EuiTag&gt;
/// &lt;EuiTag Color="#7c3aed" Variant="TagVariant.Solid" Icon="star"&gt;Priority&lt;/EuiTag&gt;
/// @foreach (var item in items)
/// {
///     &lt;EuiTag @key="item" Closable OnClose="() =&gt; items.Remove(item)"&gt;@item&lt;/EuiTag&gt;
/// }
/// </code>
/// Closing: without <see cref="OnClose"/> the × hides the tag by itself. With <see cref="OnClose"/>
/// bound the element keeps the tag and the app removes it (Blazor state drives it).
/// Parts for <see cref="EuiComponentBase.ClassNames"/>: root, dot, icon, label, close.
/// </summary>
public sealed class EuiTag : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-tag";

    /// <summary>Preset name (default, primary, success, warning, danger, info, ...) or any CSS color. Default: default.</summary>
    [Parameter] public string? Color { get; set; }

    /// <summary>Look.</summary>
    [Parameter] public TagVariant? Variant { get; set; }

    /// <summary>Border on or off; null keeps the look's default.</summary>
    [Parameter] public bool? Bordered { get; set; }

    /// <summary>Shape. Default: <see cref="TagShape.Default"/>.</summary>
    [Parameter] public TagShape? Shape { get; set; }

    /// <summary>A built-in icon by name, e.g. <c>star</c>.</summary>
    [Parameter] public string? Icon { get; set; }

    /// <summary>Shows a × button.</summary>
    [Parameter] public bool Closable { get; set; }

    /// <summary>A built-in icon by name for the × button.</summary>
    [Parameter] public string? CloseIcon { get; set; }

    /// <summary>Texts, e.g. <c>{ "close": "Hapus" }</c> (the screen reader name of the × button).</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Any icon content (rendered as <c>&lt;span slot="icon"&gt;</c>).</summary>
    [Parameter] public RenderFragment? IconContent { get; set; }

    /// <summary>Any content for the × button (rendered as <c>&lt;span slot="close-icon"&gt;</c>).</summary>
    [Parameter] public RenderFragment? CloseIconContent { get; set; }

    /// <summary>The × was pressed. When bound, the tag stays and the app removes it.</summary>
    [Parameter] public EventCallback OnClose { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euiclose"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents => OnClose.HasDelegate ? ["euiclose"] : [];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("color", Color);
        a.Add("variant", Variant);
        a.AddState("bordered", Bordered);
        a.Add("shape", Shape);
        a.Add("icon", Icon);
        a.Add("closable", Closable);
        a.Add("close-icon", CloseIcon);
        a.AddJson("locale", Locale);
        if (OnClose.HasDelegate) AddHandler(a, "euiclose", _ => OnClose.InvokeAsync());
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "icon", IconContent);
        AddSlot(builder, 2, "close-icon", CloseIconContent);
    }
}

/// <summary>
/// Checkable tag (<c>&lt;eui-checkable-tag&gt;</c>): a tag that toggles like a checkbox (role="checkbox",
/// Space and Enter toggle it). Use <c>@bind-Checked</c>.
/// <code>
/// &lt;EuiCheckableTag @bind-Checked="toner"&gt;Printer toner&lt;/EuiCheckableTag&gt;
/// </code>
/// With <see cref="CheckedChanged"/> bound the element does not toggle by itself: the app's
/// <see cref="Checked"/> value drives it. Without it the element toggles on its own (one-way use).
/// Parts: root, icon.
/// </summary>
public sealed class EuiCheckableTag : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-checkable-tag";

    /// <summary>Checked.</summary>
    [Parameter] public bool Checked { get; set; }

    /// <summary>The user toggled it: the new value (for <c>@bind-Checked</c>).</summary>
    [Parameter] public EventCallback<bool> CheckedChanged { get; set; }

    /// <summary>Shape. Default: <see cref="TagShape.Default"/>.</summary>
    [Parameter] public TagShape? Shape { get; set; }

    /// <summary>A built-in icon by name.</summary>
    [Parameter] public string? Icon { get; set; }

    /// <summary>Any icon content (rendered as <c>&lt;span slot="icon"&gt;</c>).</summary>
    [Parameter] public RenderFragment? IconContent { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange"];

    /// <inheritdoc />
    protected override IEnumerable<string> PreventDefaultEvents => CheckedChanged.HasDelegate ? ["euichange"] : [];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("checked", Checked);
        a.Add("shape", Shape);
        a.Add("icon", Icon);
        if (CheckedChanged.HasDelegate)
            AddHandler(a, "euichange", e => EuiDetail.Bool(e.Detail, "checked") is bool v ? CheckedChanged.InvokeAsync(v) : Task.CompletedTask);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "icon", IconContent);
    }
}
