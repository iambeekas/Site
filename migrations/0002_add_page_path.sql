-- Add page context to aggregate analytics without retaining visitor-level data.
-- Existing rows are retained as legacy events with an empty page path.
ALTER TABLE daily_tool_metrics RENAME TO daily_tool_metrics_old;

CREATE TABLE daily_tool_metrics (
  day TEXT NOT NULL,
  page_path TEXT NOT NULL DEFAULT '',
  tool_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  device_type TEXT NOT NULL DEFAULT 'unknown',
  file_size_bucket TEXT NOT NULL DEFAULT 'unknown',
  event_count INTEGER NOT NULL DEFAULT 0,
  duration_ms_total INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (day, page_path, tool_id, event_type, device_type, file_size_bucket)
);

INSERT INTO daily_tool_metrics
  (day,page_path,tool_id,event_type,device_type,file_size_bucket,event_count,duration_ms_total,updated_at)
SELECT day,'',tool_id,event_type,device_type,file_size_bucket,event_count,duration_ms_total,updated_at
FROM daily_tool_metrics_old;

DROP TABLE daily_tool_metrics_old;

CREATE INDEX idx_daily_tool_metrics_day ON daily_tool_metrics(day);
CREATE INDEX idx_daily_tool_metrics_tool_day ON daily_tool_metrics(tool_id, day);
CREATE INDEX idx_daily_tool_metrics_page_day ON daily_tool_metrics(page_path, day);
