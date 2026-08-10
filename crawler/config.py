# crawler/config.py
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# MongoDB Configuration - get from environment variables
MONGODB_URI = os.environ.get("MONGODB_URI", "")
MONGODB_DB_NAME = os.environ.get("MONGODB_DB_NAME", "announcements")
MONGODB_COLLECTION_NAME = os.environ.get("MONGODB_COLLECTION_NAME", "announcements")

CONFIG = {
    # Gemini API settings
    "gemini_api_key": os.environ.get("GEMINI_API_KEY", ""),
    "gemini_model": "gemini-2.0-flash",
    
    # MongoDB settings
    "mongodb_uri": MONGODB_URI,
    "db_name": MONGODB_DB_NAME,
    
    # Crawler settings
    "crawler_delay": 5,  # seconds to wait after page load
    "page_load_timeout": 60,  # seconds to wait for page to load
    "output_dir": "crawled_data",
    
    # Flask API settings
    "flask_host": "0.0.0.0",
    "flask_port": int(os.environ.get("PORT", 5000)),
    "flask_debug": os.environ.get("FLASK_DEBUG", "True").lower() == "true",
}