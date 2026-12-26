import collections, contextlib, io, json, sys, time, traceback

PRELUDE = """
from typing import *
from collections import *
from functools import *
from itertools import *
from heapq import *
from bisect import *
import collections, functools, itertools, heapq, bisect, math, string, re

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
"""


def build(value, kind, ns, made):
    """Every node also goes into `made`, so release() can take the structure apart afterwards."""
    if kind == "ListNode":
        head = None
        for v in reversed(value):
            head = ns["ListNode"](v, head)
            made.append(head)
        return head
    if kind == "TreeNode":
        if not value or value[0] is None:
            return None
        root = ns["TreeNode"](value[0])
        made.append(root)
        queue, i = collections.deque([root]), 1
        while queue and i < len(value):
            node = queue.popleft()
            for side in ("left", "right"):
                if i < len(value) and value[i] is not None:
                    child = ns["TreeNode"](value[i])
                    setattr(node, side, child)
                    queue.append(child)
                    made.append(child)
                i += 1
        return root
    return value


def plain(value, kind):
    if kind == "ListNode":
        out = []
        while value is not None:
            if len(out) > 5000:
                raise ValueError("The returned list has a cycle in it.")
            out.append(value.val)
            value = value.next
        return out
    if kind == "TreeNode":
        out, queue = [], collections.deque([value])
        while queue:
            if len(out) > 5000:
                raise ValueError("The returned tree has a cycle in it.")
            node = queue.popleft()
            out.append(None if node is None else node.val)
            if node is not None:
                queue.extend((node.left, node.right))
        while out and out[-1] is None:
            out.pop()
        return out
    if isinstance(value, (set, frozenset, tuple, collections.deque)) or type(value).__name__ in ("dict_values", "dict_keys"):
        value = list(value)
    if isinstance(value, list):
        return [plain(v, "") for v in value]
    return value


def release(made):
    """Freeing a long chain recurses node by node, which overflows the small stack of a browser worker."""
    for node in made:
        for side in ("next", "left", "right"):
            if hasattr(node, side):
                setattr(node, side, None)
    made.clear()


def explain(exc):
    line = None
    if isinstance(exc, SyntaxError) and exc.filename == "solution.py":
        line = exc.lineno
        return line, f"{type(exc).__name__}: {exc.msg}"
    for frame in traceback.extract_tb(exc.__traceback__):
        if frame.filename == "solution.py":
            line = frame.lineno
    return line, f"{type(exc).__name__}: {exc}"


def run(request, on_case):
    req = json.loads(request)
    sys.setrecursionlimit(3000)
    ns = {"__name__": "__main__"}
    exec(PRELUDE, ns)
    script = not req.get("method")
    log = io.StringIO()
    try:
        with contextlib.redirect_stdout(log):
            exec(compile(req["code"], "solution.py", "exec"), ns)
    except BaseException as exc:
        line, message = explain(exc)
        if script:
            on_case(json.dumps({"error": f"Line {line}: {message}" if line else message, "log": log.getvalue()[:8000]}))
            return "{}"
        return json.dumps({"compileErrors": [{"line": line or 0, "column": 1, "message": message}]})
    if script:
        on_case(json.dumps({"value": None, "log": log.getvalue()[:8000]}))
        return "{}"

    method = getattr(ns.get("Solution"), req["method"], None)
    if method is None:
        return json.dumps({"error": f"Couldn't find a method called {req['method']} in a class called Solution."})

    made = []
    for case in req["cases"]:
        log, result = io.StringIO(), {}
        try:
            args = [build(v, k, ns, made) for v, k in zip(case, req["params"])]
            with contextlib.redirect_stdout(log):
                start = time.perf_counter()
                value = getattr(ns["Solution"](), req["method"])(*args)
                result["ms"] = (time.perf_counter() - start) * 1000
            result["value"] = plain(value, req["returns"])
            json.dumps(result)
        except BaseException as exc:
            line, message = explain(exc)
            result = {"error": f"Line {line}: {message}" if line else message}
        value = None
        release(made)
        text = log.getvalue()
        result["log"] = text[:8000] + "\n… (output cut)" if len(text) > 8000 else text
        on_case(json.dumps(result))
    return "{}"
