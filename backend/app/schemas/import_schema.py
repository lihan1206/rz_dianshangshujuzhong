from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ImportJobItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    data_type: str
    source_name: str
    clean_notes: str
    row_count: int
    ok_count: int
    state: str
    created_at: datetime

