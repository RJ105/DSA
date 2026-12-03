# Directed Graph: From Cycle Detection to Cycle Enumeration

## Objective

Understand how to transform a DFS-based directed graph cycle detection algorithm into an algorithm that enumerates all distinct simple directed cycles.

We will make four incremental changes:

1. Remove early termination.
2. Introduce backtracking in `visited[]`.
3. Use path-based visitation to prevent infinite recursion.
4. Introduce ranking (`neighbour > start`) to avoid duplicate cycles.

---

## Starting Point: Cycle Detection Using DFS

Our original algorithm detects whether at least one cycle exists in the graph.

### Code

```javascript
function detectCycle(graph) {
    const visited = Array(graph.length).fill(false);
    const isPathVisited = Array(graph.length).fill(false);

    function DFS(node) {
        for (let neighbour of graph[node]) {
            if (!visited[neighbour]) {
                visited[neighbour] = true;
                isPathVisited[neighbour] = true;

                if (DFS(neighbour)) return true;
            } else if (isPathVisited[neighbour]) {
                return true;
            }
        }

        isPathVisited[node] = false;
        return false;
    }

    for (let start = 0; start < graph.length; start++) {
        if (!visited[start]) {
            visited[start] = true;
            isPathVisited[start] = true;

            if (DFS(start)) return true;
        }
    }

    return false;
}
```

**Limitation:** The algorithm terminates immediately as soon as it discovers the first cycle. To enumerate all cycles, we must explore every possible path that can form a simple directed cycle.

---

## Step 1: Remove Early Termination

### Explanation

* **What changes?** Instead of returning `true` immediately when a recursive call finds a cycle (`if (DFS(neighbour)) return true;`), we simply call `DFS(neighbour);` and introduce a `count` variable to tally every cycle found.
* **Why we need it:** A cycle detection algorithm is a boolean check—it only cares if *at least one* cycle exists. To count or list all cycles, the traversal must not abort after the first discovery.
* **What happens otherwise:** In a graph with multiple cycles, the function immediately returns `true` and exits the call stack upon hitting the first back-edge, leaving the rest of the graph completely unexplored.

### Code after Step 1

```javascript
function detectCycles(graph) {
    const visited = Array(graph.length).fill(false);
    const isPathVisited = Array(graph.length).fill(false);

    let count = 0;

    function DFS(node) {
        for (let neighbour of graph[node]) {
            if (!visited[neighbour]) {
                visited[neighbour] = true;
                isPathVisited[neighbour] = true;

                DFS(neighbour);
            } else if (isPathVisited[neighbour]) {
                // Cycle detected
                count++;
            }
        }

        isPathVisited[node] = false;
    }

    for (let start = 0; start < graph.length; start++) {
        if (!visited[start]) {
            visited[start] = true;
            isPathVisited[start] = true;

            DFS(start);
        }
    }

    return count;
}
```

### Example

Consider a graph with two disconnected cycles:

```javascript
const graph = [
    [1], // 0 -> 1
    [0], // 1 -> 0 (Cycle A)
    [3], // 2 -> 3
    [2]  // 3 -> 2 (Cycle B)
];
```

```text
0 → 1 → 0      (Cycle A)
2 → 3 → 2      (Cycle B)
```

* **Without Step 1:** Starting at `0`, the algorithm traverses `0 → 1 → 0`, detects Cycle A, and immediately returns `true`. Cycle B (`2 → 3 → 2`) is never visited.
* **With Step 1:** After finding `0 → 1 → 0`, the algorithm increments `count` to `1`, finishes the loop for `0`, and moves on to `start = 2` to find Cycle B, returning `2`.

> **Remaining Issue:** Removing early termination works for disconnected cycles, but the global `visited[]` array still prevents exploring alternative paths through previously visited nodes when cycles overlap.

---

## Step 2: Introduce Backtracking in `visited[]`

### Explanation

* **What changes?** We mark `visited[node] = true` when entering `DFS(node)` and reset `visited[node] = false` when exiting `DFS(node)`.
* **Why we need it:** Two distinct cycles can share a common vertex or subpath. Once a node finishes exploring one branch, it must be unmarked so a different branch can pass through it later.
* **What happens otherwise:** Because `visited[node]` stays permanently `true`, any node belonging to the first cycle is treated as a "dead end" for all subsequent paths. Overlapping cycles that share nodes will be missed.

### Code after Step 2

