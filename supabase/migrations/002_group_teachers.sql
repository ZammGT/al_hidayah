CREATE TABLE IF NOT EXISTS group_teachers (
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, teacher_id)
);

INSERT INTO group_teachers (group_id, teacher_id)
SELECT id, teacher_id
FROM groups
WHERE teacher_id IS NOT NULL
ON CONFLICT (group_id, teacher_id) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_group_teachers_teacher ON group_teachers(teacher_id);
