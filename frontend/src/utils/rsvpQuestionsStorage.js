import { fetchRsvpQuestionRows } from "@/services/rsvpQuestionsApi.js";

export function makeRsvpQuestionClientId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function parseSettingsJson(settingsJson) {
  if (!settingsJson) {
    return {};
  }
  if (typeof settingsJson === "string") {
    try {
      return JSON.parse(settingsJson);
    } catch {
      return {};
    }
  }
  if (typeof settingsJson === "object") {
    return { ...settingsJson };
  }
  return {};
}

function createNodeFromRow(row) {
  const node = {
    id: row?.id || makeRsvpQuestionClientId(),
    title: typeof row?.title === "string" ? row.title : "",
    type: row?.type === "attendance" ? "attendance" : "paragraph",
  };
  if (node.type === "attendance") {
    const settings = parseSettingsJson(row?.settings_json);
    node.acceptLabel = settings.accept_label || "Can attend";
    node.declineLabel = settings.decline_label || "Cannot attend";
    node.followUpAccept = null;
    node.followUpDecline = null;
    node.followUp = null;
  } else {
    node.followUp = null;
  }
  return node;
}

export function rowsToQuestionRoots(rows) {
  const list = Array.isArray(rows) ? rows : [];
  if (!list.length) {
    return [];
  }

  const nodesById = new Map();
  const childrenByParent = new Map();

  for (const row of list) {
    const id = row?.id ? String(row.id) : null;
    if (!id) {
      continue;
    }
    nodesById.set(id, createNodeFromRow(row));
    const parentKey = row?.parent_id == null ? "__ROOT__" : String(row.parent_id);
    if (!childrenByParent.has(parentKey)) {
      childrenByParent.set(parentKey, []);
    }
    childrenByParent.get(parentKey).push(row);
  }

  const rootRows = (childrenByParent.get("__ROOT__") || [])
    .filter(row => row?.branch_kind === "root")
    .sort((a, b) => (a?.position || 0) - (b?.position || 0));
  const roots = [];

  for (const rootRow of rootRows) {
    const rootNode = nodesById.get(String(rootRow.id));
    if (rootNode) {
      roots.push(rootNode);
    }
  }

  for (const [id, node] of nodesById.entries()) {
    const childRows = childrenByParent.get(id) || [];
    if (!childRows.length) {
      continue;
    }
    const sorted = [...childRows].sort((a, b) => (a?.position || 0) - (b?.position || 0));

    if (node.type === "attendance") {
      let acceptRow = null;
      let declineRow = null;

      for (const row of sorted) {
        const settings = parseSettingsJson(row?.settings_json);
        if (!acceptRow && settings.attendance_branch === "accept") {
          acceptRow = row;
        }
        if (!declineRow && settings.attendance_branch === "decline") {
          declineRow = row;
        }
      }

      if (!acceptRow || !declineRow) {
        for (const row of sorted) {
          if (!acceptRow && row?.branch_kind === "accept") {
            acceptRow = row;
          }
          if (!declineRow && row?.branch_kind === "decline") {
            declineRow = row;
          }
        }
      }

      if (!acceptRow || !declineRow) {
        const cont = sorted.filter(row => row?.branch_kind === "continuation");
        if (!acceptRow && cont.length >= 1) {
          acceptRow = cont[0];
        }
        if (!declineRow && cont.length >= 2) {
          declineRow = cont[1];
        }
      }

      if (acceptRow) {
        node.followUpAccept = nodesById.get(String(acceptRow.id)) || null;
      }
      if (declineRow) {
        node.followUpDecline = nodesById.get(String(declineRow.id)) || null;
      }
    } else {
      let nextRow = sorted.find(row => row?.branch_kind === "continuation") || null;
      if (!nextRow && sorted.length === 1) {
        nextRow = sorted[0];
      }
      if (nextRow) {
        node.followUp = nodesById.get(String(nextRow.id)) || null;
      }
    }
  }

  return roots;
}

