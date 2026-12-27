use serde_json::Value;
use std::path::PathBuf;
use std::process::Command;

fn cli(args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_flowimpact"))
        .current_dir(PathBuf::from(env!("CARGO_MANIFEST_DIR")))
        .args(args)
        .output()
        .unwrap()
}

#[test]
fn cli_reports_changes_and_optional_gate() {
    let args = [
        "diff",
        "--json",
        "examples/before.json",
        "examples/after.json",
    ];
    let output = cli(&args);
    assert!(output.status.success(), "{:?}", output.stderr);
    let report: Value = serde_json::from_slice(&output.stdout).unwrap();
    assert_eq!(report["schema_version"], 1);
    assert_eq!(report["node_changes"].as_array().unwrap().len(), 1);
    assert_eq!(report["impacts"].as_array().unwrap().len(), 3);
    assert!(!String::from_utf8_lossy(&output.stdout).contains("lenient"));
    let gated = cli(&[
        "diff",
        "--fail-on-change",
        "examples/before.json",
        "examples/after.json",
    ]);
    assert_eq!(gated.status.code(), Some(1));
}

#[test]
fn cli_checks_policy_and_n8n() {
    let checked = cli(&[
        "check",
        "--json",
        "--policy",
        "examples/policy.json",
        "examples/before.json",
    ]);
    assert!(checked.status.success());
    let report: Value = serde_json::from_slice(&checked.stdout).unwrap();
    assert_eq!(report["structural_issues"], serde_json::json!([]));
    assert_eq!(report["policy_violations"], serde_json::json!([]));
    let n8n = cli(&[
        "diff",
        "--format",
        "n8n",
        "--json",
        "examples/n8n-before.json",
        "examples/n8n-after.json",
    ]);
    assert!(n8n.status.success());
    let report: Value = serde_json::from_slice(&n8n.stdout).unwrap();
    assert_eq!(report["node_changes"].as_array().unwrap().len(), 1);
    assert_eq!(report["impacts"].as_array().unwrap().len(), 2);
}

#[test]
fn cli_reports_invalid_arguments_and_files() {
    assert_eq!(cli(&["diff"]).status.code(), Some(2));
    assert_eq!(
        cli(&["check", "--fail-on-change", "examples/before.json"])
            .status
            .code(),
        Some(2)
    );
    assert_eq!(cli(&["check", "missing.json"]).status.code(), Some(2));
    assert!(cli(&["--help"]).status.success());
    assert!(cli(&["--version"]).status.success());
}
