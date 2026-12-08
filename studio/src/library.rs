use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{
    fs,
    io::{self, BufReader, Write},
    path::{Path, PathBuf},
};
use tempfile::NamedTempFile;
use uuid::Uuid;

pub struct Library {
    root: PathBuf,
    _lock: fs::File,
}

#[derive(Serialize, Deserialize)]
pub struct Summary {
    pub id: Uuid,
    pub title: String,
    pub scene_count: usize,
}

#[derive(Serialize)]
pub struct ProjectList {
    pub projects: Vec<Summary>,
    pub unreadable: usize,
}

#[derive(Deserialize)]
struct Header {
    id: Uuid,
    title: String,
    scenes: Vec<serde::de::IgnoredAny>,
}

pub fn write_atomic(path: &Path, contents: &[u8]) -> Result<(), String> {
    let parent = path.parent().ok_or("Missing destination folder")?;
    let mut tmp = NamedTempFile::new_in(parent).map_err(err)?;
    tmp.write_all(contents).map_err(err)?;
    tmp.as_file().sync_all().map_err(err)?;
    tmp.persist(path).map_err(err)?;
    Ok(())
}

fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}

impl Library {
    pub fn open(root: PathBuf) -> Result<Self, String> {
        fs::create_dir_all(&root).map_err(err)?;
        let lock = fs::OpenOptions::new()
            .read(true)
            .write(true)
            .create(true)
            .truncate(false)
            .open(root.join("library.lock"))
            .map_err(err)?;
        lock.try_lock().map_err(|e| {
            format!(
                "Could not open the project library. Close any other Studio window and retry. {e}"
            )
        })?;
        Ok(Self { root, _lock: lock })
    }
    fn path(&self, id: Uuid) -> PathBuf {
        self.root.join(format!("{id}.json"))
    }
    pub fn save(&self, project: &Value) -> Result<(), String> {
        let id: Uuid = project["id"]
            .as_str()
            .ok_or("Missing project ID")?
            .parse()
            .map_err(err)?;
        if !project["title"].is_string() || !project["scenes"].is_array() {
            return Err("Invalid project document".into());
        }
        write_atomic(&self.path(id), &serde_json::to_vec(project).map_err(err)?)
    }
    pub fn load(&self, id: Uuid) -> Result<Value, String> {
        serde_json::from_reader(BufReader::new(fs::File::open(self.path(id)).map_err(err)?))
            .map_err(err)
    }
    pub fn remove(&self, id: Uuid) -> Result<(), String> {
        match fs::remove_file(self.path(id)) {
            Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(()),
            result => result.map_err(err),
        }
    }
    pub fn list(&self) -> Result<ProjectList, String> {
        let mut rows = Vec::new();
        let mut unreadable = 0;
        for entry in fs::read_dir(&self.root).map_err(err)? {
            let path = entry.map_err(err)?.path();
            if path.extension().and_then(|s| s.to_str()) != Some("json") {
                continue;
            }
            let header = fs::File::open(&path)
                .ok()
                .and_then(|file| serde_json::from_reader::<_, Header>(BufReader::new(file)).ok());
            let Some(header) = header.filter(|h| path == self.path(h.id)) else {
                unreadable += 1;
                continue;
            };
            rows.push(Summary {
                id: header.id,
                title: header.title,
                scene_count: header.scenes.len(),
            });
        }
        rows.sort_by_cached_key(|s| s.title.to_lowercase());
        Ok(ProjectList {
            projects: rows,
            unreadable,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    #[test]
    fn project_survives_reopen_and_failed_save() {
        let dir = tempfile::tempdir().unwrap();
        let library = Library::open(dir.path().into()).unwrap();
        assert!(Library::open(dir.path().into()).is_err());
        let id: Uuid = "ee90e466-75d0-4006-9072-fca2bc2fd07e".parse().unwrap();
        let mut p = json!({"id": id,"title":"First","scenes":[{"image":"render"}]});
        library.save(&p).unwrap();
        p["title"] = json!("Updated");
        library.save(&p).unwrap();
        assert!(library.save(&json!({"id":id})).is_err());
        assert!(
            library
                .save(&json!({"id":"../outside","title":"Bad","scenes":[]}))
                .is_err()
        );
        drop(library);
        let reopened = Library::open(dir.path().into()).unwrap();
        assert_eq!(reopened.load(id).unwrap(), p);
        let broken = dir.path().join("broken.json");
        fs::write(&broken, b"{").unwrap();
        let list = reopened.list().unwrap();
        assert_eq!(list.projects[0].scene_count, 1);
        assert_eq!(list.unreadable, 1);
        reopened.remove(id).unwrap();
        reopened.remove(id).unwrap();
        assert!(reopened.list().unwrap().projects.is_empty());
        assert_eq!(fs::read(broken).unwrap(), b"{");
    }
}
