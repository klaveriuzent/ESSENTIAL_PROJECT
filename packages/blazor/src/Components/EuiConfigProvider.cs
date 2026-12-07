using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;

namespace EssentialUI.Blazor;

/// <summary>
/// Settings for every ESSENTIAL UI component inside (<c>&lt;eui-config-provider&gt;</c>): theme tokens,
/// default props per component and the default size. Providers nest; the inner one wins per setting,
/// and the parameters given on a component still win over its preset.
/// <code>
/// &lt;EuiConfigProvider Theme="new() { Primary = &quot;#7c3aed&quot;, BorderRadius = 8 }"
///                    Components="presets" ComponentSize="EuiSize.Small"&gt;
///     ...
/// &lt;/EuiConfigProvider&gt;
/// @code {
///     JsonObject presets = new() { ["Button"] = new JsonObject { ["shape"] = "round" } };
/// }
/// </code>
/// </summary>
public sealed class EuiConfigProvider : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-config-provider";

    /// <summary>Theme tokens (colors, corner radius, spacing).</summary>
    [Parameter] public EuiTheme? Theme { get; set; }

    /// <summary>Default props per component name: <c>{ "Button": { "shape": "round" }, "Card": { "variant": "outlined" } }</c>.</summary>
    [Parameter] public JsonObject? Components { get; set; }

    /// <summary>Texts per component (a locale pack), e.g. <c>{ "Table": { "emptyText": "Belum ada data" } }</c>.</summary>
    [Parameter] public JsonObject? Locale { get; set; }

    /// <summary>Default size of buttons and fields inside.</summary>
    [Parameter] public EuiSize? ComponentSize { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.AddJson("theme", Theme?.ToJson());
        a.AddJson("components", Components);
        a.AddJson("locale", Locale);
        a.Add("component-size", ComponentSize);
    }
}

/// <summary>
/// Theme tokens as CSS values. Colors not given keep the defaults; the light (dark mode) and strong
/// (text on a tint) shades of a brand color are worked out when left out.
/// </summary>
public sealed record EuiTheme
{
    /// <summary>Main color, e.g. <c>#0d6efd</c>.</summary>
    public string? Primary { get; init; }
    /// <summary>Secondary color.</summary>
    public string? Secondary { get; init; }
    /// <summary>Success color.</summary>
    public string? Success { get; init; }
    /// <summary>Info color.</summary>
    public string? Info { get; init; }
    /// <summary>Warning color.</summary>
    public string? Warning { get; init; }
    /// <summary>Danger color.</summary>
    public string? Danger { get; init; }
    /// <summary>Page background.</summary>
    public string? Page { get; init; }
    /// <summary>Surface (cards, popups) background.</summary>
    public string? Surface { get; init; }
    /// <summary>Border color.</summary>
    public string? Line { get; init; }
    /// <summary>Text color.</summary>
    public string? Ink { get; init; }
    /// <summary>Font family.</summary>
    public string? FontFamily { get; init; }
    /// <summary>Medium corner radius in pixels (default 6); the other radii scale with it.</summary>
    public double? BorderRadius { get; init; }
    /// <summary>Spacing step in pixels (default 4): heights, paddings and gaps are multiples of it.</summary>
    public double? Spacing { get; init; }
    /// <summary>Height of a badge count in pixels (default 18), tuned with <see cref="BadgeFontSize"/> for the default font.</summary>
    public double? BadgeSize { get; init; }
    /// <summary>Font size of a badge count in pixels (default 11.5); change both badge values when you use another font.</summary>
    public double? BadgeFontSize { get; init; }

    /// <summary>The tokens as the JSON the Web Components read.</summary>
    public JsonObject ToJson()
    {
        var o = new JsonObject();
        void Put(string key, string? value)
        {
            if (!string.IsNullOrEmpty(value)) o[key] = value;
        }
        Put("primary", Primary);
        Put("secondary", Secondary);
        Put("success", Success);
        Put("info", Info);
        Put("warning", Warning);
        Put("danger", Danger);
        Put("page", Page);
        Put("surface", Surface);
        Put("line", Line);
        Put("ink", Ink);
        Put("fontFamily", FontFamily);
        if (BorderRadius is double r) o["borderRadius"] = r;
        if (Spacing is double s) o["spacing"] = s;
        if (BadgeSize is double bs) o["badgeSize"] = bs;
        if (BadgeFontSize is double bf) o["badgeFontSize"] = bf;
        return o;
    }
}
