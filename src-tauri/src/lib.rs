use std::path::{Path, PathBuf};
use std::process::Command;

fn resolve_confined_path(workspace_root: &str, rel_path: &str) -> Result<PathBuf, String> {
    if rel_path.contains('\0') {
        return Err("Invalid null byte in path".to_string());
    }
    let root = Path::new(workspace_root)
        .canonicalize()
        .map_err(|e| format!("Invalid workspace root: {}", e))?;
    let clean_rel = rel_path.trim_start_matches(['/', '\\']);
    let candidate = root.join(clean_rel);
    if !candidate.starts_with(&root) {
        return Err("Path traversal outside project root denied".to_string());
    }
    Ok(candidate)
}

fn run_boa_subcommand(workspace_root: &str, args: Vec<String>) -> Result<String, String> {
    let output = Command::new("boa")
        .args(&args)
        .current_dir(workspace_root)
        .output()
        .map_err(|e| format!("Failed to invoke Boa CLI (`boa`): {}", e))?;

    if output.status.success() {
        Ok(String::from_utf8_lossy(&output.stdout).to_string())
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr).to_string();
        let stdout = String::from_utf8_lossy(&output.stdout).to_string();
        Err(if stderr.is_empty() { stdout } else { stderr })
    }
}

#[tauri::command]
fn boa_detect_cli() -> Result<String, String> {
    let output = Command::new("boa")
        .arg("--version")
        .output()
        .map_err(|e| format!("Native `boa` CLI not found in PATH: {}", e))?;
    if output.status.success() {
        Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
    } else {
        Err("Native `boa` CLI returned non-zero exit status".to_string())
    }
}

#[tauri::command]
fn boa_cli_run(workspace_root: String, file_path: String, use_vm: bool) -> Result<String, String> {
    let target = resolve_confined_path(&workspace_root, &file_path)?;
    let mut args = vec!["run".to_string()];
    if use_vm {
        args.push("--vm".to_string());
    }
    args.push(target.to_string_lossy().to_string());
    run_boa_subcommand(&workspace_root, args)
}

#[tauri::command]
fn boa_cli_check(workspace_root: String, file_path: String) -> Result<String, String> {
    let target = resolve_confined_path(&workspace_root, &file_path)?;
    run_boa_subcommand(
        &workspace_root,
        vec!["check".to_string(), target.to_string_lossy().to_string()],
    )
}

#[tauri::command]
fn boa_cli_compile(workspace_root: String, file_path: String) -> Result<String, String> {
    let target = resolve_confined_path(&workspace_root, &file_path)?;
    run_boa_subcommand(
        &workspace_root,
        vec!["compile".to_string(), target.to_string_lossy().to_string()],
    )
}

#[tauri::command]
fn boa_cli_disassemble(workspace_root: String, file_path: String) -> Result<String, String> {
    let target = resolve_confined_path(&workspace_root, &file_path)?;
    run_boa_subcommand(
        &workspace_root,
        vec!["disasm".to_string(), target.to_string_lossy().to_string()],
    )
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            boa_detect_cli,
            boa_cli_run,
            boa_cli_check,
            boa_cli_compile,
            boa_cli_disassemble
        ])
        .run(tauri::generate_context!())
        .expect("error while running BOA Studio");
}