```javascript
function detectCycles(graph) {
    const visited = Array(graph.length).fill(false);
    const isPathVisited = Array(graph.length).fill(false);

    let count = 0;

    function DFS(node) {
        visited[node] = true;
        isPathVisited[node] = true;

        for (let neighbour of graph[node]) {
            if (!visited[neighbour]) {
                DFS(neighbour);
            } else if (isPathVisited[neighbour]) {
                // Cycle detected
                count++;
            }
        }

        // Backtracking
        visited[node] = false;
        isPathVisited[node] = false;
    }

    for (let start = 0; start < graph.length; start++) {
        DFS(start);
    }

    return count;
}
```

### Example

Consider two cycles that share vertices `1` and `2`:

```javascript
const graph = [
    [1],    // 0 -> 1
    [2],    // 1 -> 2
    [0, 3], // 2 -> 0 (Cycle A), 2 -> 3
    [1]     // 3 -> 1 (Cycle B)
];
```

```text
0 → 1 → 2 → 0      (Cycle A)
    1 → 2 → 3 → 1  (Cycle B)
```

* **Without Step 2:** Starting at `0`, DFS visits `0 → 1 → 2 → 0` (Cycle A found). Nodes `0`, `1`, and `2` remain permanently marked `visited = true`. When DFS tries to explore `2`'s other neighbor (`3`), it sees `3 → 1`, checks `if (!visited[1])`, sees it is already `true`, and skips it. Cycle B is never found.
* **With Step 2:** As DFS unwinds from `2` and `1`, it resets `visited[2] = false` and `visited[1] = false`, allowing the path `1 → 2 → 3 → 1` to be explored.

> **Remaining Issue:** `visited[]` and `isPathVisited[]` now perform the exact same state transitions, making one of them redundant.

---

## Step 3: Prevent Infinite Recursion Using Current-Path Visitation

### Explanation

* **What changes?** We remove `isPathVisited[]` and rely solely on `visited[]` with backtracking to represent the **current recursion path**.
* **Why we need it:** Now that `visited[]` is reset on backtrack, we must still track which nodes are actively in the current recursion stack so we don't loop infinitely around an existing cycle, and so we only record *simple* cycles (no repeated vertices).
* **What happens otherwise:** If you backtrack `visited[]` without checking whether a neighbor is already in the active path, the DFS will chase its own tail forever and crash with a `RangeError: Maximum call stack size exceeded`.

### Code after Step 3

```javascript
function enumerateCycles(graph) {
    const visited = Array(graph.length).fill(false);

    let count = 0;

    function DFS(node) {
        visited[node] = true;

        for (let neighbour of graph[node]) {
            if (!visited[neighbour]) {
                DFS(neighbour);
            } else {
                // Neighbour already exists in the current DFS path
                count++;
            }
        }

        // Backtracking
        visited[node] = false;
    }

    for (let start = 0; start < graph.length; start++) {
        DFS(start);
    }

    return count;
}
```

### Example

Consider a simple 2-node cycle:

```javascript
const graph = [
    [1], // 0 -> 1
    [0]  // 1 -> 0
];
```

```text
0 → 1
↑   ↓
└───┘
```

* **Without Step 3 (if you simply recurse on every neighbor without checking the active path):** `DFS(0)` calls `DFS(1)` $\rightarrow$ `DFS(1)` calls `DFS(0)` $\rightarrow$ `DFS(0)` calls `DFS(1)` $\rightarrow$ infinite recursion.
* **With Step 3:** While inside `DFS(0)` $\rightarrow$ `DFS(1)`, `visited[0]` is currently `true`. When `1` looks at neighbor `0`, it sees `visited[0] === true` (meaning `0` is an ancestor in the active call stack), increments `count`, and stops recursing deeper down that edge.

> **Remaining Issue:** Because the outer loop starts a fresh DFS from every vertex, the same cycle will be discovered and counted multiple times—once from each of its vertices.

---

## Step 4: Introduce Ranking to Avoid Duplicate Cycles

### Explanation

* **What changes?** We pass `start` into `DFS(node, start)`, track the current `path`, only traverse neighbors where `neighbour > start`, and record a cycle only when `neighbour === start`.
* **Why we need it:** A cycle of length $k$ has $k$ different starting vertices. Without a canonical rule to pick a single "official" start vertex for each cycle, the algorithm will rediscover the exact same cycle $k$ times.
* **What happens otherwise:** Your output will be polluted with rotational duplicates of the exact same cycle, inflating your cycle count by a factor of the cycle's length.

### Code after Step 4

