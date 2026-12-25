CREATE TABLE folders(id INTEGER PRIMARY KEY, name TEXT NOT NULL, parent_id INTEGER REFERENCES folders(id), UNIQUE(parent_id,name));
INSERT INTO folders VALUES(0,'/',NULL);
CREATE TABLE memos(id INTEGER PRIMARY KEY,title TEXT NOT NULL,text TEXT NOT NULL,context TEXT NOT NULL,urls TEXT NOT NULL,folder_id INTEGER NOT NULL REFERENCES folders(id),created_at TEXT NOT NULL,updated_at TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,search_text TEXT NOT NULL);
CREATE INDEX by_folder ON memos(folder_id,updated_at,id);
CREATE INDEX by_date ON memos(updated_at,id);
