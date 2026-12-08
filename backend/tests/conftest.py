import os

# Tests must always use the in-memory repository, never a real table.
os.environ.pop("TABLE_NAME", None)
