use crate::{validate, Diagnostic, Edge, Limits, Node, Workflow};
use serde::Serialize;
use std::collections::{btree_map::Entry, BTreeMap, BTreeSet, VecDeque};
use std::fmt;

/// Snapshot used as the basis for a reachability path.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Snapshot {
    Before,
    After,
}

/// A change to a node or connection.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum ChangeKind {
    Added,
    Removed,
    Modified,
}

/// Execution-relevant node properties that changed, without exposing values.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum NodeField {
    Kind,
    Label,
    Disabled,
    Configuration,
}

/// A single stable node ID and its changes.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct NodeChange {
    pub id: String,
    pub change: ChangeKind,
    pub fields: Vec<NodeField>,
}

/// Addition or removal of an exact port-to-port connection.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct EdgeChange {
    pub change: ChangeKind,
    pub edge: Edge,
}

/// Compact evidence for one shortest path from an impact root.
///
/// `via` is the immediately preceding node on that path. A root has distance
/// zero and no predecessor. The entire path can be reconstructed by following
/// predecessor links in the report, avoiding quadratic path storage.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Evidence {
    pub root: String,
    pub distance: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub via: Option<String>,
}

/// Potentially affected node. A missing snapshot means the node was not
/// reachable from any impact root on that snapshot.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Impact {
    pub id: String,
    pub direct: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub before: Option<Evidence>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub after: Option<Evidence>,
}

/// Stable, deterministic report. Contains IDs and ports, not configuration.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct ImpactReport {
    pub schema_version: u32,
    pub settings_changed: bool,
    pub node_changes: Vec<NodeChange>,
    pub edge_changes: Vec<EdgeChange>,
    /// Sorted by stable node ID.
    pub impacts: Vec<Impact>,
}

impl ImpactReport {
    /// Whether execution-relevant structural or settings changes were found.
    pub fn has_changes(&self) -> bool {
        self.settings_changed || !self.node_changes.is_empty() || !self.edge_changes.is_empty()
    }

    /// Reconstruct a shortest witness path within one snapshot.
    ///
    /// Roots and neighbors use lexical ordering to break equal-distance ties.
    /// Returns None when the node was not reached, or when a manually modified
    /// report contains inconsistent links.
    pub fn path_to(&self, id: &str, snapshot: Snapshot) -> Option<Vec<String>> {
        let evidence = |id: &str| {
            let index = self
                .impacts
                .binary_search_by(|impact| impact.id.as_str().cmp(id))
                .ok()?;
            let impact = &self.impacts[index];
            match snapshot {
                Snapshot::Before => impact.before.as_ref(),
                Snapshot::After => impact.after.as_ref(),
            }
        };
        let initial = evidence(id)?;
        if initial.distance >= self.impacts.len() {
            return None;
        }
        let mut path = Vec::with_capacity(initial.distance + 1);
        let mut current = id.to_owned();
        let mut remaining = initial.distance;
        loop {
            let step = evidence(&current)?;
            if step.distance != remaining || step.root != initial.root {
                return None;
            }
            path.push(current.clone());
            if remaining == 0 {
                if step.via.is_some() || current != initial.root {
                    return None;
                }
                path.reverse();
                return Some(path);
            }
            current = step.via.clone()?;
            remaining -= 1;
        }
    }
}

/// Comparison refuses structurally invalid snapshots.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CompareError {
    pub snapshot: Snapshot,
    pub diagnostics: Vec<Diagnostic>,
}

impl fmt::Display for CompareError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(
            f,
            "{:?} snapshot has {} structural issue(s)",
            self.snapshot,
            self.diagnostics.len()
        )
    }
}

impl std::error::Error for CompareError {}

fn changed_fields(before: &Node, after: &Node) -> Vec<NodeField> {
    let mut fields = Vec::new();
    if before.kind != after.kind {
        fields.push(NodeField::Kind);
    }
    if before.label != after.label {
        fields.push(NodeField::Label);
    }
    if before.disabled != after.disabled {
        fields.push(NodeField::Disabled);
    }
    if before.config != after.config {
        fields.push(NodeField::Configuration);
    }
    fields
}

