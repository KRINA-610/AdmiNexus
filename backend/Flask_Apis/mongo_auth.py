from pymongo import MongoClient
import json
from bson import json_util
import db_config
class MongoAuthHandler:
    def __init__(self, uri=db_config.url, db_name=db_config.auth_db, collection_name=db_config.auth_collection):
        """Initialize MongoDB connection."""
        self.client = MongoClient(uri)
        self.db = self.client[db_name]
        self.collection = self.db[collection_name]

    def find_one(self, query):
        """Fetch a single document based on a query."""
        document = self.collection.find_one(query)
        return json.loads(json_util.dumps(document)) if document else None

    def insert_one(self, data):
        """Insert a single document into the collection."""
        result = self.collection.insert_one(data)
        return str(result.inserted_id)

    def close_connection(self):
        """Close the MongoDB connection."""
        self.client.close()