export function questionRootsToRows(roots, coupleId = null) {
  const rows = [];
  const seenIds = new Set();
  const list = Array.isArray(roots) ? roots : [];

  for (let rootIndex = 0; rootIndex < list.length; rootIndex += 1) {
    const root = list[rootIndex];
    if (!root || typeof root !== "object") {
      continue;
    }

    const rootId = String(root.id || makeRsvpQuestionClientId());
    if (seenIds.has(rootId)) {
      continue;
    }
    seenIds.add(rootId);

    rows.push({
      id: rootId,
      couple_id: coupleId,
      parent_id: null,
      branch_kind: "root",
      type: root.type === "attendance" ? "attendance" : "paragraph",
      title: typeof root.title === "string" ? root.title : "",
      position: rootIndex,
      is_required: Boolean(root.isRequired),
      settings_json:
        root.type === "attendance"
          ? {
              accept_label: root.acceptLabel?.trim() || "Can attend",
              decline_label: root.declineLabel?.trim() || "Cannot attend",
            }
          : {},
    });

    const tasks = [];
    if (root.type === "attendance") {
      tasks.push({ parentId: rootId, head: root.followUpAccept, slot: "accept" });
      tasks.push({ parentId: rootId, head: root.followUpDecline, slot: "decline" });
    } else {
      tasks.push({ parentId: rootId, head: root.followUp, slot: null });
    }

    while (tasks.length) {
      const task = tasks.shift();
      const chain = [];
      for (let cur = task.head; cur; cur = cur.followUp) {
        chain.push(cur);
      }
      if (!chain.length) {
        continue;
      }

      const chainIds = chain.map(node => String(node?.id || makeRsvpQuestionClientId()));
      for (let i = 0; i < chain.length; i += 1) {
        const node = chain[i];
        const id = chainIds[i];
        if (seenIds.has(id)) {
          continue;
        }
        seenIds.add(id);

        const isLeaf = i === chain.length - 1;
        let branchKind = "continuation";
        if (task.slot === "accept" && isLeaf) {
          branchKind = "accept";
        } else if (task.slot === "decline" && isLeaf) {
          branchKind = "decline";
        }

        const settings =
          node.type === "attendance"
            ? {
                accept_label: node.acceptLabel?.trim() || "Can attend",
                decline_label: node.declineLabel?.trim() || "Cannot attend",
              }
            : {};
        if (task.slot) {
          settings.attendance_branch = task.slot;
        }

        rows.push({
          id,
          couple_id: coupleId,
          parent_id: i === 0 ? task.parentId : chainIds[i - 1],
          branch_kind: branchKind,
          type: node.type === "attendance" ? "attendance" : "paragraph",
          title: typeof node.title === "string" ? node.title : "",
          position: rootIndex,
          is_required: Boolean(node.isRequired),
          settings_json: settings,
        });

        if (node.type === "attendance") {
          tasks.push({ parentId: id, head: node.followUpAccept, slot: "accept" });
          tasks.push({ parentId: id, head: node.followUpDecline, slot: "decline" });
        }
      }
    }
  }

  return rows;
}

function stableSettings(settings) {
  const src =
    typeof settings === "object" && settings != null ? settings : parseSettingsJson(settings);
  const keys = Object.keys(src).sort();
  const out = {};
  for (const key of keys) {
    out[key] = src[key];
  }
  return out;
}

function normalizeRowForDiff(row) {
  return {
    id: row?.id ? String(row.id) : "",
    parent_id: row?.parent_id == null ? null : String(row.parent_id),
    branch_kind: row?.branch_kind || "continuation",
    type: row?.type === "attendance" ? "attendance" : "paragraph",
    title: typeof row?.title === "string" ? row.title : "",
    position: Number.isInteger(row?.position) ? row.position : 0,
    is_required: Boolean(row?.is_required),
    settings_json: stableSettings(row?.settings_json),
  };
}

function rowEqualsForDiff(a, b) {
  if (!a || !b) {
    return false;
  }
  return (
    a.id === b.id &&
    a.parent_id === b.parent_id &&
    a.branch_kind === b.branch_kind &&
    a.type === b.type &&
    a.title === b.title &&
    a.position === b.position &&
    a.is_required === b.is_required &&
    JSON.stringify(a.settings_json) === JSON.stringify(b.settings_json)
  );
}

export function buildQuestionRowsDiff(previousRows, nextRows) {
  const prevList = Array.isArray(previousRows) ? previousRows : [];
  const nextList = Array.isArray(nextRows) ? nextRows : [];
  const prevMap = new Map();
  const nextMap = new Map();

  for (const row of prevList) {
    const normalized = normalizeRowForDiff(row);
    if (normalized.id) {
      prevMap.set(normalized.id, normalized);
    }
  }
  for (const row of nextList) {
    const normalized = normalizeRowForDiff(row);
    if (normalized.id) {
      nextMap.set(normalized.id, normalized);
    }
  }

  const inserts = [];
  const updates = [];
  const deletes = [];

  for (const [id, nextRow] of nextMap.entries()) {
    const prevRow = prevMap.get(id);
    if (!prevRow) {
      inserts.push(nextRow);
      continue;
    }
    if (!rowEqualsForDiff(prevRow, nextRow)) {
      updates.push(nextRow);
    }
  }

  for (const id of prevMap.keys()) {
    if (!nextMap.has(id)) {
      deletes.push(id);
    }
  }

  return { inserts, updates, deletes };
}

/**
 * Root questions as stored (nested branches + chains).
 */
/**
 * Flatten roots into a guest-facing order: each root, then accept-branch chains,
 * then decline-branch chains; paragraph roots continue via followUp.
 */
export function flattenQuestionChains(roots) {
  const out = [];
  const queue = [];
  for (const root of roots || []) {
    if (root && typeof root === "object") {
      queue.push(root);
    }
  }

  while (queue.length) {
    const node = queue.shift();
    out.push(node);

    if (node.type === "attendance") {
      for (let cur = node.followUpAccept; cur; cur = cur.followUp) {
        queue.push(cur);
      }
      for (let cur = node.followUpDecline; cur; cur = cur.followUp) {
        queue.push(cur);
      }
    } else {
      for (let cur = node.followUp; cur; cur = cur.followUp) {
        queue.push(cur);
      }
    }
  }

  return out;
}

/** Load RSVP question roots from API rows only (no localStorage fallback). */
export async function loadQuestionRootsHybrid(token, couple) {
  if (!token || couple?.id == null) {
    return [];
  }
  const rows = await fetchRsvpQuestionRows(token);
  return rowsToQuestionRoots(rows);
}
