using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Components;

namespace EssentialUI.Blazor;

/// <summary>
/// The attributes a component writes on its element. Null values and <c>false</c> are left out (a
/// boolean attribute is present only when true), as the Web Components expect.
/// </summary>
public sealed class EuiAttributes
{
    private readonly Dictionary<string, object> _values = new(StringComparer.Ordinal);

    /// <summary>The attributes to render.</summary>
    public IReadOnlyDictionary<string, object> Values => _values;

    /// <summary>Adds a text attribute; null or empty leaves it out.</summary>
    public void Add(string name, string? value)
    {
        if (!string.IsNullOrEmpty(value)) _values[name] = value;
    }

    /// <summary>Adds a boolean attribute: present when true, left out when false.</summary>
    public void Add(string name, bool value)
    {
        if (value) _values[name] = true;
    }

    /// <summary>Adds a number attribute (invariant culture); null leaves it out.</summary>
    public void Add(string name, double? value)
    {
        if (value is double v) _values[name] = v.ToString(System.Globalization.CultureInfo.InvariantCulture);
    }

    /// <summary>Adds a whole-number attribute; null leaves it out.</summary>
    public void Add(string name, int? value)
    {
        if (value is int v) _values[name] = v.ToString(System.Globalization.CultureInfo.InvariantCulture);
    }

    /// <summary>
    /// Adds a boolean whose "not set" differs from false (e.g. a controlled <c>collapsed</c>, or
    /// <c>allow-clear</c> which is on by default): true writes <c>name</c>, false writes
    /// <c>name="false"</c>, null leaves it out.
    /// </summary>
    public void AddState(string name, bool? value)
    {
        if (value is bool v) _values[name] = v ? true : "false";
    }

    /// <summary>Adds a text attribute even when empty (an empty <c>value=""</c> clears a controlled field); null leaves it out.</summary>
    public void AddRaw(string name, string? value)
    {
        if (value is not null) _values[name] = value;
    }

    /// <summary>Adds a text as a JSON string (<c>"..."</c>), for JSON attributes that also take text, so <c>"123"</c> or <c>"false"</c> stay text.</summary>
    public void AddJsonString(string name, string? value)
    {
        if (value is not null) _values[name] = JsonSerializer.Serialize(value, EuiJsonContext.Default.String);
    }

    /// <summary>Adds a list of texts as a JSON array; null leaves it out.</summary>
    public void AddJson(string name, IEnumerable<string>? value)
    {
        if (value is not null) _values[name] = EuiJson.Strings(value).ToJsonString();
    }

    /// <summary>Adds an event handler of the element (attribute name such as <c>oneuichange</c>).</summary>
    internal void AddHandler(string name, EventCallback<EuiEventArgs> callback) => _values[name] = callback;

    /// <summary>Adds a typed choice (an enum with an attribute value); null leaves it out.</summary>
    public void Add<TEnum>(string name, TEnum? value) where TEnum : struct, Enum
    {
        if (value is TEnum v) _values[name] = EuiEnum.ToAttribute(v);
    }

    /// <summary>Adds an event handler (e.g. <c>onclick</c>, <c>oneuichange</c>) when the callback has a delegate.</summary>
    public void AddEvent<TArgs>(string name, EventCallback<TArgs> callback)
    {
        if (callback.HasDelegate) _values[name] = callback;
    }

    /// <summary>Adds class names per part as a JSON attribute.</summary>
    public void AddJson(string name, IReadOnlyDictionary<string, string>? value)
    {
        if (value is { Count: > 0 }) _values[name] = JsonSerializer.Serialize(new Dictionary<string, string>(value), EuiJsonContext.Default.DictionaryStringString);
    }

    /// <summary>Adds styles per part as a JSON attribute.</summary>
    public void AddJson(string name, IReadOnlyDictionary<string, IReadOnlyDictionary<string, string>>? value)
    {
        if (value is not { Count: > 0 }) return;
        var plain = value.ToDictionary(p => p.Key, p => new Dictionary<string, string>(p.Value), StringComparer.Ordinal);
        _values[name] = JsonSerializer.Serialize(plain, EuiJsonContext.Default.DictionaryStringDictionaryStringString);
    }

    /// <summary>Adds any JSON value (built with <see cref="JsonNode"/>) as a JSON attribute.</summary>
    public void AddJson(string name, JsonNode? value)
    {
        if (value is not null) _values[name] = value.ToJsonString();
    }
}

/// <summary>Source-generated JSON for the attribute values: no reflection, safe with trimming and AOT.</summary>
[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase, DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull)]
[JsonSerializable(typeof(Dictionary<string, string>))]
[JsonSerializable(typeof(Dictionary<string, Dictionary<string, string>>))]
[JsonSerializable(typeof(JsonElement))]
[JsonSerializable(typeof(JsonNode))]
[JsonSerializable(typeof(JsonObject))]
[JsonSerializable(typeof(string))]
[JsonSerializable(typeof(SelectOption))]
internal sealed partial class EuiJsonContext : JsonSerializerContext
{
}
