
from pymongo import MongoClient
from pymongo.server_api import ServerApi
from crawler.config import CONFIG

# MongoDB Configuration
url = CONFIG["mongodb_uri"]
db_name = CONFIG["db_name"]
collection_name = CONFIG["collection_name"]

# Check connection
if not url:
    raise ValueError("MONGODB_URI is missing. Check your .env file.")

client = MongoClient(
    url,
    server_api=ServerApi("1"),
    serverSelectionTimeoutMS=10000
)

try:
    client.admin.command("ping")
    print("Successfully connected to MongoDB Atlas!")
except Exception as e:
    print("MongoDB connection failed:", e)
    raise
