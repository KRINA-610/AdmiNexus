# backend/db_manager.py
from datetime import datetime
from typing import List, Optional, Dict
from pymongo import MongoClient
from bson.objectid import ObjectId
from crawler.sources import WebsiteSource
from crawler.config import CONFIG
import os
import ssl
import json
import re
import uuid

class DatabaseManager:
    """Manages database operations with a restructured college-course schema."""
    def __init__(self):
        # Try to connect to MongoDB, use file-based storage if not available
        try:
            # Configure MongoDB connection options
            mongo_options = {
                'serverSelectionTimeoutMS': 5000
            }
            
            # Use authentication if credentials are provided
            uri = CONFIG["mongodb_uri"]
            
            # Create MongoDB client
            self.client = MongoClient(uri, **mongo_options)
            # Test the connection
            self.client.admin.command('ping')
            self.db = self.client[CONFIG["db_name"]]
            self.using_mongodb = True
            print("Connected to MongoDB successfully")
        except Exception as e:
            print(f"MongoDB connection failed: {str(e)}")
            print("Using file-based storage instead")
            self.using_mongodb = False
            # Ensure data directories exist
            os.makedirs("data/sources", exist_ok=True)
            os.makedirs("data/colleges", exist_ok=True)
            os.makedirs("data/courses", exist_ok=True)
            os.makedirs("data/announcements", exist_ok=True)
            os.makedirs("data/crawled_data", exist_ok=True)
        
        if self.using_mongodb:
            # Initialize collections
            self.sources_collection = self.db["sources"]
            self.colleges_collection = self.db["colleges"] 
            self.courses_collection = self.db["courses"]
            self.announcements_collection = self.db["announcements"]
            self.crawled_data_collection = self.db["crawled_data"]
            
            # Create indexes for better query performance
            self.sources_collection.create_index("name")
            self.sources_collection.create_index("url", unique=True)
            
            # College collection indexes
            self.colleges_collection.create_index("college_id", unique=True)
            self.colleges_collection.create_index("institute_name")
            self.colleges_collection.create_index("location")
            
            # Course collection indexes
            self.courses_collection.create_index("course_id", unique=True)
            self.courses_collection.create_index("college_id")
            self.courses_collection.create_index("category")
            self.courses_collection.create_index("Deadline")
            
            # Announcements collection indexes
            self.announcements_collection.create_index("institution_name")
            self.announcements_collection.create_index("admission_level")
            self.announcements_collection.create_index("program")
            self.announcements_collection.create_index("state")
            self.announcements_collection.create_index([("source_name", 1), ("title", 1)])
            self.announcements_collection.create_index("created_at")
            
            # Crawled data indexes
            self.crawled_data_collection.create_index("source_name")
            self.crawled_data_collection.create_index("crawled_at")
    
    def clear_sources(self) -> None:
        """Clear all sources from the database."""
        if self.using_mongodb:
            self.sources_collection.delete_many({})
        else:
            # Delete all files in the sources directory
            for file in os.listdir("data/sources"):
                if file.endswith(".json"):
                    os.remove(os.path.join("data/sources", file))
    
    def save_source(self, source: WebsiteSource) -> str:
        """Save a source to the database."""
        source_dict = source.to_dict()
        
        if self.using_mongodb:
            existing = self.sources_collection.find_one({"url": source.url})
            if existing:
                self.sources_collection.update_one({"_id": existing["_id"]}, {"$set": source_dict})
                return str(existing["_id"])
            else:
                result = self.sources_collection.insert_one(source_dict)
                return str(result.inserted_id)
        else:
            # File-based storage
            source_id = str(uuid.uuid4())
            source_dict["_id"] = source_id
            with open(f"data/sources/{source_id}.json", "w") as f:
                json.dump(source_dict, f)
            return source_id
    
    def get_all_sources(self) -> List[WebsiteSource]:
        """Get all sources from the database."""
        if self.using_mongodb:
            return [WebsiteSource.from_dict(doc) for doc in self.sources_collection.find()]
        else:
            # File-based storage
            sources = []
            for file in os.listdir("data/sources"):
                if file.endswith(".json"):
                    with open(os.path.join("data/sources", file), "r") as f:
                        source_dict = json.load(f)
                        sources.append(WebsiteSource.from_dict(source_dict))
            return sources
    
    def save_processed_data(self, processed_data: dict) -> str:
        """Save processed data and extracted announcements in the new schema format."""
        # Add timestamp
        timestamp = datetime.now()
        processed_data["timestamp"] = timestamp.isoformat()
        
        # Remove full HTML before saving to keep database size manageable
        data_to_save = processed_data.copy()
        if "full_html" in data_to_save:
            data_to_save["html_size"] = len(data_to_save["full_html"])
            del data_to_save["full_html"]
        
        if self.using_mongodb:
            # Save to MongoDB
            result = self.crawled_data_collection.insert_one(data_to_save)
            crawled_id = result.inserted_id
            
            # First ensure we have the college information saved
            college_id = self._save_college_info(processed_data)
            
            # Save each announcement as a course AND to the announcements collection
            for announcement in processed_data.get("extracted_announcements", []):
                self._save_course(announcement, college_id, processed_data["source_url"], str(crawled_id))
                self._save_announcement(announcement, processed_data["source_name"], processed_data["source_url"], str(crawled_id))
            
            return str(crawled_id)
        else:
            # File-based storage
            data_id = str(uuid.uuid4())
            data_to_save["_id"] = data_id
            
            with open(f"data/crawled_data/{data_id}.json", "w") as f:
                json.dump(data_to_save, f)
            
            # First ensure we have the college information saved
            college_id = self._save_college_info(processed_data)
            
            # Save each announcement as a course AND to the announcements collection
            for announcement in processed_data.get("extracted_announcements", []):
                self._save_course(announcement, college_id, processed_data["source_url"], data_id)
                self._save_announcement(announcement, processed_data["source_name"], processed_data["source_url"], data_id)
            
            return data_id
    
    def _save_college_info(self, processed_data: dict) -> str:
        """Extract and save college information from processed data."""
        # Extract basic college info
        source_name = processed_data.get("source_name", "")
        
        # Generate a consistent college_id based on the institution name
        college_id = re.sub(r'[^a-zA-Z0-9]', '', source_name).upper()[:8]
        if not college_id:
            college_id = f"COLLEGE{str(uuid.uuid4())[:8]}"
        
        # Create college document
        college_doc = {
            "college_id": college_id,
            "institute_name": source_name,
            "location": "Unknown",  # Default value, to be improved by LLM
            "affiliation": "Unknown",  # Default value, to be improved by LLM
            "description": processed_data.get("page_title", ""),
            "website": processed_data.get("source_url", ""),
            "last_updated": datetime.now().isoformat()
        }
        
        # Try to improve location and affiliation from announcements
        announcements = processed_data.get("extracted_announcements", [])
        if announcements:
            # Use the first announcement as a source of additional college information
            first_announcement = announcements[0]
            if "state" in first_announcement and first_announcement["state"]:
                college_doc["location"] = first_announcement["state"]
        
        if self.using_mongodb:
            # Check if college already exists
            existing_college = self.colleges_collection.find_one({"college_id": college_id})
            if existing_college:
                # Update with new information if available
                update_data = {}
                for key in college_doc:
                    if college_doc[key] != "Unknown" and (key not in existing_college or existing_college[key] == "Unknown"):
                        update_data[key] = college_doc[key]
                
                if update_data:
                    self.colleges_collection.update_one(
                        {"_id": existing_college["_id"]},
                        {"$set": update_data}
                    )
                return college_id
            else:
                # Insert new college
                self.colleges_collection.insert_one(college_doc)
                return college_id
        else:
            # File-based storage
            college_file = f"data/colleges/{college_id}.json"
            if os.path.exists(college_file):
                # Update existing college
                with open(college_file, "r") as f:
                    existing_college = json.load(f)
                
                # Update with new information if available
                for key in college_doc:
                    if college_doc[key] != "Unknown" and (key not in existing_college or existing_college[key] == "Unknown"):
                        existing_college[key] = college_doc[key]
                
                with open(college_file, "w") as f:
                    json.dump(existing_college, f)
            else:
                # Create new college
                with open(college_file, "w") as f:
                    json.dump(college_doc, f)
            
            return college_id
    
    def _save_course(self, announcement: dict, college_id: str, 
                    source_url: str, crawled_id: str) -> str:
        """Save course information from an announcement."""
        # Generate a unique course ID
        program = announcement.get("program", "Unknown Program")
        course_id = f"{college_id}_{re.sub(r'[^a-zA-Z0-9]', '', program)[:10]}_{str(uuid.uuid4())[:6]}"
        
        # Extract start and end dates
        admission_schedule = announcement.get("admission_schedule", {})
        if isinstance(admission_schedule, str):
            admission_schedule = {}
        
        # Format the course document
        course_doc = {
            "course_id": course_id,
            "college_id": college_id,
            "course_name": program,
            "category": announcement.get("admission_level", "UG"),
            "sub_category": program,
            "Deadline": admission_schedule.get("application_end_date"),
            "Link": announcement.get("form_submission_url", source_url),
            "Fee": f"INR {announcement.get('form_fee', 0)}",
            "Duration": "Unknown",  # Default value
            "Seats": 0,  # Default value
            "eligibility_criteria": announcement.get("eligibility_criteria", ""),
            "payment_modes": announcement.get("payment_modes", []),
            "admission_type": announcement.get("admission_type", ""),
            "application_start_date": admission_schedule.get("application_start_date"),
            "exam_date": admission_schedule.get("exam_date"),
            "last_updated": datetime.now().isoformat()
        }
        
        if self.using_mongodb:
            # Search for existing similar course
            query = {
                "college_id": college_id,
                "course_name": program
            }
            
            existing_course = self.courses_collection.find_one(query)
            if existing_course:
                # Update existing
                self.courses_collection.update_one(
                    {"_id": existing_course["_id"]},
                    {"$set": course_doc}
                )
                return existing_course["course_id"]
            else:
                # Insert new
                try:
                    self.courses_collection.insert_one(course_doc)
                    return course_id
                except Exception as e:
                    print(f"Error saving course: {str(e)}")
                    # Make course_id more unique to avoid collisions
                    course_doc["course_id"] = f"{course_id}_{datetime.now().isoformat()}"
                    self.courses_collection.insert_one(course_doc)
                    return course_doc["course_id"]
        else:
            # File-based storage
            course_file = f"data/courses/{course_id}.json"
            with open(course_file, "w") as f:
                json.dump(course_doc, f)
            return course_id
    
    def get_colleges(self, limit: int = 50) -> List[dict]:
        """Get all colleges with optional limit."""
        if self.using_mongodb:
            return list(self.colleges_collection.find().limit(limit))
        else:
            # File-based storage
            colleges = []
            for file in os.listdir("data/colleges"):
                if file.endswith(".json"):
                    with open(os.path.join("data/colleges", file), "r") as f:
                        colleges.append(json.load(f))
            return colleges[:limit]
    
    def get_courses_by_college(self, college_id: str) -> List[dict]:
        """Get all courses for a specific college."""
        if self.using_mongodb:
            return list(self.courses_collection.find({"college_id": college_id}))
        else:
            # File-based storage
            courses = []
            for file in os.listdir("data/courses"):
                if file.endswith(".json"):
                    with open(os.path.join("data/courses", file), "r") as f:
                        course = json.load(f)
                        if course.get("college_id") == college_id:
                            courses.append(course)
            return courses
    
    def get_courses_by_category(self, category: str) -> List[dict]:
        """Get all courses for a specific category (e.g., 'BTech', 'MBA')."""
        if self.using_mongodb:
            return list(self.courses_collection.find({"category": category}))
        else:
            # File-based storage
            courses = []
            for file in os.listdir("data/courses"):
                if file.endswith(".json"):
                    with open(os.path.join("data/courses", file), "r") as f:
                        course = json.load(f)
                        if course.get("category") == category:
                            courses.append(course)
            return courses
    
    def get_recent_courses(self, limit: int = 50) -> List[dict]:
        """Get the most recently updated courses."""
        if self.using_mongodb:
            return list(self.courses_collection.find().sort("last_updated", -1).limit(limit))
        else:
            # File-based storage
            courses = []
            for file in os.listdir("data/courses"):
                if file.endswith(".json"):
                    with open(os.path.join("data/courses", file), "r") as f:
                        courses.append(json.load(f))
            # Sort by last_updated
            courses.sort(key=lambda x: x.get("last_updated", ""), reverse=True)
            return courses[:limit]
    
    def get_crawled_data(self, crawled_id: str) -> Optional[dict]:
        """Get crawled data by ID."""
        if self.using_mongodb:
            try:
                return self.crawled_data_collection.find_one({"_id": ObjectId(crawled_id)})
            except:
                return None
        else:
            # File-based storage
            try:
                with open(f"data/crawled_data/{crawled_id}.json", "r") as f:
                    return json.load(f)
            except (FileNotFoundError, json.JSONDecodeError):
                return None
    
    def _save_announcement(self, announcement: dict, source_name: str, 
                          source_url: str, crawled_id: str) -> str:
        """Save an individual announcement to the announcements collection."""
        # Create properly formatted document - prioritize using fields from LLM output
        formatted_announcement = {
            "institution_name": announcement.get("institution_name", source_name),
            "state": announcement.get("state", ""),
            "program": announcement.get("program", "Various Programs"),
            "admission_level": announcement.get("admission_level", "UG"),
            "admission_type": announcement.get("admission_type", "Entrance-based"),
            "data_source_url": announcement.get("data_source_url", source_url),
            "admission_schedule": announcement.get("admission_schedule", {}),
            "eligibility_criteria": announcement.get("eligibility_criteria", ""),
            "form_fee": announcement.get("form_fee", 0),
            "payment_modes": announcement.get("payment_modes", ["Online Payment"]),
            "form_submission_url": announcement.get("form_submission_url", source_url),
            "last_updated": datetime.now().isoformat() + ".000Z",
            "created_at": datetime.now().isoformat(),
            "source_name": source_name
        }
        
        # Process additional fields that might come from the new format
        if "duration" in announcement:
            formatted_announcement["duration"] = announcement["duration"]
        if "seats" in announcement:
            formatted_announcement["seats"] = announcement["seats"]
        
        # If admission_schedule is a string instead of an object, convert it
        if isinstance(formatted_announcement["admission_schedule"], str):
            formatted_announcement["admission_schedule"] = {
                "application_start_date": None,
                "application_end_date": None,
                "exam_date": None
            }
        
        # Ensure admission_schedule is a complete object
        if not isinstance(formatted_announcement["admission_schedule"], dict):
            formatted_announcement["admission_schedule"] = {}
            
        # Ensure required fields exist in admission_schedule
        if "application_start_date" not in formatted_announcement["admission_schedule"]:
            formatted_announcement["admission_schedule"]["application_start_date"] = None
        if "application_end_date" not in formatted_announcement["admission_schedule"]:
            formatted_announcement["admission_schedule"]["application_end_date"] = None
        if "exam_date" not in formatted_announcement["admission_schedule"]:
            formatted_announcement["admission_schedule"]["exam_date"] = None
        
        # Convert form_fee to integer if it's a string
        if isinstance(formatted_announcement["form_fee"], str):
            try:
                formatted_announcement["form_fee"] = int(formatted_announcement["form_fee"].replace(',', ''))
            except:
                formatted_announcement["form_fee"] = 0
        
        # Ensure payment_modes is a list
        if not isinstance(formatted_announcement["payment_modes"], list):
            if isinstance(formatted_announcement["payment_modes"], str):
                formatted_announcement["payment_modes"] = [formatted_announcement["payment_modes"]]
            else:
                formatted_announcement["payment_modes"] = ["Online Payment"]
        
        if self.using_mongodb:
            # Check if a similar announcement already exists
            query = {
                "institution_name": formatted_announcement["institution_name"],
                "program": formatted_announcement["program"]
            }
            
            existing = self.announcements_collection.find_one(query)
            if existing:
                # Update existing
                self.announcements_collection.update_one(
                    {"_id": existing["_id"]},
                    {"$set": formatted_announcement}
                )
                return str(existing["_id"])
            else:
                # Insert new
                try:
                    result = self.announcements_collection.insert_one(formatted_announcement)
                    return str(result.inserted_id)
                except Exception as e:
                    print(f"Error saving announcement: {str(e)}")
                    formatted_announcement["institution_name"] = f"{formatted_announcement['institution_name']} - {datetime.now().isoformat()}"
                    result = self.announcements_collection.insert_one(formatted_announcement)
                    return str(result.inserted_id)
        else:
            # File-based storage
            os.makedirs("data/announcements", exist_ok=True)  # Ensure directory exists
            announcement_id = str(uuid.uuid4())
            formatted_announcement["_id"] = announcement_id
            
            with open(f"data/announcements/{announcement_id}.json", "w") as f:
                json.dump(formatted_announcement, f)
            
            return announcement_id
            
    def get_announcements_by_source(self, source_name: str) -> List[dict]:
        """Get all announcements for a specific source."""
        if self.using_mongodb:
            return list(self.announcements_collection.find({"source_name": source_name}))
        else:
            # File-based storage
            announcements = []
            if not os.path.exists("data/announcements"):
                return announcements
                
            for file in os.listdir("data/announcements"):
                if file.endswith(".json"):
                    with open(os.path.join("data/announcements", file), "r") as f:
                        announcement = json.load(f)
                        if announcement.get("source_name") == source_name:
                            announcements.append(announcement)
            return announcements
    
    def get_recent_announcements(self, limit: int = 50) -> List[dict]:
        """Get the most recent announcements across all sources."""
        if self.using_mongodb:
            return list(self.announcements_collection.find().sort("created_at", -1).limit(limit))
        else:
            # File-based storage
            announcements = []
            if not os.path.exists("data/announcements"):
                return announcements
                
            for file in os.listdir("data/announcements"):
                if file.endswith(".json"):
                    with open(os.path.join("data/announcements", file), "r") as f:
                        announcements.append(json.load(f))
            # Sort by created_at
            announcements.sort(key=lambda x: x.get("created_at", ""), reverse=True)
            return announcements[:limit]
    
    def close(self):
        """Close database connections."""
        if self.using_mongodb:
            self.client.close()
