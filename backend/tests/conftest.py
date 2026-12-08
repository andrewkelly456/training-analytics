import os

# Tests must always use in-memory storage, never a real table or bucket.
os.environ.pop("TABLE_NAME", None)
os.environ.pop("BUCKET_NAME", None)
