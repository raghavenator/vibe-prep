using System.Collections;
using System.Reflection;
using System.Runtime.InteropServices.JavaScript;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.Text;

public static partial class Runner
{
    private static readonly CSharpParseOptions Parse = new(LanguageVersion.Latest);
    private static MetadataReference[]? _refs;

    // Kept in its own file so line numbers in the user's code stay true.
    private const string Prelude = """
        global using System;
        global using System.Collections;
        global using System.Collections.Generic;
        global using System.Linq;
        global using System.Text;

        public class ListNode
        {
            public int val;
            public ListNode next;
            public ListNode(int val = 0, ListNode next = null) { this.val = val; this.next = next; }
        }

        public class TreeNode
        {
            public int val;
            public TreeNode left;
            public TreeNode right;
            public TreeNode(int val = 0, TreeNode left = null, TreeNode right = null) { this.val = val; this.left = left; this.right = right; }
        }
        """;

    public static void Main() { }

    /// <summary>Compiles once with throwaway code, so the first real run is quick.</summary>
    [JSExport]
    public static void Warm() => Compile("public class Solution { public int F(int[] a) => a.Where(x => x > 0).Sum(); }", out _);

    /// <summary>
    /// request: { code, method, params: string[], returns, cases: object[][] }.
    /// Each finished case is reported through <paramref name="onCase"/>, so a later endless loop
    /// cannot take the earlier results with it.
    /// </summary>
    [JSExport]
    public static string Run(string request, [JSMarshalAs<JSType.Function<JSType.String>>] Action<string> onCase)
    {
        var req = JsonNode.Parse(request)!;
        var methodName = (string?)req["method"];
        var bytes = Compile((string)req["code"]!, out var problems, script: methodName is null);
        if (bytes is null) return new JsonObject { ["compileErrors"] = problems }.ToJsonString();

        var assembly = Assembly.Load(bytes);
        if (methodName is null)
        {
            onCase(RunScript(assembly).ToJsonString());
            return "{}";
        }
        var type = assembly.GetType("Solution");
        var method = type?.GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.Static)
            .FirstOrDefault(m => m.Name == methodName);
        if (type is null || method is null)
            return Fail($"Couldn't find a public method called {methodName} in a public class called Solution.");

        var kinds = req["params"]!.AsArray().Select(p => (string)p!).ToArray();
        var parameters = method.GetParameters();
        if (parameters.Length != kinds.Length)
            return Fail($"{methodName} should take {kinds.Length} parameter(s), but yours takes {parameters.Length}.");