```javascript
function enumerateCycles(graph) {
    const visited = Array(graph.length).fill(false);

    const path = [];
    const cycles = [];

    function DFS(node, start) {
        visited[node] = true;
        path.push(node);

        for (let neighbour of graph[node]) {
            // Cycle completed back to the canonical start vertex
            if (neighbour === start) {
                cycles.push([...path, start]);
            }
            // Only explore vertices greater than start
            else if (neighbour > start && !visited[neighbour]) {
                DFS(neighbour, start);
            }
        }

        // Backtracking
        path.pop();
        visited[node] = false;
    }

    for (let start = 0; start < graph.length; start++) {
        DFS(start, start);
    }

    return cycles;
}
```

### Example

Consider a graph with two cycles sharing vertex `2`:

```javascript
const graph = [
    [1],    // 0 -> 1
    [2],    // 1 -> 2
    [0, 3], // 2 -> 0 (closes Cycle 1), 2 -> 3
    [4],    // 3 -> 4
    [2]     // 4 -> 2 (closes Cycle 2)
];

console.log(enumerateCycles(graph));
```

```text
0 → 1 → 2
↑       ↓
└───────┘

2 → 3 → 4
↑       ↓
└───────┘
```

* **Without Step 4:**
  * `start = 0` finds `[0, 1, 2, 0]`
  * `start = 1` finds `[1, 2, 0, 1]`
  * `start = 2` finds `[2, 0, 1, 2]` and `[2, 3, 4, 2]`
  * `start = 3` finds `[3, 4, 2, 3]`
  * `start = 4` finds `[4, 2, 3, 4]`
  * Total reported: **6 cycles** (4 of which are rotational duplicates).
* **With Step 4 (`neighbour > start`):**
  * `start = 0`: Explores `1` (`1 > 0`) and `2` (`2 > 0`), closes at `0` (`neighbour === start`). **Recorded: `[0, 1, 2, 0]`**. (When `2` checks `3`, it explores `3 → 4 → 2`, which stops because `2` is already visited and `2 !== 0`).
  * `start = 1`: Explores `2` (`2 > 1`), sees `0`, rejects `0` because `0 > 1` is `false`. **Aborted**.
  * `start = 2`: Sees `0` (rejected, `0 < 2`), explores `3` (`3 > 2`) and `4` (`4 > 2`), closes at `2` (`neighbour === start`). **Recorded: `[2, 3, 4, 2]`**.
  * `start = 3` & `start = 4`: Both reach `2` and abort because `2 < 3` and `2 < 4`.
  * **Expected Output:**

```javascript
[
    [0, 1, 2, 0],
    [2, 3, 4, 2]
]
```

---

## Final Comparison

| Step | Modification | Why We Need It | What Happens Otherwise |
| :--- | :--- | :--- | :--- |
| **1** | Remove early return | Continue exploring after finding the first cycle | Stops after 1 cycle; misses all other cycles |
| **2** | Backtrack `visited[]` | Allow nodes to participate in multiple DFS paths | Overlapping cycles sharing nodes are skipped |
| **3** | Use current-path visitation | Track active recursion ancestors only | Infinite recursion (`Maximum call stack size exceeded`) |
| **4** | Apply `neighbour > start` | Enforce the smallest vertex as the canonical start | Outputs $k$ rotational duplicates for every cycle of length $k$ |

---

## Final Mental Model

```text
CYCLE DETECTION
      │
      │ Step 1: Remove early termination
      ▼
EXPLORE ALL POSSIBLE DFS PATHS
      │
      │ Step 2: Introduce backtracking
      ▼
ALLOW REVISITING NODES THROUGH DIFFERENT PATHS
      │
      │ Step 3: Use path-based visited[]
      ▼
PREVENT REVISITING NODES IN CURRENT PATH
      │
      │ Step 4: Introduce ranking (neighbour > start)
      ▼
AVOID DUPLICATE CYCLE ROTATIONS
      │
      ▼
DISTINCT SIMPLE DIRECTED CYCLE ENUMERATION
```

## Important Notes

* **Simple Cycles Only:** This implementation enumerates *simple* (elementary) directed cycles—no repeated vertices except the closing vertex.
* **Vertex Indexing:** Assumes vertices are numbered from $0$ to $n - 1$ with no duplicate edges in the adjacency lists.
* **Performance:** This is a straightforward backtracking approach. For large or dense graphs, **Johnson's algorithm** is the standard optimization, as it uses strongly connected components (SCCs) and a blocked-node map to avoid exploring dead-end paths repeatedly.