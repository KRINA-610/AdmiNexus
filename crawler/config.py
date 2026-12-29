
import os
from dotenv import load_dotenv


# Project root directory
BASE_DIR = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)

# Load .env from project root
ENV_PATH = os.path.join(BASE_DIR, ".env")
load_dotenv(ENV_PATH)


# Environment variables
MONGODB_URI = os.environ.get(
    "MONGODB_URI", ""
).strip()

MONGODB_DB_NAME = os.environ.get(
    "MONGODB_DB_NAME", "announcements"
).strip()

MONGODB_COLLECTION_NAME = os.environ.get(
    "MONGODB_COLLECTION_NAME", "announcements"
).strip()

GEMINI_API_KEY = os.environ.get(
    "GEMINI_API_KEY", ""
).strip()

GEMINI_MODEL = os.environ.get(
    "GEMINI_MODEL" , "gemini-3.5-flash-lite"
).strip()


CONFIG = {
    "gemini_api_key": GEMINI_API_KEY,
    "gemini_model": GEMINI_MODEL,

    "mongodb_uri": MONGODB_URI,
    "db_name": MONGODB_DB_NAME,
    "collection_name": MONGODB_COLLECTION_NAME,

    "crawler_delay": int(
        os.environ.get("CRAWLER_DELAY", "5")
    ),

    "page_load_timeout": int(
        os.environ.get("PAGE_LOAD_TIMEOUT", "60")
    ),

    "output_dir": os.path.join(
        BASE_DIR, "crawled_data"
    ),

    "flask_host": os.environ.get(
        "FLASK_HOST", "0.0.0.0"
    ),

    "flask_port": int(
        os.environ.get("PORT", "5000")
    ),

    "flask_debug": os.environ.get(
        "FLASK_DEBUG", "True"
    ).lower() == "true"
}


# Create output directory if it does not exist
os.makedirs(
    CONFIG["output_dir"],
    exist_ok=True
)


# Safe configuration information
print("Environment file found:", os.path.exists(ENV_PATH))
print("MongoDB URI loaded:", bool(MONGODB_URI))
print("MongoDB database:", MONGODB_DB_NAME)
print("Gemini API key loaded:", bool(GEMINI_API_KEY))
print("Gemini model:", GEMINI_MODEL)
