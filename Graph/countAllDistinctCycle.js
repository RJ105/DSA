/**
 * 
 * below function is used to count distinct cycle in graph
 * for the the case neighbor === start : it detects the cycle when start is the part of cycle. 
 * if start is not the part of cycle then for that particular iteration of for loop it will not detect cycle, 
 * even if starts lead to cycle.
 * Here we are simply iterating over each node and trying to find cycle for it, considering it as the starting node.
 * 
 */


function countCycles(graph) {
    const n = graph.length;
    const visited = new Array(n).fill(false);

    let count = 0;

    function dfs(node, start) {
        visited[node] = true;

        for (const neighbor of graph[node]) {

            // Found a cycle
            if (neighbor === start) {
                count++;
            }

            // Continue DFS
            else if (neighbor > start && !visited[neighbor]) {
                dfs(neighbor, start);
            }
        }

        // Backtracking
        visited[node] = false;
    }

    for (let start = 0; start < n; start++) {
        dfs(start, start);
    }

    return count;
}

const graph = [
    [1],
    [2],
    [0, 3],
    [1]
];

console.log(countCycles(graph)); // 2
