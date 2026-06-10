const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

app.post("/api/graph", (req, res) => {
  const inputEdges = req.body.edges || [];

  const invalid_entries = [];
  const duplicate_edges = [];
  const seenEdges = new Set();
  const usedDuplicate = new Set();

  const children = {};
  const parents = {};
  const nodes = new Set();

  for (let edge of inputEdges) {
    edge = String(edge).trim();

    if (!/^[A-Z]->[A-Z]$/.test(edge)) {
      invalid_entries.push(edge);
      continue;
    }

    const [parent, child] = edge.split("->");

    if (parent === child) {
      invalid_entries.push(edge);
      continue;
    }

    if (seenEdges.has(edge)) {
      if (!usedDuplicate.has(edge)) {
        duplicate_edges.push(edge);
        usedDuplicate.add(edge);
      }
      continue;
    }

    seenEdges.add(edge);

    if (parents[child]) continue; // multi-parent case: first parent wins

    if (!children[parent]) children[parent] = [];
    children[parent].push(child);

    parents[child] = parent;
    nodes.add(parent);
    nodes.add(child);
  }

  function buildTree(node, visited = new Set()) {
    if (visited.has(node)) return {};
    visited.add(node);

    const obj = {};
    const childList = children[node] || [];

    for (const child of childList) {
      obj[child] = buildTree(child, new Set(visited));
    }

    return obj;
  }

  function hasCycle(node, visiting = new Set(), visited = new Set()) {
    if (visiting.has(node)) return true;
    if (visited.has(node)) return false;

    visiting.add(node);

    for (const child of children[node] || []) {
      if (hasCycle(child, visiting, visited)) return true;
    }

    visiting.delete(node);
    visited.add(node);
    return false;
  }

  function getDepth(node) {
    const childList = children[node] || [];
    if (childList.length === 0) return 1;

    return 1 + Math.max(...childList.map(getDepth));
  }

  const allNodes = Array.from(nodes).sort();
  let roots = allNodes.filter((node) => !parents[node]);

  if (roots.length === 0 && allNodes.length > 0) {
    roots = [allNodes[0]];
  }

  const visitedGlobal = new Set();
  const hierarchies = [];

  for (const root of roots) {
    if (visitedGlobal.has(root)) continue;

    const stack = [root];
    const groupNodes = [];

    while (stack.length) {
      const current = stack.pop();
      if (visitedGlobal.has(current)) continue;

      visitedGlobal.add(current);
      groupNodes.push(current);

      for (const child of children[current] || []) {
        stack.push(child);
      }
    }

    const cycle = hasCycle(root);

    if (cycle) {
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true,
      });
    } else {
      const tree = {};
      tree[root] = buildTree(root);
      hierarchies.push({
        root,
        tree,
        depth: getDepth(root),
      });
    }
  }

  let total_trees = 0;
  let total_cycles = 0;
  let largest_tree_root = "";

  for (const h of hierarchies) {
    if (h.has_cycle) {
      total_cycles++;
    } else {
      total_trees++;

      if (
        largest_tree_root === "" ||
        h.depth > hierarchies.find((x) => x.root === largest_tree_root)?.depth ||
        (h.depth === hierarchies.find((x) => x.root === largest_tree_root)?.depth &&
          h.root < largest_tree_root)
      ) {
        largest_tree_root = h.root;
      }
    }
  }

  res.json({
    user_id: "neelkhule_30032005",
    email_id: "neel.khule.btech2023@sitpune.edu.in",
    enrollment_number: "24070122510",
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary: {
      total_trees,
      total_cycles,
      largest_tree_root,
    },
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});