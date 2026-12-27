//! Offline, deterministic change-impact analysis for workflow graphs.
//!
//! Compare two valid workflow snapshots. Changed nodes, changed connection
//! targets, and global settings are impact roots. Reachability is computed
//! **separately** on the old and new snapshots, never on a union of their edges.
//! This is a conservative static estimate, not a prediction of execution.
//!
//! ```
//! use flowimpact::{compare, parse, Format, Limits, Snapshot};
//! let limits = Limits::default();
//! let before = parse(r#"{"nodes":[{"id":"a","kind":"trigger"},{"id":"b","kind":"task"}],"edges":[{"from":"a","to":"b"}]}"#, Format::Generic, &limits)?;
//! let after = parse(r#"{"nodes":[{"id":"a","kind":"trigger","disabled":true},{"id":"b","kind":"task"}],"edges":[{"from":"a","to":"b"}]}"#, Format::Generic, &limits)?;
//! let report = compare(&before, &after, &limits)?;
//! assert_eq!(report.path_to("b", Snapshot::After), Some(vec!["a".into(), "b".into()]));
//! # Ok::<(), Box<dyn std::error::Error>>(())
//! ```

mod analysis;
mod load;
mod model;
mod policy;

pub use analysis::{
    compare, ChangeKind, CompareError, EdgeChange, Evidence, Impact, ImpactReport,
    NodeChange, NodeField, Snapshot,
};
pub use load::{parse, read, Format, LoadError};
pub use model::{validate, Diagnostic, Edge, IssueCode, Limits, Node, Port, Workflow};
pub use policy::{check_policy, Policy, PolicyCode, PolicyViolation};
