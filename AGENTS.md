# Project instructions

flowimpact is an offline, library-first Rust workflow graph analyzer.
Keep unsafe code forbidden, report schemas deterministic, input limits explicit,
and raw configuration values out of reports. Preserve separate before/after
reachability, support cycle-safe traversal, and do not claim runtime predictions.

Before releasing changes, run Cargo tests, doctests, Clippy, rustfmt, rustdoc and
packaging on the supported toolchain. Do not publish unless the repository owner
explicitly requests a registry upload.
