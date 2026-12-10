using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;

namespace EssentialUI.Blazor;

/// <summary>
/// Compare (<c>&lt;eui-compare&gt;</c>): two versions of the same view on top of each other (a map, aerial
/// photo or video before and after) with a divider to slide between them. Both layers keep the same size
/// and position, so they line up exactly.
/// <code>
/// &lt;EuiCompare BeforeLabel="2024" AfterLabel="2026" @bind-Value="position"&gt;
///     &lt;BeforeContent&gt;&lt;img src="area-2024.jpg" alt="Area in 2024" /&gt;&lt;/BeforeContent&gt;
///     &lt;AfterContent&gt;&lt;img src="area-2026.jpg" alt="Area in 2026" /&gt;&lt;/AfterContent&gt;
/// &lt;/EuiCompare&gt;
/// </code>
/// Parts: root, before, after, divider, handle, label.
/// </summary>
public sealed class EuiCompare : EuiComponentBase
{
    /// <inheritdoc />
    protected override string TagName => "eui-compare";

    /// <summary>The earlier state, shown before the divider.</summary>
    [Parameter] public RenderFragment? BeforeContent { get; set; }

    /// <summary>The later state, the same size; shown after the divider and sets the height.</summary>
    [Parameter] public RenderFragment? AfterContent { get; set; }

    /// <summary>Divider position in percent, 0 to 100 (for <c>@bind-Value</c>).</summary>
    [Parameter] public double? Value { get; set; }

    /// <summary>The divider moved: its new position.</summary>
    [Parameter] public EventCallback<double> ValueChanged { get; set; }

    /// <summary>Position at first. Default: 50.</summary>
    [Parameter] public double? DefaultValue { get; set; }

    /// <summary>Horizontal (before on the left, default) or vertical (before on top).</summary>
    [Parameter] public CompareLayout? Layout { get; set; }

    /// <summary>Drag the handle (default; the content stays usable) or follow the pointer.</summary>
    [Parameter] public CompareTrigger? Trigger { get; set; }

    /// <summary>Step of the arrow keys, in percent. Default: 1.</summary>
    [Parameter] public double? Step { get; set; }

    /// <summary>Label in the corner of the before side, e.g. "2024".</summary>
    [Parameter] public string? BeforeLabel { get; set; }

    /// <summary>Label in the corner of the after side, e.g. "2026".</summary>
    [Parameter] public string? AfterLabel { get; set; }

    /// <summary>Height, any CSS length (<c>360px</c>, <c>50vh</c>). Default: the height of the after content.</summary>
    [Parameter] public string? Height { get; set; }

    /// <summary>Texts, e.g. <c>{ "label": "Posisi pembanding" }</c>.</summary>
    [Parameter] public System.Text.Json.Nodes.JsonObject? Locale { get; set; }

    /// <inheritdoc />
    protected override IEnumerable<string> OwnEvents => ["euichange"];

    /// <inheritdoc />
    protected override void AddAttributes(EuiAttributes a)
    {
        a.Add("value", Value);
        a.Add("default-value", DefaultValue);
        a.Add("layout", Layout);
        a.Add("trigger", Trigger);
        a.Add("step", Step);
        a.Add("before-label", BeforeLabel);
        a.Add("after-label", AfterLabel);
        a.AddJsonString("height", Height);
        a.AddJson("locale", Locale);
        if (ValueChanged.HasDelegate)
            AddHandler(a, "euichange", e =>
                EuiDetail.TryGet(e.Detail, "value", out var v) && v.ValueKind == System.Text.Json.JsonValueKind.Number
                    ? ValueChanged.InvokeAsync(v.GetDouble())
                    : Task.CompletedTask);
    }

    /// <inheritdoc />
    protected override void BuildContent(RenderTreeBuilder builder)
    {
        AddSlot(builder, 0, "before", BeforeContent, "div");
        AddSlot(builder, 1, "after", AfterContent, "div");
    }
}
