using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Ribbon (<c>&lt;eui-ribbon&gt;</c>, Badge.Ribbon): a label on the top corner of its content, usually a card,
/// sticking out past its edge with a folded corner under it.
/// <code>
/// &lt;EuiRibbon Text="New" Color="success"&gt;&lt;EuiCard Title="Purchase portal"&gt;...&lt;/EuiCard&gt;&lt;/EuiRibbon&gt;
/// &lt;EuiRibbon Placement="RibbonPlacement.Start"&gt;&lt;TextContent&gt;&lt;b&gt;v0.6.0&lt;/b&gt;&lt;/TextContent&gt;&lt;ChildContent&gt;...&lt;/ChildContent&gt;&lt;/EuiRibbon&gt;
/// </code>
/// Parts: root, ribbon, text, corner. No events.
/// </summary>
public sealed class EuiRibbon : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-ribbon";

    /// <summary>Text on the ribbon, e.g. "New", a version, a status.</summary>
    [Parameter] public string? Text { get; set; }

    /// <summary>Theme or preset name, or a plain CSS color. Default: primary.</summary>
    [Parameter] public string? Color { get; set; }

    /// <summary>Corner it sits on. Default: end (right in left-to-right pages).</summary>
    [Parameter] public RibbonPlacement? Placement { get; set; }

    /// <summary>Any content as the ribbon text (rendered as <c>&lt;span slot="text"&gt;</c>).</summary>
    [Parameter] public RenderFragment? TextContent { get; set; }

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("text", Text);
        a.Add("color", Color);
        a.Add("placement", Placement);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        builder.AddContent(0, ChildContent);
        AddSlot(builder, 1, "text", TextContent);
    }
}
