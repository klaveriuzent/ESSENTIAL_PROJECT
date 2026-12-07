using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Web;

namespace EssentialUI.Blazor;

/// <summary>
/// Button (<c>&lt;eui-button&gt;</c>). The root part is a native button (or a link with <see cref="Href"/>),
/// so it submits forms, takes focus and reads well in screen readers.
/// <code>
/// &lt;EuiButton Type="ButtonType.Primary" Icon="plus" OnClick="Create"&gt;New request&lt;/EuiButton&gt;
/// &lt;EuiButton HtmlType="ButtonHtmlType.Submit" Loading="saving"&gt;Save&lt;/EuiButton&gt;
/// </code>
/// Parts for <see cref="EuiComponentBase.ClassNames"/>: root, icon, label, spinner.
/// </summary>
public sealed class EuiButton : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-button";

    /// <summary>Kind of button (older API). Default: <see cref="ButtonType.Default"/>.</summary>
    [Parameter] public ButtonType? Type { get; set; }

    /// <summary>Red version of the type.</summary>
    [Parameter] public bool Danger { get; set; }

    /// <summary>Look; wins over <see cref="Type"/>.</summary>
    [Parameter] public ButtonVariant? Variant { get; set; }

    /// <summary>Color for <see cref="Variant"/>: default, primary, danger, success, warning, or any CSS color such as <c>#7c3aed</c>.</summary>
    [Parameter] public string? Color { get; set; }

    /// <summary>Size. Default: middle, or the provider's size.</summary>
    [Parameter] public EuiSize? Size { get; set; }

    /// <summary>A built-in icon by name, e.g. <c>plus</c>, <c>chevron-down</c>.</summary>
    [Parameter] public string? Icon { get; set; }

    /// <summary>Shape.</summary>
    [Parameter] public ButtonShape? Shape { get; set; }

    /// <summary>Shows a spinner and ignores clicks (a submit button does not submit).</summary>
    [Parameter] public bool Loading { get; set; }

    /// <summary>Disabled.</summary>
    [Parameter] public bool Disabled { get; set; }

    /// <summary>Full width.</summary>
    [Parameter] public bool Block { get; set; }

    /// <summary>Native type of the inner button. Default: <see cref="ButtonHtmlType.Button"/>.</summary>
    [Parameter] public ButtonHtmlType? HtmlType { get; set; }

    /// <summary>Renders a link instead of a button.</summary>
    [Parameter] public string? Href { get; set; }

    /// <summary>Link target, e.g. <c>_blank</c>.</summary>
    [Parameter] public string? Target { get; set; }

    /// <summary>Name sent with the form when this submit button is used.</summary>
    [Parameter] public string? Name { get; set; }

    /// <summary>Value sent with the form when this submit button is used.</summary>
    [Parameter] public string? Value { get; set; }

    /// <summary>Accessible name, needed for icon-only buttons.</summary>
    [Parameter] public string? AriaLabel { get; set; }

    /// <summary>Tooltip text.</summary>
    [Parameter] public string? Title { get; set; }

    /// <summary>Clicked (not while <see cref="Loading"/> or <see cref="Disabled"/>).</summary>
    [Parameter] public EventCallback<MouseEventArgs> OnClick { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("type", Type);
        a.Add("danger", Danger);
        a.Add("variant", Variant);
        a.Add("color", Color);
        a.Add("size", Size);
        a.Add("icon", Icon);
        a.Add("shape", Shape);
        a.Add("loading", Loading);
        a.Add("disabled", Disabled);
        a.Add("block", Block);
        a.Add("html-type", HtmlType);
        a.Add("href", Href);
        a.Add("target", Target);
        a.Add("name", Name);
        a.Add("value", Value);
        a.Add("aria-label", AriaLabel);
        a.Add("title", Title);
        a.AddEvent("onclick", OnClick);
    }
}
