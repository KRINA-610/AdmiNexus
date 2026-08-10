# # from pymongo import MongoClient
# # import json
# #
# # # Connect to MongoDB
# # client = MongoClient("mongodb://localhost:27017/")  # Update with your MongoDB URI if needed
# #
# # # Select the database and collection
# # db = client["admission"]  # Replace with your database name
# # collection = db["details"]  # Replace with your collection name
# #
# # # Fetch JSON data from MongoDB
# # documents = collection.find()  # Fetch all documents
# #
# # # Read and display JSON data
# # for doc in documents:
# #     print(json.dumps(doc, indent=4, default=str))  # Convert BSON to JSON with string formatting
#
from xml.etree.ElementTree import indent

from pymongo import MongoClient
import json
from bson import json_util
import db_config
class MongoDBHandler:
    def __init__(self, uri=db_config.url, db_name=db_config.db_name, collection_name=db_config.collection_name):
        """Initialize MongoDB connection."""
        self.client = MongoClient(uri)
        self.db = self.client[db_name]
        self.collection = self.db[collection_name]

    def fetch_all(self):
        """Fetch all documents from the collection."""
        documents = self.collection.find()
        return [json.loads(json_util.dumps(doc)) for doc in documents]

    def fetch_one(self, query):
        """Fetch a single document based on a query."""
        document = self.collection.find_one(query)
        return json.loads(json_util.dumps(document)) if document else None

    def insert_data(self, data):
        """Insert a single document into the collection."""
        result = self.collection.insert_one(data)
        return str(result.inserted_id)

    def insert_many(self, data_list):
        """Insert multiple documents into the collection."""
        result = self.collection.insert_many(data_list)
        return [str(id) for id in result.inserted_ids]

    def update_data(self, query, new_values):
        """Update a document in the collection."""
        result = self.collection.update_one(query, {"$set": new_values})
        return result.modified_count

    def delete_data(self, query):
        """Delete a document from the collection."""
        result = self.collection.delete_one(query)
        return result.deleted_count

    def close_connection(self):
        """Close the MongoDB connection."""
        self.client.close()


#
# db_connection=MongoDBHandler();
# data=db_connection.fetch_all();
# print(json.dumps(data,indent=5))
