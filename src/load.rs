use crate::model::valid_name;
use crate::{Edge, Limits, Node, Port, Workflow};
use serde::Deserialize;
use serde_json::{Map, Value};
use std::collections::BTreeMap;
use std::fmt;
use std::io::Read;

/// Input adapter. No network calls or workflow execution take place.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Format {
    /// Native `Workflow` JSON.
    Generic,
    /// n8n exported workflow JSON (a single workflow object).
    N8n,
}

/// Failure to load a workflow. JSON parse errors omit raw values; n8n name
/// lookup errors include the bounded name.
#[derive(Debug)]
pub enum LoadError {
    InputTooLarge { limit: usize },
    TooManyNodes { limit: usize },
    TooManyEdges { limit: usize },
    InvalidJson { line: usize, column: usize },
    InvalidN8nName,
    InvalidN8nId,
    InvalidN8nChannel,
    DuplicateN8nName { name: String },
    UnknownN8nNode { name: String },
    PortIndexOverflow,
    Io(std::io::Error),
}

impl fmt::Display for LoadError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InputTooLarge { limit } => write!(f, "JSON exceeds {limit} bytes"),
            Self::TooManyNodes { limit } => write!(f, "workflow exceeds {limit} nodes"),
            Self::TooManyEdges { limit } => write!(f, "workflow exceeds {limit} edges"),
            Self::InvalidJson { line, column } => {
                write!(
                    f,
                    "invalid JSON or unsupported input schema at line {line}, column {column}"
                )
            }
            Self::InvalidN8nName => f.write_str("invalid or oversized n8n node name"),
            Self::InvalidN8nId => f.write_str("invalid or oversized n8n node ID"),
            Self::InvalidN8nChannel => f.write_str("invalid or oversized n8n port channel"),
            Self::DuplicateN8nName { name } => write!(f, "duplicate n8n node name {name:?}"),
            Self::UnknownN8nNode { name } => write!(f, "unknown n8n connection node {name:?}"),
            Self::PortIndexOverflow => f.write_str("n8n output index exceeds u32"),
            Self::Io(err) => write!(f, "input read failed: {err}"),
        }
    }
}

impl std::error::Error for LoadError {}

type N8nSlots = Vec<Option<Vec<N8nTarget>>>;
type N8nChannels = BTreeMap<String, N8nSlots>;

#[derive(Deserialize)]
struct N8nExport {
    nodes: Vec<N8nNode>,
    #[serde(default)]
    connections: BTreeMap<String, N8nChannels>,
    #[serde(default)]
    settings: Value,
}

#[derive(Deserialize)]
struct N8nNode {
    id: Option<String>,
    name: String,
    #[serde(rename = "type")]
    kind: String,
    #[serde(default)]
    disabled: bool,
    #[serde(flatten)]
    fields: Map<String, Value>,
}

#[derive(Deserialize)]
struct N8nTarget {
    node: String,
    #[serde(rename = "type")]
    channel: String,
    index: u32,
}

/// Parse bounded JSON. Use [`crate::validate`] to diagnose structural errors
/// in the returned graph. Ambiguous or unresolvable n8n names fail loading.
pub fn parse(input: &str, format: Format, limits: &Limits) -> Result<Workflow, LoadError> {
    parse_bytes(input.as_bytes(), format, limits)
}

/// Read at most max_bytes + 1 bytes before parsing. Does not require a UTF-8
/// file path and accepts any implementation of `Read`.
pub fn read(reader: impl Read, format: Format, limits: &Limits) -> Result<Workflow, LoadError> {
    let mut data = Vec::new();
    reader
        .take((limits.max_bytes as u64).saturating_add(1))
        .read_to_end(&mut data)
        .map_err(LoadError::Io)?;
    parse_bytes(&data, format, limits)
}

fn json_error(err: serde_json::Error) -> LoadError {
    LoadError::InvalidJson {
        line: err.line(),
        column: err.column(),
    }
}

fn parse_bytes(input: &[u8], format: Format, limits: &Limits) -> Result<Workflow, LoadError> {
    if input.len() > limits.max_bytes {
        return Err(LoadError::InputTooLarge {
            limit: limits.max_bytes,
        });
    }
    let workflow = match format {
        Format::Generic => serde_json::from_slice(input).map_err(json_error)?,
        Format::N8n => {
            let export = serde_json::from_slice(input).map_err(json_error)?;
            from_n8n(export, limits)?
        }
    };
    if workflow.nodes.len() > limits.max_nodes {
        return Err(LoadError::TooManyNodes {
            limit: limits.max_nodes,
        });
    }
    if workflow.edges.len() > limits.max_edges {
        return Err(LoadError::TooManyEdges {
            limit: limits.max_edges,
        });
    }
    Ok(workflow)
}

fn from_n8n(export: N8nExport, limits: &Limits) -> Result<Workflow, LoadError> {
    if export.nodes.len() > limits.max_nodes {
        return Err(LoadError::TooManyNodes {
            limit: limits.max_nodes,
        });
    }
    let mut names = BTreeMap::new();
    let mut nodes = Vec::with_capacity(export.nodes.len());
    for mut node in export.nodes {
        if !valid_name(&node.name, limits) {
            return Err(LoadError::InvalidN8nName);
        }
        let id = node.id.unwrap_or_else(|| node.name.clone());
        // Bound IDs before they can be cloned into multiple edges.
        if !valid_name(&id, limits) {
            return Err(LoadError::InvalidN8nId);
        }
        if names.insert(node.name.clone(), id.clone()).is_some() {
            return Err(LoadError::DuplicateN8nName { name: node.name });
        }
        // These fields describe editor presentation, not execution.
        for field in ["position", "notes", "notesInFlow", "color"] {
            node.fields.remove(field);
        }
        nodes.push(Node {
            id,
            kind: node.kind,
            label: Some(node.name),
            disabled: node.disabled,
            config: Value::Object(node.fields),
        });
    }

    let lookup = |name: &str| -> Result<String, LoadError> {
        if !valid_name(name, limits) {
            return Err(LoadError::InvalidN8nName);
        }
        names
            .get(name)
            .cloned()
            .ok_or_else(|| LoadError::UnknownN8nNode {
                name: name.to_owned(),
            })
    };
    let mut edges = Vec::new();
    for (from, channels) in export.connections {
        let source = lookup(&from)?;
        for (channel, slots) in channels {
            // Bound channel keys before repeating them in edges.
            if !valid_name(&channel, limits) {
                return Err(LoadError::InvalidN8nChannel);
            }
            for (index, targets) in slots.into_iter().enumerate() {
                let index = u32::try_from(index).map_err(|_| LoadError::PortIndexOverflow)?;
                for target in targets.into_iter().flatten() {
                    if !valid_name(&target.channel, limits) {
                        return Err(LoadError::InvalidN8nChannel);
                    }
                    if edges.len() >= limits.max_edges {
                        return Err(LoadError::TooManyEdges {
                            limit: limits.max_edges,
                        });
                    }
                    edges.push(Edge {
                        from: source.clone(),
                        to: lookup(&target.node)?,
                        from_port: Port {
                            channel: channel.clone(),
                            index,
                        },
                        to_port: Port {
                            channel: target.channel,
                            index: target.index,
                        },
                    });
                }
            }
        }
    }
    Ok(Workflow {
        nodes,
        edges,
        settings: export.settings,
    })
}