/// Compare snapshots and find conservative downstream impact.
///
/// Roots are all added, removed, or modified nodes, targets of added/removed
/// connections, and every node if global settings changed. Roots present in a
/// given snapshot are explored in that snapshot. Traversal includes disabled
/// nodes and every connection channel and handles cycles without recursion.
/// It does not infer hidden dependencies from expressions or embedded code.
pub fn compare(
    before: &Workflow,
    after: &Workflow,
    limits: &Limits,
) -> Result<ImpactReport, CompareError> {
    for (workflow, snapshot) in [(before, Snapshot::Before), (after, Snapshot::After)] {
        let diagnostics = validate(workflow, limits);
        if !diagnostics.is_empty() {
            return Err(CompareError {
                snapshot,
                diagnostics,
            });
        }
    }

    let old: BTreeMap<_, _> = before.nodes.iter().map(|n| (n.id.as_str(), n)).collect();
    let new: BTreeMap<_, _> = after.nodes.iter().map(|n| (n.id.as_str(), n)).collect();
    let ids: BTreeSet<_> = old.keys().chain(new.keys()).copied().collect();
    let mut node_changes = Vec::new();
    let mut roots = BTreeSet::new();

    for id in ids.iter().copied() {
        let (change, fields) = match (old.get(id), new.get(id)) {
            (None, Some(_)) => (ChangeKind::Added, Vec::new()),
            (Some(_), None) => (ChangeKind::Removed, Vec::new()),
            (Some(a), Some(b)) => {
                let fields = changed_fields(a, b);
                if fields.is_empty() {
                    continue;
                }
                (ChangeKind::Modified, fields)
            }
            (None, None) => unreachable!("ID comes from the union of node IDs"),
        };
        roots.insert(id.to_owned());
        node_changes.push(NodeChange {
            id: id.to_owned(),
            change,
            fields,
        });
    }

    let old_edges: BTreeSet<_> = before.edges.iter().collect();
    let new_edges: BTreeSet<_> = after.edges.iter().collect();
    let mut edge_changes = Vec::new();
    for (edges, change) in [
        (old_edges.difference(&new_edges), ChangeKind::Removed),
        (new_edges.difference(&old_edges), ChangeKind::Added),
    ] {
        for edge in edges {
            roots.insert(edge.to.clone());
            edge_changes.push(EdgeChange {
                change,
                edge: (*edge).clone(),
            });
        }
    }
    edge_changes.sort_by(|a, b| a.edge.cmp(&b.edge).then(a.change.cmp(&b.change)));

    let settings_changed = before.settings != after.settings;
    if settings_changed {
        roots.extend(ids.iter().map(|id| (*id).to_owned()));
    }

    let mut before_reach = reach(before, &roots);
    let mut after_reach = reach(after, &roots);
    let reached_ids: BTreeSet<_> = before_reach
        .keys()
        .chain(after_reach.keys())
        .cloned()
        .collect();
    let impacts = reached_ids
        .into_iter()
        .map(|id| Impact {
            direct: roots.contains(&id),
            before: before_reach.remove(&id),
            after: after_reach.remove(&id),
            id,
        })
        .collect();

    Ok(ImpactReport {
        schema_version: 1,
        settings_changed,
        node_changes,
        edge_changes,
        impacts,
    })
}

fn reach(workflow: &Workflow, roots: &BTreeSet<String>) -> BTreeMap<String, Evidence> {
    let ids: BTreeSet<_> = workflow.nodes.iter().map(|n| n.id.as_str()).collect();
    let mut outgoing: BTreeMap<&str, BTreeSet<&str>> = BTreeMap::new();
    for edge in &workflow.edges {
        outgoing.entry(&edge.from).or_default().insert(&edge.to);
    }
    let mut found = BTreeMap::new();
    let mut queue = VecDeque::new();
    for root in roots.iter().filter(|root| ids.contains(root.as_str())) {
        found.insert(
            root.clone(),
            Evidence {
                root: root.clone(),
                via: None,
                distance: 0,
            },
        );
        queue.push_back(root.clone());
    }
    while let Some(id) = queue.pop_front() {
        let prefix = found[&id].clone();
        for next in outgoing.get(id.as_str()).into_iter().flatten() {
            if let Entry::Vacant(entry) = found.entry((*next).to_owned()) {
                entry.insert(Evidence {
                    root: prefix.root.clone(),
                    distance: prefix.distance + 1,
                    via: Some(id.clone()),
                });
                queue.push_back((*next).to_owned());
            }
        }
    }
    found
}
