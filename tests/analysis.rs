use flowimpact::{
    check_policy, compare, parse, read, validate, ChangeKind, Edge, Format, IssueCode, Limits,
    LoadError, Node, NodeField, Policy, PolicyCode, Port, Snapshot, Workflow,
};
use serde_json::{json, Value};

fn node(id: &str) -> Node {
    Node {
        id: id.into(),
        kind: "task".into(),
        label: None,
        disabled: false,
        config: Value::Null,
    }
}

fn edge(from: &str, to: &str) -> Edge {
    Edge {
        from: from.into(),
        to: to.into(),
        from_port: Port::default(),
        to_port: Port::default(),
    }
}

fn graph(ids: &[&str], edges: &[(&str, &str)]) -> Workflow {
    Workflow {
        nodes: ids.iter().map(|id| node(id)).collect(),
        edges: edges.iter().map(|(a, b)| edge(a, b)).collect(),
        settings: Value::Null,
    }
}

#[test]
fn downstream_paths_are_shortest_and_unrelated_nodes_ignored() {
    let before = graph(
        &["a", "b", "c", "d", "unrelated"],
        &[("a", "b"), ("a", "c"), ("b", "d"), ("c", "d")],
    );
    let mut after = before.clone();
    after.nodes[0].config = json!({"secret": "fixture-secret-never-in-report"});
    let report = compare(&before, &after, &Limits::default()).unwrap();
    assert_eq!(report.node_changes.len(), 1);
    assert_eq!(
        report.node_changes[0].fields,
        vec![NodeField::Configuration]
    );
    assert_eq!(report.impacts.len(), 4);
    assert_eq!(
        report.path_to("d", Snapshot::After),
        Some(vec!["a".into(), "b".into(), "d".into()])
    );
    assert_eq!(report.path_to("unrelated", Snapshot::After), None);
    assert!(!serde_json::to_string(&report)
        .unwrap()
        .contains("fixture-secret-never-in-report"));
}

