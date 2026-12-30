import os

# Tests must always use in-memory storage, never a real bucket.
os.environ.pop("BUCKET_NAME", None)
