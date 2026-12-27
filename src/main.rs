use flowimpact::{
    check_policy, compare, read, validate, Diagnostic, Format, ImpactReport, Limits, Policy,
    PolicyViolation, Workflow,
};
use serde::Serialize;
use std::ffi::{OsStr, OsString};
use std::fs::File;
use std::io::{self, Read, Write};
use std::path::Path;
use std::process::ExitCode;

const HELP: &str = "flowimpact: offline workflow change-impact analysis

Usage:
  flowimpact check [--format generic|n8n] [--policy FILE] [--json] WORKFLOW
  flowimpact diff [--format generic|n8n] [--policy FILE] [--json] [--fail-on-change] BEFORE AFTER
  flowimpact --version
  flowimpact --help

Options:
  --format          Input adapter (default: generic)
  --policy          Check a JSON policy against the workflow or AFTER snapshot
  --json            Emit a deterministic machine-readable report
  --fail-on-change  Exit 1 on any semantic change (diff only)
  --                Treat remaining arguments as paths

Exit codes: 0 success; 1 structural/policy violations or requested change gate;
            2 invalid arguments, loading, or comparison failure.
";

#[derive(PartialEq, Eq)]
enum Command {
    Check,
    Diff,
}

struct Options {
    command: Command,
    format: Format,
    policy: Option<OsString>,
    json: bool,
    fail_on_change: bool,
    paths: Vec<OsString>,
}

#[derive(Serialize)]
struct CheckOutput {
    schema_version: u32,
    structural_issues: Vec<Diagnostic>,
    policy_violations: Vec<PolicyViolation>,
}

#[derive(Serialize)]
struct DiffOutput {
    #[serde(flatten)]
    report: ImpactReport,
    policy_violations: Vec<PolicyViolation>,
}

fn main() -> ExitCode {
    let mut writer = io::stdout().lock();
    match run(std::env::args_os().skip(1), &mut writer) {
        Ok(code) => ExitCode::from(code),
        Err(error) => {
            eprintln!("flowimpact: {error}");
            ExitCode::from(2)
        }
    }
}