        var stdout = Console.Out;
        foreach (var testCase in req["cases"]!.AsArray())
        {
            var log = new StringWriter();
            Console.SetOut(log);
            var result = new JsonObject();
            var clock = System.Diagnostics.Stopwatch.StartNew();
            try
            {
                var args = testCase!.AsArray().Select((a, i) => FromJson(a, parameters[i].ParameterType)).ToArray();
                clock.Restart();
                var value = method.Invoke(method.IsStatic ? null : Activator.CreateInstance(type), args);
                result["ms"] = clock.Elapsed.TotalMilliseconds;
                result["value"] = value is null && method.ReturnType.Name is ("ListNode" or "TreeNode")
                    ? new JsonArray() // an empty list or tree is written []
                    : ToJson(value);
            }
            catch (Exception ex)
            {
                var inner = ex is TargetInvocationException { InnerException: { } e } ? e : ex;
                result["error"] = $"{inner.GetType().Name}: {inner.Message}";
            }
            finally { Console.SetOut(stdout); }
            var text = log.ToString();
            result["log"] = text.Length > 8000 ? text[..8000] + "\n… (output cut)" : text;
            onCase(result.ToJsonString());
        }
        return "{}";
    }

    /// <summary>Scratch pad: runs top-level statements (or a Main) and returns what was printed.</summary>
    private static JsonObject RunScript(Assembly assembly)
    {
        var stdout = Console.Out;
        var log = new StringWriter();
        var result = new JsonObject();
        Console.SetOut(log);
        try
        {
            var entry = assembly.EntryPoint!;
            entry.Invoke(null, entry.GetParameters().Length == 0 ? null : [Array.Empty<string>()]);
        }
        catch (Exception ex)
        {
            var inner = ex is TargetInvocationException { InnerException: { } e } ? e : ex;
            result["error"] = $"{inner.GetType().Name}: {inner.Message}";
        }
        finally { Console.SetOut(stdout); }
        var text = log.ToString();
        result["log"] = text.Length > 8000 ? text[..8000] + "\n… (output cut)" : text;
        return result;
    }

    private static string Fail(string message) => new JsonObject { ["error"] = message }.ToJsonString();

    private static byte[]? Compile(string code, out JsonArray problems, bool script = false)
    {
        _refs ??= typeof(Runner).Assembly.GetManifestResourceNames().Where(n => n.StartsWith("ref/")).Select(n =>
        {
            using var s = typeof(Runner).Assembly.GetManifestResourceStream(n)!;
            return (MetadataReference)MetadataReference.CreateFromStream(s);
        }).ToArray();

        var user = CSharpSyntaxTree.ParseText(SourceText.From(code, Encoding.UTF8), Parse, "Solution.cs");
        var compilation = CSharpCompilation.Create(
            "Solution_" + Guid.NewGuid().ToString("N"),
            [user, CSharpSyntaxTree.ParseText(Prelude, Parse, "Prelude.cs")],
            _refs,
            new CSharpCompilationOptions(script ? OutputKind.ConsoleApplication : OutputKind.DynamicallyLinkedLibrary,
                optimizationLevel: OptimizationLevel.Release, concurrentBuild: false, allowUnsafe: true));

        using var output = new MemoryStream();
        var emit = compilation.Emit(output);
        problems = [];
        if (emit.Success) return output.ToArray();
        foreach (var d in emit.Diagnostics.Where(d => d.Severity == DiagnosticSeverity.Error).Take(20))
        {
            var at = d.Location.GetLineSpan().StartLinePosition;
            problems.Add(new JsonObject
            {
                ["line"] = d.Location.SourceTree == user ? at.Line + 1 : 0,
                ["column"] = at.Character + 1,
                ["message"] = $"{d.Id}: {d.GetMessage()}",
            });
        }
        return null;
    }

    // ---- JSON <-> the types LeetCode signatures use ----

    private static object? FromJson(JsonNode? node, Type type)
    {
        if (type.Name == "ListNode")
        {
            object? head = null;
            foreach (var v in (node?.AsArray() ?? []).Reverse())
                head = Activator.CreateInstance(type, (int)v!, head);
            return head;
        }
        if (type.Name == "TreeNode") return BuildTree(node?.AsArray() ?? [], type);
        return node.Deserialize(type, new JsonSerializerOptions { IncludeFields = true });
    }

    private static object? BuildTree(JsonArray values, Type type)
    {
        if (values.Count == 0 || values[0] is null) return null;
        FieldInfo left = type.GetField("left")!, right = type.GetField("right")!;
        object Make(JsonNode v) => Activator.CreateInstance(type, (int)v, null, null)!;
        var root = Make(values[0]!);
        var queue = new Queue<object>([root]);
        var i = 1;
        while (queue.Count > 0 && i < values.Count)
        {
            var parent = queue.Dequeue();
            foreach (var side in new[] { left, right })
            {
                if (i >= values.Count) break;
                if (values[i++] is not { } v) continue;
                var child = Make(v);
                side.SetValue(parent, child);
                queue.Enqueue(child);
            }
        }
        return root;
    }

    private static JsonNode? ToJson(object? value)
    {
        switch (value)
        {
            case null: return null;
            case string s: return s;
            case char c: return c.ToString();
            case bool b: return b;
            case int i: return i;
            case long l: return l;
            case double d: return d;
        }
        var type = value.GetType();
        if (type.Name == "ListNode")
        {
            var list = new JsonArray();
            FieldInfo val = type.GetField("val")!, next = type.GetField("next")!;
            for (object? n = value; n is not null; n = next.GetValue(n))
            {
                if (list.Count > 5000) throw new InvalidOperationException("The returned list has a cycle in it.");
                list.Add((int)val.GetValue(n)!);
            }
            return list;
        }
        if (type.Name == "TreeNode")
        {
            var list = new JsonArray();
            FieldInfo val = type.GetField("val")!, left = type.GetField("left")!, right = type.GetField("right")!;
            var queue = new Queue<object?>([value]);
            while (queue.Count > 0)
            {
                if (list.Count > 5000) throw new InvalidOperationException("The returned tree has a cycle in it.");
                var n = queue.Dequeue();
                list.Add(n is null ? null : (int)val.GetValue(n)!);
                if (n is null) continue;
                queue.Enqueue(left.GetValue(n));
                queue.Enqueue(right.GetValue(n));
            }
            while (list.Count > 0 && list[^1] is null) list.RemoveAt(list.Count - 1);
            return list;
        }
        if (value is IEnumerable items)
        {
            var list = new JsonArray();
            foreach (var item in items) list.Add(ToJson(item));
            return list;
        }
        return value.ToString();
    }
}
