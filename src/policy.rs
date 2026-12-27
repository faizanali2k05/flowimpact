use crate::{validate, Diagnostic, Limits, Workflow};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet, VecDeque};

/// Optional CI rules for a structurally valid workflow.
/// Kind strings are exact and case-sensitive. A disabled node still counts.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Policy {
    pub forbidden_kinds: BTreeSet<String>,
    pub required_kinds: BTreeSet<String>,
    pub require_acyclic: bool,
    /// Maximum number of outgoing connections (including distinct ports).
    pub max_outgoing_edges: Option<usize>,
    pub reject_disabled_nodes: bool,
}

/// Policy failure category.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum PolicyCode {
    ForbiddenKind,
    MissingRequiredKind,
    CycleDetected,
    ExcessiveFanOut,
    DisabledNode,
}

/// A deterministic policy failure, without raw configuration values.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Serialize)]
pub struct PolicyViolation {
    pub code: PolicyCode,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub node: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub kind: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub actual: Option<usize>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub limit: Option<usize>,
}

fn violation(code: PolicyCode, node: Option<&str>, kind: Option<&str>) -> PolicyViolation {
    PolicyViolation {
        code,
        node: node.map(str::to_owned),
        kind: kind.map(str::to_owned),
        actual: None,
        limit: None,
    }
}

/// Validate first, then apply exact-kind, disabled-node, fanout and cycle rules.
/// A cycle check is opt-in because loops can be intentional in real workflows.
pub fn check_policy(
    workflow: &Workflow,
    policy: &Policy,
    limits: &Limits,
) -> Result<Vec<PolicyViolation>, Vec<Diagnostic>> {
    let diagnostics = validate(workflow, limits);
    if !diagnostics.is_empty() {
        return Err(diagnostics);
    }
    let mut violations = Vec::new();
    let mut present = BTreeSet::new();
    for node in &workflow.nodes {
        present.insert(node.kind.as_str());
        if policy.forbidden_kinds.contains(&node.kind) {
            violations.push(violation(
                PolicyCode::ForbiddenKind,
                Some(&node.id),
                Some(&node.kind),
            ));
        }
        if policy.reject_disabled_nodes && node.disabled {
            violations.push(violation(PolicyCode::DisabledNode, Some(&node.id), None));
        }
    }
    for kind in &policy.required_kinds {
        if !present.contains(kind.as_str()) {
            violations.push(violation(PolicyCode::MissingRequiredKind, None, Some(kind)));
        }
    }
    if let Some(limit) = policy.max_outgoing_edges {
        let mut counts: BTreeMap<&str, usize> = BTreeMap::new();
        for edge in &workflow.edges {
            *counts.entry(&edge.from).or_default() += 1;
        }
        for (node, actual) in counts {
            if actual > limit {
                let mut item = violation(PolicyCode::ExcessiveFanOut, Some(node), None);
                item.actual = Some(actual);
                item.limit = Some(limit);
                violations.push(item);
            }
        }
    }
    if policy.require_acyclic && has_cycle(workflow) {
        violations.push(violation(PolicyCode::CycleDetected, None, None));
    }
    violations.sort();
    Ok(violations)
}

// Kahn's algorithm: iterative and also correct for distinct parallel edges.
fn has_cycle(workflow: &Workflow) -> bool {
    let mut degrees: BTreeMap<&str, usize> =
        workflow.nodes.iter().map(|n| (n.id.as_str(), 0)).collect();
    let mut outgoing: BTreeMap<&str, Vec<&str>> = BTreeMap::new();
    for edge in &workflow.edges {
        *degrees.get_mut(edge.to.as_str()).expect("validated target") += 1;
        outgoing.entry(&edge.from).or_default().push(&edge.to);
    }
    let mut queue: VecDeque<_> = degrees
        .iter()
        .filter_map(|(&id, &degree)| (degree == 0).then_some(id))
        .collect();
    let mut visited = 0;
    while let Some(id) = queue.pop_front() {
        visited += 1;
        for &target in outgoing.get(id).into_iter().flatten() {
            let degree = degrees.get_mut(target).expect("validated target");
            *degree -= 1;
            if *degree == 0 {
                queue.push_back(target);
            }
        }
    }
    visited != workflow.nodes.len()
}
