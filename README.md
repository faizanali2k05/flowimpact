# flowimpact

[![CI](https://github.com/faizanali2k05/flowimpact/actions/workflows/ci.yml/badge.svg)](https://github.com/faizanali2k05/flowimpact/actions/workflows/ci.yml)

**Offline workflow change-impact analysis for Rust and CI.**

Raw JSON diffs often bury a meaningful automation change in ordering and
editor layout noise. flowimpact compares stable node identities and exact
port-to-port connections, then identifies potentially affected downstream nodes
with a shortest-path witness in each snapshot. It is a library first, with an
independent command-line tool. No workflow execution, HTTP client, account,
or API key is required.

## Install

After the first release on crates.io:

```sh
cargo add flowimpact
cargo install flowimpact --locked
```

From this repository:

```sh
cargo install --path . --locked
```

Rust 1.88 or newer. The only direct dependencies are serde and serde_json.

## CLI

```sh
flowimpact check examples/before.json --policy examples/policy.json
flowimpact diff examples/before.json examples/after.json
flowimpact diff --json examples/before.json examples/after.json
flowimpact diff --format n8n --json examples/n8n-before.json examples/n8n-after.json
flowimpact diff --fail-on-change examples/before.json examples/after.json
```

For the generic example, only the validation node's config changes, but the
database and email nodes are also potentially affected. The CLI reports the
configuration field category, not its value. JSON reports are deterministic for
equivalent reordered inputs.

Exit codes: **0** successful analysis/check, **1** structural or policy
violations (or any change with the opt-in `--fail-on-change` gate),
**2** input/usage/comparison failure. Diff refuses an invalid before/after
graph; use `check --json` for structured diagnostics. Policy applies to the
candidate (after) snapshot when diffing. The default policy does not reject loops.

## Library

```rust
use flowimpact::{compare, parse, Format, Limits, Snapshot};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let limits = Limits::default();
    let before = parse(
        r#"{"nodes":[{"id":"a","kind":"trigger"},{"id":"b","kind":"task"}],"edges":[{"from":"a","to":"b"}]}"#,
        Format::Generic,
        &limits,
    )?;
    let after = parse(
        r#"{"nodes":[{"id":"a","kind":"trigger","disabled":true},{"id":"b","kind":"task"}],"edges":[{"from":"a","to":"b"}]}"#,
        Format::Generic,
        &limits,
    )?;
    let report = compare(&before, &after, &limits)?;
    assert_eq!(report.path_to("b", Snapshot::After), Some(vec!["a".into(), "b".into()]));
    Ok(())
}
```

The native JSON format consists of nodes (`id`, `kind`, optional `label`,
`disabled`, `config`), edges (`from`, `to`, optional `from_port` and
`to_port` objects containing `channel` and zero-based `index`), and
optional global `settings`. Defaults are null config/settings, enabled nodes,
and main port index 0. IDs must be unique. Native JSON rejects unknown fields
to catch schema mistakes. See the examples for complete files.

## n8n adapter

Use a single exported workflow JSON object, not an API pagination response.
The adapter maps connection names to stable node IDs (falls back to the name
when ID is absent), retains channel and port indices, considers node type,
name, disabled state, execution fields and workflow settings, and ignores
node position, notes, notesInFlow and color. Name changes are meaningful because
other expressions may depend on them. Unknown/duplicate connection names
fail loading. Other top-level properties such as timestamps, pin data and
workflow activation state are not analyzed. This is independent software, not
affiliated with n8n.

## Analysis semantics and limits

- Exact changes: added/removed nodes, kind, label, disabled state,
  opaque configuration, added/removed port-to-port edges and workflow settings.
- Roots: changed node IDs and targets of changed connections. A settings change
  roots all nodes. A source of a changed connection is shown in the edge diff;
  it is not independently rooted unless it also changed or is downstream.
- Compute multi-source breadth-first reachability separately in before and after.
  Cycles are handled iteratively. Equal-distance paths are chosen deterministically
  using lexical root and neighbor order. Reports store predecessor links instead
  of a full path for every node; `path_to` reconstructs one witness.
- Reachability is a **conservative static possibility**, not a runtime guarantee.
  It includes disabled nodes and every channel and does not execute conditions,
  infer expression references, inspect embedded code, call services or model
  timing, subworkflows or external state. No cross-snapshot paths are synthesized.
- Bounded loaders default to 8 MiB JSON, 10,000 nodes, 50,000 edges, 256 UTF-8
  bytes per ID/kind/label/channel. `Limits` is configurable. Serde's own nesting
  limits apply. Validation of caller-constructed graphs enforces graph and name
  limits, but cannot retroactively bound externally allocated configuration.
- Configuration and settings values are not copied into reports. IDs, ports,
  policy kinds, file paths, and n8n names can appear; don't embed secrets
  in these fields. Inspect outputs before sharing. No general-purpose secret
  detection or anonymization is promised.

## Policy checks

```json
{
  "required_kinds": ["trigger"],
  "forbidden_kinds": ["unapproved-exec"],
  "require_acyclic": true,
  "max_outgoing_edges": 4,
  "reject_disabled_nodes": true
}
```

Kind matching is exact, case-sensitive, and includes disabled nodes in kind
presence; fan-out counts distinct port-to-port edges. No credentials or network
requests are needed. Unknown policy attributes are rejected.

## Development

```sh
cargo fmt --all --check
cargo test --all-targets --locked
cargo test --doc --locked
cargo clippy --all-targets --locked -- -D warnings
cargo doc --no-deps --locked
cargo package --locked
```

MIT license. Contributions and reproducible bug reports are welcome.
