using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization.Metadata;

namespace EssentialUI.Blazor;

/// <summary>JSON helpers for attribute values and event details. Everything goes through <see cref="JsonNode"/> or a <see cref="JsonTypeInfo{T}"/>: no reflection.</summary>
internal static class EuiJson
{
    /// <summary>A list of texts as a JSON array.</summary>
    public static JsonArray Strings(IEnumerable<string> values)
    {
        var a = new JsonArray();
        foreach (var v in values) a.Add((JsonNode)JsonValue.Create(v));
        return a;
    }

    /// <summary>A size that is a number of pixels or a CSS text (<c>"640"</c> becomes 640, <c>"80%"</c> stays text).</summary>
    public static JsonNode? NumberOrText(string? value)
    {
        if (string.IsNullOrEmpty(value)) return null;
        return double.TryParse(value, NumberStyles.Float, CultureInfo.InvariantCulture, out var n) ? JsonValue.Create(n) : JsonValue.Create(value);
    }

    /// <summary>The type info to use for <typeparamref name="T"/>: the given one, else the library's own (for <see cref="JsonNode"/>, <see cref="JsonObject"/>, <see cref="SelectOption"/>, ...).</summary>
    public static JsonTypeInfo<T> Resolve<T>(JsonTypeInfo<T>? given, string parameterName) =>
        given ?? EuiJsonContext.Default.GetTypeInfo(typeof(T)) as JsonTypeInfo<T>
        ?? throw new InvalidOperationException(
            $"{parameterName} is required for {typeof(T).Name}: pass the source-generated type info, e.g. {parameterName}=\"AppJsonContext.Default.{typeof(T).Name}\" (a JsonSerializerContext with [JsonSerializable(typeof({typeof(T).Name}))]).");

    /// <summary>A key or value as text, as the event details carry it: strings as is, numbers and booleans as their JSON text.</summary>
    public static string? KeyText(JsonNode? node) => node is JsonValue v
        ? v.GetValueKind() switch
        {
            JsonValueKind.String => v.GetValue<string>(),
            JsonValueKind.Number or JsonValueKind.True or JsonValueKind.False => v.ToJsonString(),
            _ => null,
        }
        : null;
}

/// <summary>Reads values out of an event detail (<see cref="EuiEventArgs.Detail"/>).</summary>
internal static class EuiDetail
{
    /// <summary>The property, when the detail is an object that has it.</summary>
    public static bool TryGet(JsonElement detail, string name, out JsonElement value)
    {
        value = default;
        return detail.ValueKind == JsonValueKind.Object && detail.TryGetProperty(name, out value);
    }

    /// <summary>A text (numbers as their JSON text); null when missing or null.</summary>
    public static string? Str(JsonElement detail, string name) => TryGet(detail, name, out var v) ? Text(v) : null;

    /// <summary>A JSON value as text: strings as is, numbers and booleans as their JSON text, null otherwise.</summary>
    public static string? Text(JsonElement v) => v.ValueKind switch
    {
        JsonValueKind.String => v.GetString(),
        JsonValueKind.Number or JsonValueKind.True or JsonValueKind.False => v.GetRawText(),
        _ => null,
    };

    /// <summary>A boolean; null when missing.</summary>
    public static bool? Bool(JsonElement detail, string name) =>
        TryGet(detail, name, out var v) && v.ValueKind is JsonValueKind.True or JsonValueKind.False ? v.GetBoolean() : null;

    /// <summary>A whole number; null when missing.</summary>
    public static int? Int(JsonElement detail, string name) =>
        TryGet(detail, name, out var v) && v.ValueKind == JsonValueKind.Number && v.TryGetInt32(out var n) ? n : null;

    /// <summary>A list of texts (numbers as their JSON text); empty when missing.</summary>
    public static IReadOnlyList<string> Strings(JsonElement v)
    {
        if (v.ValueKind != JsonValueKind.Array) return [];
        var list = new List<string>();
        foreach (var e in v.EnumerateArray())
            if (Text(e) is { } s) list.Add(s);
        return list;
    }
}
