using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Rendering;
using Microsoft.AspNetCore.Components.Web;

namespace EssentialUI.Blazor;

/// <summary>
/// Base of every ESSENTIAL UI component. Renders the matching <c>&lt;eui-*&gt;</c> Web Component with
/// typed parameters turned into attributes; data parameters (class names per part, options, columns)
/// are written as JSON attributes, so the components also work with static server rendering, without
/// any JavaScript interop.
/// </summary>
public abstract class EuiComponentBase : ComponentBase
{
    /// <summary>The custom element name, e.g. <c>eui-button</c>.</summary>
    protected abstract string TagName { get; }

    /// <summary>Extra classes on the root part. They win over the built-in classes for the same CSS property.</summary>
    [Parameter] public string? Class { get; set; }

    /// <summary>Extra inline style on the root part.</summary>
    [Parameter] public string? Style { get; set; }

    /// <summary>Classes per part, keyed by part name (<c>root</c>, <c>icon</c>, <c>label</c>, ...).</summary>
    [Parameter] public IReadOnlyDictionary<string, string>? ClassNames { get; set; }

    /// <summary>Inline styles per part: part name to CSS property to value, e.g. <c>["label"] = new() { ["letter-spacing"] = "1px" }</c>.</summary>
    [Parameter] public IReadOnlyDictionary<string, IReadOnlyDictionary<string, string>>? Styles { get; set; }

    /// <summary>Content of the component.</summary>
    [Parameter] public RenderFragment? ChildContent { get; set; }

    /// <summary>Any other attribute (<c>id</c>, <c>aria-*</c>, <c>data-*</c>, event handlers) goes to the element as is.</summary>
    [Parameter(CaptureUnmatchedValues = true)]
    public IReadOnlyDictionary<string, object>? AdditionalAttributes { get; set; }

    /// <summary>The rendered <c>&lt;eui-*&gt;</c> element, for JavaScript interop.</summary>
    public ElementReference Element { get; protected set; }

    /// <summary>Adds the component's own attributes (typed parameters) to <paramref name="attributes"/>.</summary>
    protected abstract void AddAttributes(EuiAttributes attributes);

    /// <summary>
    /// Element events whose default action is cancelled in the browser, as Blazor event names without
    /// <c>on</c> (e.g. <c>euiclose</c> when the app handles OnClose). Blazor cannot cancel an event from
    /// .NET after it ran, so a component whose callback is bound lets the element do nothing and
    /// re-renders from the app's state instead. Interactive render modes only: static HTML has no events.
    /// </summary>
    protected virtual IEnumerable<string> PreventDefaultEvents => [];

    /// <summary>
    /// The events this element fires itself, as Blazor event names without <c>on</c> (e.g.
    /// <c>euichange</c>). They stop at this element in Blazor's event dispatch, so the same event of a
    /// nested element (an <c>EuiSelect</c> inside an <c>EuiTabs</c> panel) never reaches the callbacks
    /// (or the cancelled default) of the component around it.
    /// </summary>
    protected virtual IEnumerable<string> OwnEvents => [];

    private Dictionary<string, EventCallback<EuiEventArgs>>? _handlers;
    private bool _rendered;

    /// <summary>
    /// True when the component runs interactively (Server, WebAssembly, Auto after start), false for
    /// static and prerendered HTML. On .NET 8, which cannot tell before the first render, it turns true
    /// after the first interactive render (one extra render adds the event flags).
    /// </summary>
    protected bool IsInteractive =>
#if NET9_0_OR_GREATER
        RendererInfo.IsInteractive || _rendered;
#else
        _rendered;
#endif

    /// <inheritdoc />
    protected override void OnAfterRender(bool firstRender)
    {
        // OnAfterRender runs only in interactive rendering
        if (!firstRender || _rendered) return;
        _rendered = true;
#if !NET9_0_OR_GREATER
        if (PreventDefaultEvents.Any() || OwnEvents.Any()) StateHasChanged();
#endif
    }

    /// <summary>
    /// Adds a handler for the element event <paramref name="eventName"/> (e.g. <c>euichange</c>) that
    /// calls <paramref name="handle"/> for events the element fired itself (native browser events of
    /// the same name from inside it are ignored). The callback object is kept between renders.
    /// </summary>
    protected void AddHandler(EuiAttributes attributes, string eventName, Func<EuiEventArgs, Task> handle)
    {
        _handlers ??= new(StringComparer.Ordinal);
        if (!_handlers.TryGetValue(eventName, out var callback))
        {
            callback = EventCallback.Factory.Create<EuiEventArgs>(this, e => e.IsCustom ? handle(e) : Task.CompletedTask);
            _handlers[eventName] = callback;
        }
        attributes.AddHandler("on" + eventName, callback);
    }

    /// <summary>
    /// Renders <paramref name="content"/> inside a <c>&lt;span slot="name"&gt;</c> (or another
    /// <paramref name="element"/>); nothing when null. <paramref name="sequence"/> must differ per call
    /// site in one component.
    /// </summary>
    protected static void AddSlot(RenderTreeBuilder builder, int sequence, string slot, RenderFragment? content, string element = "span")
    {
        builder.OpenRegion(sequence);
        if (content is not null)
        {
            builder.OpenElement(0, element);
            builder.AddAttribute(1, "slot", slot);
            builder.AddContent(2, content);
            builder.CloseElement();
        }
        builder.CloseRegion();
    }

    /// <summary>Renders the content inside the element. Default: <see cref="ChildContent"/>.</summary>
    protected virtual void BuildContent(RenderTreeBuilder builder) => builder.AddContent(0, ChildContent);

    /// <inheritdoc />
    protected override void BuildRenderTree(RenderTreeBuilder builder)
    {
        var attributes = new EuiAttributes();
        attributes.Add("class", Class);
        attributes.Add("style", Style);
        attributes.AddJson("class-names", ClassNames);
        attributes.AddJson("styles", Styles);
        AddAttributes(attributes);

        builder.OpenElement(0, TagName);
        // the app's own attributes first, so the typed parameters win when both are given
        builder.AddMultipleAttributes(1, AdditionalAttributes);
        builder.AddMultipleAttributes(2, attributes.Values);
        if (IsInteractive)
        {
            // static HTML would show these as attributes; they only matter once events can run
            foreach (var name in PreventDefaultEvents) builder.AddEventPreventDefaultAttribute(3, name, true);
            foreach (var name in OwnEvents) builder.AddEventStopPropagationAttribute(4, name, true);
        }
        builder.AddElementReferenceCapture(5, element => Element = element);
        builder.OpenRegion(6);
        BuildContent(builder);
        builder.CloseRegion();
        builder.CloseElement();
    }
}