fn run(args: impl IntoIterator<Item = OsString>, out: &mut impl Write) -> Result<u8, String> {
    let mut args = args.into_iter();
    let Some(command) = args.next() else {
        return Err("expected check or diff; use --help".into());
    };
    if command == "--help" || command == "-h" || command == "help" {
        write!(out, "{HELP}").map_err(io_error)?;
        return Ok(0);
    }
    if command == "--version" || command == "-V" {
        writeln!(out, "flowimpact {}", env!("CARGO_PKG_VERSION")).map_err(io_error)?;
        return Ok(0);
    }
    let command = match command.to_str() {
        Some("check") => Command::Check,
        Some("diff") => Command::Diff,
        _ => return Err("expected check or diff; use --help".into()),
    };
    let mut options = Options {
        command,
        format: Format::Generic,
        policy: None,
        json: false,
        fail_on_change: false,
        paths: Vec::new(),
    };
    let mut only_paths = false;
    while let Some(arg) = args.next() {
        if only_paths {
            options.paths.push(arg);
            continue;
        }
        match arg.to_str() {
            Some("--") => only_paths = true,
            Some("--help" | "-h") => {
                write!(out, "{HELP}").map_err(io_error)?;
                return Ok(0);
            }
            Some("--format") => {
                options.format = match args.next().as_deref().and_then(OsStr::to_str) {
                    Some("generic") => Format::Generic,
                    Some("n8n") => Format::N8n,
                    _ => return Err("--format must be generic or n8n".into()),
                }
            }
            Some("--policy") => {
                if options.policy.is_some() {
                    return Err("--policy can be supplied only once".into());
                }
                options.policy = Some(args.next().ok_or("--policy requires a path")?);
            }
            Some("--json") => options.json = true,
            Some("--fail-on-change") => options.fail_on_change = true,
            Some(value) if value.starts_with('-') => {
                return Err(format!("unknown option {value:?}"))
            }
            _ => options.paths.push(arg),
        }
    }
    let wanted = if options.command == Command::Check {
        1
    } else {
        2
    };
    if options.paths.len() != wanted {
        return Err(format!("expected {wanted} workflow path(s); use --help"));
    }
    if options.command == Command::Check && options.fail_on_change {
        return Err("--fail-on-change is only supported by diff".into());
    }

    let limits = Limits::default();
    let policy = options
        .policy
        .as_ref()
        .map(|path| load_policy(Path::new(path), &limits))
        .transpose()?
        .unwrap_or_default();
    let before = load_workflow(Path::new(&options.paths[0]), options.format, &limits)?;

    if options.command == Command::Check {
        let structural_issues = validate(&before, &limits);
        let policy_violations = if structural_issues.is_empty() {
            check_policy(&before, &policy, &limits).map_err(|_| "invalid graph")?
        } else {
            Vec::new()
        };
        let failed = !structural_issues.is_empty() || !policy_violations.is_empty();
        let output = CheckOutput {
            schema_version: 1,
            structural_issues,
            policy_violations,
        };
        if options.json {
            emit_json(out, &output)?;
        } else {
            writeln!(
                out,
                "{} structural issue(s), {} policy violation(s)",
                output.structural_issues.len(),
                output.policy_violations.len()
            )
            .map_err(io_error)?;
            for issue in &output.structural_issues {
                writeln!(out, "  {issue:?}").map_err(io_error)?;
            }
            for issue in &output.policy_violations {
                writeln!(out, "  {issue:?}").map_err(io_error)?;
            }
        }
        return Ok(u8::from(failed));
    }

    let after = load_workflow(Path::new(&options.paths[1]), options.format, &limits)?;
    let report =
        compare(&before, &after, &limits).map_err(|err| format!("{err}: {:?}", err.diagnostics))?;
    let policy_violations = check_policy(&after, &policy, &limits).map_err(|_| "invalid graph")?;
    let failed = !policy_violations.is_empty() || (options.fail_on_change && report.has_changes());
    let output = DiffOutput {
        report,
        policy_violations,
    };
    if options.json {
        emit_json(out, &output)?;
    } else {
        let report = &output.report;
        writeln!(
            out,
            "{} node change(s), {} edge change(s), {} potentially affected node(s)",
            report.node_changes.len(),
            report.edge_changes.len(),
            report.impacts.len()
        )
        .map_err(io_error)?;
        if report.settings_changed {
            writeln!(out, "  Global workflow settings changed").map_err(io_error)?;
        }
        for change in &report.node_changes {
            writeln!(
                out,
                "  {:?} node {:?}: {:?}",
                change.change, change.id, change.fields
            )
            .map_err(io_error)?;
        }
        for change in &report.edge_changes {
            writeln!(out, "  {:?} connection {:?}", change.change, change.edge)
                .map_err(io_error)?;
        }
        for impact in &report.impacts {
            writeln!(
                out,
                "  Impact {:?}: direct={}, before={:?}, after={:?}",
                impact.id, impact.direct, impact.before, impact.after
            )
            .map_err(io_error)?;
        }
        for issue in &output.policy_violations {
            writeln!(out, "  Policy: {issue:?}").map_err(io_error)?;
        }
    }
    Ok(u8::from(failed))
}

fn io_error(error: io::Error) -> String {
    format!("I/O error: {error}")
}

fn emit_json(out: &mut impl Write, value: &impl Serialize) -> Result<(), String> {
    serde_json::to_writer_pretty(&mut *out, value)
        .map_err(|e| format!("report write failed: {e}"))?;
    writeln!(out).map_err(io_error)
}

fn load_workflow(path: &Path, format: Format, limits: &Limits) -> Result<Workflow, String> {
    let file = File::open(path).map_err(|err| format!("cannot open {path:?}: {err}"))?;
    read(file, format, limits).map_err(|err| format!("{path:?}: {err}"))
}

fn load_policy(path: &Path, limits: &Limits) -> Result<Policy, String> {
    let file = File::open(path).map_err(|err| format!("cannot open {path:?}: {err}"))?;
    let mut data = Vec::new();
    file.take((limits.max_bytes as u64).saturating_add(1))
        .read_to_end(&mut data)
        .map_err(io_error)?;
    if data.len() > limits.max_bytes {
        return Err(format!("policy exceeds {} bytes", limits.max_bytes));
    }
    serde_json::from_slice(&data).map_err(|err| {
        format!(
            "invalid policy at line {}, column {}",
            err.line(),
            err.column()
        )
    })
}