#[test]
fn deterministic_for_reordered_inputs_and_json_keys() {
    let before = graph(&["a", "b", "c"], &[("a", "b"), ("a", "c")]);
    let mut after = before.clone();
    after.nodes[0].config = json!({"b": 2, "a": 1});
    let expected = compare(&before, &after, &Limits::default()).unwrap();
    let mut shuffled_before = before.clone();
    shuffled_before.nodes.reverse();
    shuffled_before.edges.reverse();
    after.nodes.reverse();
    after.edges.reverse();
    assert_eq!(
        expected,
        compare(&shuffled_before, &after, &Limits::default()).unwrap()
    );
    let mut equivalent = after.clone();
    equivalent.nodes[2].config = serde_json::from_str(r#"{"a":1,"b":2}"#).unwrap();
    assert!(!compare(&after, &equivalent, &Limits::default())
        .unwrap()
        .has_changes());
}

#[test]
fn edge_changes_use_exact_ports_and_target_roots() {
    let before = graph(&["a", "b", "c", "d"], &[("a", "b"), ("b", "c")]);
    let mut after = before.clone();
    after.edges[0].from_port.index = 1;
    after.edges.push(edge("b", "d"));
    let report = compare(&before, &after, &Limits::default()).unwrap();
    assert_eq!(report.edge_changes.len(), 3);
    assert_eq!(report.node_changes.len(), 0);
    assert_eq!(
        report.path_to("c", Snapshot::Before),
        Some(vec!["b".into(), "c".into()])
    );
    assert_eq!(report.path_to("d", Snapshot::After), Some(vec!["d".into()]));
    assert_eq!(report.path_to("a", Snapshot::After), None);
}

#[test]
fn removed_nodes_and_edges_use_old_topology() {
    let before = graph(&["a", "b", "c"], &[("a", "b"), ("b", "c")]);
    let after = graph(&["b", "c"], &[("b", "c")]);
    let report = compare(&before, &after, &Limits::default()).unwrap();
    assert_eq!(report.node_changes[0].change, ChangeKind::Removed);
    assert_eq!(
        report.path_to("a", Snapshot::Before),
        Some(vec!["a".into()])
    );
    assert_eq!(report.path_to("a", Snapshot::After), None);
    assert_eq!(
        report.path_to("c", Snapshot::After),
        Some(vec!["b".into(), "c".into()])
    );
}

#[test]
fn every_witness_stays_within_its_snapshot_even_for_cycles() {
    let before = graph(&["a", "b", "c", "d"], &[("a", "b"), ("b", "a"), ("b", "c")]);
    let mut after = graph(&["a", "b", "c", "d"], &[("a", "d"), ("d", "b"), ("b", "a")]);
    after.nodes[0].disabled = true;
    let report = compare(&before, &after, &Limits::default()).unwrap();
    for (side, graph) in [(Snapshot::Before, &before), (Snapshot::After, &after)] {
        for impact in &report.impacts {
            if let Some(path) = report.path_to(&impact.id, side) {
                for pair in path.windows(2) {
                    assert!(graph
                        .edges
                        .iter()
                        .any(|edge| edge.from == pair[0] && edge.to == pair[1]));
                }
                assert_eq!(path.last(), Some(&impact.id));
            }
        }
    }
}

#[test]
fn global_settings_change_impacts_all_nodes() {
    let before = graph(&["a", "b"], &[]);
    let mut after = before.clone();
    after.settings = json!({"timezone": "UTC"});
    let report = compare(&before, &after, &Limits::default()).unwrap();
    assert!(report.settings_changed && report.has_changes());
    assert!(report.impacts.iter().all(|impact| impact.direct));
    assert_eq!(report.impacts.len(), 2);
}

#[test]
fn malformed_graphs_fail_with_structural_diagnostics() {
    let before = graph(&["a"], &[]);
    let mut after = graph(&["a", "a"], &[("a", "missing"), ("a", "missing")]);
    after.nodes.push(node(""));
    let diagnostics = validate(&after, &Limits::default());
    for code in [
        IssueCode::DuplicateNodeId,
        IssueCode::DuplicateEdge,
        IssueCode::MissingTarget,
        IssueCode::InvalidNodeId,
    ] {
        assert!(diagnostics.iter().any(|issue| issue.code == code));
    }
    let err = compare(&before, &after, &Limits::default()).unwrap_err();
    assert_eq!(err.snapshot, Snapshot::After);
    assert_eq!(err.diagnostics, diagnostics);
}

#[test]
fn n8n_layout_changes_ignored_but_renames_are_semantic() {
    let before = json!({
        "nodes": [
            {"id": "id-a", "name": "A", "type": "start", "position": [0, 1], "notes": "old"},
            {"id": "id-b", "name": "B", "type": "end"}
        ],
        "connections": {"A": {"main": [[{"node": "B", "type": "main", "index": 0}]]}}
    });
    let mut cosmetic = before.clone();
    cosmetic["nodes"][0]["position"] = json!([10, 20]);
    cosmetic["nodes"][0]["notes"] = json!("new");
    let parse_n8n = |v: &Value| parse(&v.to_string(), Format::N8n, &Limits::default()).unwrap();
    let original = parse_n8n(&before);
    assert!(
        !compare(&original, &parse_n8n(&cosmetic), &Limits::default())
            .unwrap()
            .has_changes()
    );
    cosmetic["nodes"][0]["name"] = json!("Renamed");
    cosmetic["connections"] =
        json!({"Renamed": {"main": [[{"node": "B", "type": "main", "index": 0}]]}});
    let report = compare(&original, &parse_n8n(&cosmetic), &Limits::default()).unwrap();
    assert_eq!(report.node_changes[0].fields, vec![NodeField::Label]);
    assert!(report.edge_changes.is_empty());
    assert_eq!(
        report.path_to("id-b", Snapshot::After),
        Some(vec!["id-a".into(), "id-b".into()])
    );
}

#[test]
fn n8n_multichannel_ports_and_sparse_outputs() {
    let export = json!({
        "nodes": [{"id": "a", "name": "A", "type": "start"}, {"name":"B", "type":"target"}],
        "connections": {"A": {"ai_tool": [null, [{"node":"B", "type":"ai_tool", "index":2}]]}}
    });
    let workflow = parse(&export.to_string(), Format::N8n, &Limits::default()).unwrap();
    assert_eq!(workflow.edges[0].from, "a");
    assert_eq!(workflow.edges[0].to, "B");
    assert_eq!(
        workflow.edges[0].from_port,
        Port {
            channel: "ai_tool".into(),
            index: 1
        }
    );
    assert_eq!(workflow.edges[0].to_port.index, 2);
}

#[test]
fn n8n_ambiguity_and_dangling_references_fail() {
    let ambiguous =
        r#"{"nodes":[{"id":"a","name":"same","type":"x"},{"id":"b","name":"same","type":"x"}]}"#;
    assert!(matches!(
        parse(ambiguous, Format::N8n, &Limits::default()),
        Err(LoadError::DuplicateN8nName { .. })
    ));
    let dangling = r#"{"nodes":[{"id":"a","name":"A","type":"x"}],"connections":{"A":{"main":[[{"node":"B","type":"main","index":0}]]}}}"#;
    assert!(matches!(
        parse(dangling, Format::N8n, &Limits::default()),
        Err(LoadError::UnknownN8nNode { .. })
    ));
}

#[test]
fn input_size_and_graph_limits_are_enforced() {
    let limits = Limits {
        max_bytes: 8,
        ..Limits::default()
    };
    assert!(matches!(
        read(r#"{"nodes":[]}"#.as_bytes(), Format::Generic, &limits),
        Err(LoadError::InputTooLarge { limit: 8 })
    ));
    let limits = Limits {
        max_nodes: 0,
        ..Limits::default()
    };
    assert!(matches!(
        parse(
            r#"{"nodes":[{"id":"a","kind":"task"}]}"#,
            Format::Generic,
            &limits
        ),
        Err(LoadError::TooManyNodes { limit: 0 })
    ));
    let limits = Limits {
        max_edges: 0,
        ..Limits::default()
    };
    assert!(matches!(
        parse(
            include_str!("../examples/n8n-before.json"),
            Format::N8n,
            &limits
        ),
        Err(LoadError::TooManyEdges { limit: 0 })
    ));
}

#[test]
fn invalid_json_errors_do_not_echo_values() {
    let error = parse(
        r#"{"nodes":"sensitive-test-string"}"#,
        Format::Generic,
        &Limits::default(),
    )
    .unwrap_err();
    assert!(!error.to_string().contains("sensitive-test-string"));
}

#[test]
fn policy_detects_cycles_fanout_kinds_and_disabled_nodes() {
    let mut work = graph(&["a", "b"], &[("a", "b"), ("b", "a")]);
    work.nodes[0].disabled = true;
    let policy = Policy {
        forbidden_kinds: ["task".into()].into_iter().collect(),
        required_kinds: ["trigger".into()].into_iter().collect(),
        require_acyclic: true,
        max_outgoing_edges: Some(0),
        reject_disabled_nodes: true,
    };
    assert!(validate(&work, &Limits::default()).is_empty());
    assert!(check_policy(&work, &Policy::default(), &Limits::default())
        .unwrap()
        .is_empty());
    let violations = check_policy(&work, &policy, &Limits::default()).unwrap();
    for code in [
        PolicyCode::ForbiddenKind,
        PolicyCode::MissingRequiredKind,
        PolicyCode::CycleDetected,
        PolicyCode::ExcessiveFanOut,
        PolicyCode::DisabledNode,
    ] {
        assert!(violations.iter().any(|issue| issue.code == code));
    }
    assert!(check_policy(
        &graph(&["a"], &[("a", "missing")]),
        &policy,
        &Limits::default()
    )
    .is_err());
}

#[test]
fn long_chain_uses_compact_iterative_evidence() {
    let count = 2_000;
    let before = Workflow {
        nodes: (0..count).map(|i| node(&i.to_string())).collect(),
        edges: (1..count)
            .map(|i| edge(&(i - 1).to_string(), &i.to_string()))
            .collect(),
        settings: Value::Null,
    };
    let mut after = before.clone();
    after.nodes[0].disabled = true;
    let report = compare(&before, &after, &Limits::default()).unwrap();
    assert_eq!(report.impacts.len(), count);
    let path = report
        .path_to(&(count - 1).to_string(), Snapshot::After)
        .unwrap();
    assert_eq!(path.len(), count);
    assert_eq!(path[0], "0");
}

#[test]
fn n8n_bounds_identifiers_before_expanding_connections() {
    let limits = Limits {
        max_name_bytes: 8,
        ..Limits::default()
    };
    let invalid_id = json!({
        "nodes": [{"id": "a".repeat(100), "name": "A", "type": "task"}]
    });
    assert!(matches!(
        parse(&invalid_id.to_string(), Format::N8n, &limits),
        Err(LoadError::InvalidN8nId)
    ));
    let invalid_channel = json!({
        "nodes": [{"id": "a", "name": "A", "type": "task"}],
        "connections": {"A": {"oversized-channel": [[{"node":"A","type":"main","index":0}]]}}
    });
    assert!(matches!(
        parse(&invalid_channel.to_string(), Format::N8n, &limits),
        Err(LoadError::InvalidN8nChannel)
    ));
}
