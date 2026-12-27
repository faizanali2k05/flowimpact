use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeSet;

/// Maximum sizes used when loading or validating a workflow.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Limits {
    /// Maximum input JSON bytes when using the provided loaders.
    pub max_bytes: usize,
    /// Maximum number of nodes per snapshot.
    pub max_nodes: usize,
    /// Maximum number of edges per snapshot.
    pub max_edges: usize,
    /// Maximum UTF-8 bytes in an identifier, label, kind, or channel.
    pub max_name_bytes: usize,
}

impl Default for Limits {
    fn default() -> Self {
        Self {
            max_bytes: 8 * 1024 * 1024,
            max_nodes: 10_000,
            max_edges: 50_000,
            max_name_bytes: 256,
        }
    }
}

/// A workflow snapshot with stable IDs and optional execution settings.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Workflow {
    pub nodes: Vec<Node>,
    #[serde(default)]
    pub edges: Vec<Edge>,
    #[serde(default)]
    pub settings: Value,
}

/// A node's identity, kind, execution state, and opaque configuration.
///
/// Configuration is compared but never included in impact reports. Callers
/// should still avoid putting secrets into IDs, kinds, labels, or port names.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Node {
    pub id: String,
    pub kind: String,
    #[serde(default)]
    pub label: Option<String>,
    #[serde(default)]
    pub disabled: bool,
    #[serde(default)]
    pub config: Value,
}

/// A channel and zero-based port index; defaults to main port 0.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Port {
    pub channel: String,
    pub index: u32,
}

impl Default for Port {
    fn default() -> Self {
        Self {
            channel: "main".into(),
            index: 0,
        }
    }
}

/// Directed connection between two stable node IDs.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Edge {
    pub from: String,
    pub to: String,
    #[serde(default)]
    pub from_port: Port,
    #[serde(default)]
    pub to_port: Port,
}

/// Structural validation category.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum IssueCode {
    TooManyNodes,
    TooManyEdges,
    InvalidNodeId,
    InvalidNodeKind,
    InvalidNodeLabel,
    DuplicateNodeId,
    InvalidEdgeEndpoint,
    InvalidPortChannel,
    DuplicateEdge,
    MissingSource,
    MissingTarget,
}

/// Structural problem. Raw settings and configuration are intentionally absent.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub struct Diagnostic {
    pub code: IssueCode,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub node: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub edge: Option<Edge>,
}

pub(crate) fn valid_name(value: &str, limits: &Limits) -> bool {
    !value.trim().is_empty()
        && value.len() <= limits.max_name_bytes
        && !value.chars().any(char::is_control)
}

fn issue(code: IssueCode, node: Option<&str>, edge: Option<&Edge>) -> Diagnostic {
    Diagnostic {
        code,
        node: node.map(str::to_owned),
        edge: edge.cloned(),
    }
}

/// Validate IDs, endpoints, port names, cardinalities, and graph limits.
///
/// Cycles and disabled nodes are valid structurally. Policy checks can impose
/// stricter rules. Results are sorted, deduplicated and independent of input
/// ordering. Oversized invalid names are not copied into diagnostics.
pub fn validate(workflow: &Workflow, limits: &Limits) -> Vec<Diagnostic> {
    let mut issues = Vec::new();
    if workflow.nodes.len() > limits.max_nodes {
        issues.push(issue(IssueCode::TooManyNodes, None, None));
    }
    if workflow.edges.len() > limits.max_edges {
        issues.push(issue(IssueCode::TooManyEdges, None, None));
    }
    if !issues.is_empty() {
        return issues;
    }

    let mut ids = BTreeSet::new();
    for node in &workflow.nodes {
        let good_id = valid_name(&node.id, limits);
        if !good_id {
            issues.push(issue(IssueCode::InvalidNodeId, None, None));
        } else if !ids.insert(node.id.as_str()) {
            issues.push(issue(IssueCode::DuplicateNodeId, Some(&node.id), None));
        }
        let id = good_id.then_some(node.id.as_str());
        if !valid_name(&node.kind, limits) {
            issues.push(issue(IssueCode::InvalidNodeKind, id, None));
        }
        if node
            .label
            .as_deref()
            .is_some_and(|l| !valid_name(l, limits))
        {
            issues.push(issue(IssueCode::InvalidNodeLabel, id, None));
        }
    }

    let mut edges = BTreeSet::new();
    for edge in &workflow.edges {
        if !valid_name(&edge.from, limits) || !valid_name(&edge.to, limits) {
            issues.push(issue(IssueCode::InvalidEdgeEndpoint, None, None));
            continue;
        }
        if !valid_name(&edge.from_port.channel, limits)
            || !valid_name(&edge.to_port.channel, limits)
        {
            issues.push(issue(IssueCode::InvalidPortChannel, None, None));
            continue;
        }
        if !edges.insert(edge) {
            issues.push(issue(IssueCode::DuplicateEdge, None, Some(edge)));
        }
        if !ids.contains(edge.from.as_str()) {
            issues.push(issue(
                IssueCode::MissingSource,
                Some(&edge.from),
                Some(edge),
            ));
        }
        if !ids.contains(edge.to.as_str()) {
            issues.push(issue(IssueCode::MissingTarget, Some(&edge.to), Some(edge)));
        }
    }
    issues.sort();
    issues.dedup();
    issues
}
