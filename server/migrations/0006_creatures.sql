-- The DM's own creatures (villains, NPC allies): one stat block (JSON, numbers only) per row, per room.
CREATE TABLE IF NOT EXISTS creatures (
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (room_id, id)
);
