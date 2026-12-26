# Python 2.7 twin of harness.py, run by PyPy.js.
import base64, collections, contextlib, heapq, bisect, itertools, functools, json, math, operator, random, re, string, sys, time, traceback
import Queue, copy, StringIO, cStringIO, fractions, decimal, datetime, array

PRELUDE = """
from Queue import *
from collections import *
from functools import *
from itertools import *
from heapq import *
from bisect import *
import collections, functools, itertools, heapq, bisect, math, string, re, random, operator, copy, sys, Queue

class ListNode(object):
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

class TreeNode(object):
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
"""


@contextlib.contextmanager
def printing_to(log):
    old, sys.stdout = sys.stdout, log
    try:
        yield
    finally:
        sys.stdout = old


def plain_str(value):
    """JSON gives unicode; Python 2 code expects str."""
    if isinstance(value, unicode):
        return value.encode("utf-8")
    if isinstance(value, list):
        return [plain_str(v) for v in value]
    return value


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
    if isinstance(value, (set, frozenset, tuple, collections.deque)):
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
    del made[:]


def explain(exc, tb):
    line = None
    if isinstance(exc, SyntaxError) and exc.filename == "solution.py":
        line = exc.lineno
        return line, "%s: %s" % (type(exc).__name__, exc.msg)
    for name, number, _, _ in traceback.extract_tb(tb):
        if name == "solution.py":
            line = number
    return line, "%s: %s" % (type(exc).__name__, exc)


def run(request, on_case):
    req = json.loads(base64.b64decode(request))
    sys.setrecursionlimit(3000)
    ns = {"__name__": "__main__"}
    exec PRELUDE in ns
    script = not req.get("method")
    # The source is already unicode, and Python 2 refuses a "coding:" line in that case.
    code = re.sub(r"\A((?:.*\n)?[ \t]*#.*?)coding([:=])", r"\1c0ding\2", req["code"])
    log = StringIO.StringIO()
    try:
        with printing_to(log):
            exec compile(code, "solution.py", "exec") in ns
    except BaseException as exc:
        line, message = explain(exc, sys.exc_info()[2])
        if script:
            on_case(json.dumps({"error": "Line %s: %s" % (line, message) if line else message, "log": log.getvalue()[:8000]}))
            return "{}"
        return json.dumps({"compileErrors": [{"line": line or 0, "column": 1, "message": message}]})
    if script:
        on_case(json.dumps({"value": None, "log": log.getvalue()[:8000]}))
        return "{}"

    method = getattr(ns.get("Solution"), req["method"], None)
    if method is None:
        return json.dumps({"error": "Couldn't find a method called %s in a class called Solution." % req["method"]})

    made = []
    for case in req["cases"]:
        log, result = StringIO.StringIO(), {}
        try:
            args = [build(plain_str(v), k, ns, made) for v, k in zip(case, req["params"])]
            with printing_to(log):
                start = time.time()
                value = getattr(ns["Solution"](), req["method"])(*args)
                result["ms"] = (time.time() - start) * 1000
            result["value"] = plain(value, req["returns"])
            json.dumps(result)
        except BaseException as exc:
            line, message = explain(exc, sys.exc_info()[2])
            result = {"error": "Line %s: %s" % (line, message) if line else message}
        value = None
        release(made)
        text = log.getvalue()
        result["log"] = text[:8000] + "\n... (output cut)" if len(text) > 8000 else text
        on_case(json.dumps(result))
    return "{}"


WARM_UP = '''
class Solution(object):
    def tree(self, node):
        if not node:
            return 0
        return 1 + max(self.tree(node.left), self.tree(node.right))

    def chain(self, node):
        return 1 + self.chain(node.next) if node else 0

    def grid(self, n):
        seen = set()
        def dfs(r, c):
            if r < 0 or c < 0 or r >= n or c >= n or (r, c) in seen:
                return
            seen.add((r, c))
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                dfs(r + dr, c + dc)
        dfs(0, 0)

    def memo(self, n, seen):
        if n <= 1:
            return 1
        if n not in seen:
            seen[n] = self.memo(n - 1, seen) + self.memo(n - 2, seen)
        return seen[n]

    def nested(self, n):
        def a(k): return 0 if k == 0 else 1 + sum(map(a, [k - 1]))
        def b(k): return 0 if k == 0 else 1 + sum(b(j) for j in [k - 1])
        c = lambda k: 0 if k == 0 else 1 + max([c(j) for j in [k - 1]])
        return a(n) + b(n) + c(n)
'''


def warm_up(rounds):
    """Until the browser has optimised PyPy's interpreter loop, each Python call takes far more
    JavaScript stack, and recursion a few hundred deep crashes. Shallow recursion gets it there."""
    import pypyjit
    pypyjit.set_param("off")  # or PyPy compiles this very code and its interpreter stays cold
    ns = {}
    exec PRELUDE in ns
    exec WARM_UP in ns
    s = ns["Solution"]()
    chain = tree = None
    for i in xrange(40):
        chain = ns["ListNode"](i, chain)
        tree = ns["TreeNode"](i, tree, None)
    for _ in xrange(rounds):
        s.tree(tree)
        s.chain(chain)
        s.grid(6)
        s.memo(40, {})
        s.nested(40)
    pypyjit.set_param("default")
