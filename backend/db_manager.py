
import re
import hashlib
from datetime import datetime, timezone

from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.errors import PyMongoError

from crawler.config import CONFIG
from crawler.sources import WebsiteSource


class DatabaseManager:

    def __init__(self):
        self.client = None
        self.db = None
        self.using_mongodb = False

        self.sources_collection = None
        self.colleges_collection = None
        self.courses_collection = None
        self.announcements_collection = None
        self.crawled_data_collection = None

        self._connect()

    def _connect(self):
        uri = CONFIG.get("mongodb_uri", "").strip()

        if not uri:
            print("MongoDB URI is missing.")
            return

        try:
            self.client = MongoClient(
                uri,
                serverSelectionTimeoutMS=5000
            )

            self.client.admin.command("ping")

            self.db = self.client[CONFIG["db_name"]]

            self.sources_collection = self.db["sources"]
            self.colleges_collection = self.db["colleges"]
            self.courses_collection = self.db["courses"]
            self.announcements_collection = self.db["announcements"]
            self.crawled_data_collection = self.db["crawled_data"]

            self._create_indexes()

            self.using_mongodb = True

            print("Connected to MongoDB successfully.")

        except Exception as error:
            self.using_mongodb = False
            print(f"MongoDB connection failed: {error}")

    def _create_indexes(self):
        try:
            self.sources_collection.create_index(
                [("url", ASCENDING)],
                unique=True
            )

            self.colleges_collection.create_index(
                [("college_id", ASCENDING)],
                unique=True
            )

            self.courses_collection.create_index(
                [
                    ("college_id", ASCENDING),
                    ("course_name", ASCENDING)
                ],
                unique=True
            )

            self.announcements_collection.create_index(
                [
                    ("institution_name", ASCENDING),
                    ("program", ASCENDING)
                ],
                unique=True
            )

            self.crawled_data_collection.create_index(
                [("source_url", ASCENDING)]
            )

        except PyMongoError as error:
            print(f"Index creation warning: {error}")

    def _require_database(self):
        if not self.using_mongodb:
            raise RuntimeError("MongoDB is not connected.")

    def _make_id(self, value):
        clean_value = str(value or "unknown").strip().lower()

        return hashlib.sha256(
            clean_value.encode("utf-8")
        ).hexdigest()[:16]

    def _safe_number(self, value):
        if value is None or value == "":
            return None

        if isinstance(value, (int, float)):
            return value

        try:
            cleaned = re.sub(
                r"[^\d.]",
                "",
                str(value).replace(",", "")
            )

            return float(cleaned) if cleaned else None

        except (ValueError, TypeError):
            return None

    def _clean(self, value, default=""):
        if value is None:
            return default

        return str(value).strip()

    # --------------------------------------------------
    # SOURCES
    # --------------------------------------------------

    def save_source(self, source):
        self._require_database()

        source_data = source.to_dict()

        name = self._clean(source_data.get("name"))
        url = self._clean(source_data.get("url"))

        if not name or not url:
            raise ValueError("Source name and URL are required.")

        if not url.startswith(("http://", "https://")):
            raise ValueError("Source URL must start with http:// or https://")

        result = self.sources_collection.update_one(
            {"url": url},
            {
                "$set": {
                    "name": name,
                    "url": url,
                    "updated_at": datetime.now(timezone.utc)
                },
                "$setOnInsert": {
                    "created_at": datetime.now(timezone.utc)
                }
            },
            upsert=True
        )

        if result.upserted_id:
            return str(result.upserted_id)

        existing = self.sources_collection.find_one(
            {"url": url},
            {"_id": 1}
        )

        return str(existing["_id"]) if existing else None

    def get_all_sources(self):
        if not self.using_mongodb:
            return []

        try:
            documents = self.sources_collection.find().sort(
                "created_at", ASCENDING
            )

            return [
                WebsiteSource.from_dict({
                    "name": item.get("name", ""),
                    "url": item.get("url", "")
                })
                for item in documents
            ]

        except PyMongoError as error:
            print(f"Error fetching sources: {error}")
            return []

    def clear_sources(self):
        self._require_database()
        return self.sources_collection.delete_many({}).deleted_count

    # --------------------------------------------------
    # SAVE PROCESSED DATA
    # --------------------------------------------------

    def save_processed_data(self, processed_data):
        self._require_database()

        if not isinstance(processed_data, dict):
            raise ValueError("Invalid processed data.")

        if processed_data.get("status") != "success":
            raise ValueError("Cannot save failed extraction.")

        source_name = self._clean(
            processed_data.get("source_name")
        )

        source_url = self._clean(
            processed_data.get("source_url")
        )

        if not source_name or not source_url:
            raise ValueError("Source name or URL is missing.")

        college_info = processed_data.get(
            "college_info", {}
        )

        courses = processed_data.get(
            "extracted_announcements", []
        )

        if not isinstance(college_info, dict):
            college_info = {}

        if not isinstance(courses, list):
            courses = []

        # Save crawl metadata without storing full HTML.
        crawl_document = {
            "source_name": source_name,
            "source_url": source_url,
            "page_title": processed_data.get("page_title", ""),
            "crawled_at": processed_data.get("crawled_at"),
            "processed_at": datetime.now(timezone.utc)
        }

        self.crawled_data_collection.update_one(
            {"source_url": source_url},
            {"$set": crawl_document},
            upsert=True
        )

        college_id = self._save_college_info(
            college_info,
            source_name,
            source_url
        )

        saved_courses = 0

        for course in courses:
            if not isinstance(course, dict):
                continue

            course_name = self._clean(
                course.get("course_name")
            )

            if not course_name:
                continue

            self._save_course(
                course,
                college_id,
                source_name,
                source_url
            )

            self._save_announcement(
                course,
                source_name,
                source_url
            )

            saved_courses += 1

        print(
            f"Saved college: {source_name}, "
            f"courses processed: {saved_courses}"
        )

        return college_id

    # --------------------------------------------------
    # COLLEGE INFORMATION
    # --------------------------------------------------

 
    def _save_college_info(
        self,
        college_info,
        source_name,
        source_url
    ):
        name = self._clean(
            college_info.get("name"),
            source_name
        )

        college_id = self._make_id(source_url)

        now = datetime.now(timezone.utc)

        fields = [
            "location",
            "city",
            "state",
            "affiliation",
            "description",
            "website",
            "established",
            "accreditation",
            "ranking",
            "nirf_ranking",
            "awards",
            "annual_fees",
            "scholarship_available",
            "scholarship_details",
            "avg_placement_package",
            "campus_size",
            "hostel_available",
            "hostel_details",
            "library",
            "library_details",
            "sports_facility",
            "sports_details",
            "computer_labs",
            "computer_labs_details",
            "wifi_campus",
            "wifi_details",
            "student_faculty_ratio",
            "acceptance_rate",
            "admission_process",
            "entrance_exams"
        ]

        college_document = {
            "college_id": college_id,
            "institute_name": name,
            "name": name,
            "source_url": source_url,
            "updated_at": now
        }

        for field in fields:
            value = college_info.get(field)

            # Do not overwrite existing information with empty values.
            if value is None or value == "":
                continue

            if isinstance(value, str):
                value = value.strip()

                if not value:
                    continue

            college_document[field] = value

        college_document.setdefault("website", source_url)

        self.colleges_collection.update_one(
            {"college_id": college_id},
            {
                "$set": college_document,
                "$setOnInsert": {
                    "created_at": now,
                    "categories": [],
                    "rating": 0
                }
            },
            upsert=True
        )

        return college_id


    # --------------------------------------------------
    # COURSE INFORMATION


   
    def _save_course(
        self,
        course,
        college_id,
        institution_name,
        source_url
    ):
        course_name = self._clean(course.get("course_name"))

        if not course_name:
            return None

        # Generate a unique ID for every college course
        course_id = hashlib.md5(
            f"{college_id}:{course_name.casefold()}".encode("utf-8")
        ).hexdigest()

        payment_modes = course.get("payment_modes", [])
        if not isinstance(payment_modes, list):
            payment_modes = []

        now = datetime.now(timezone.utc)

        course_document = {
            "course_id": course_id,
            "college_id": college_id,
            "institution_name": institution_name,
            "course_name": course_name,
            "category": self._clean(course.get("category")),
            "sub_category": self._clean(course.get("sub_category")),
            "description": self._clean(course.get("description")),
            "duration": self._clean(course.get("duration")),
            "seats": self._safe_number(course.get("seats")),
            "fee": self._safe_number(course.get("fee")),
            "eligibility": self._clean(course.get("eligibility")),
            "admission_type": self._clean(course.get("admission_type")),
            "application_start_date": self._clean(
                course.get("application_start_date")
            ),
            "application_end_date": self._clean(
                course.get("application_end_date")
            ),
            "announcement_date": self._clean(
                course.get("announcement_date")
            ),
            "payment_modes": [
                self._clean(mode)
                for mode in payment_modes
                if self._clean(mode)
            ],
            "link": self._clean(course.get("link"), source_url),
            "source_url": source_url,
            "updated_at": now
        }

        self.courses_collection.update_one(
            {
                "college_id": college_id,
                "course_name": course_name
            },
            {
                "$set": course_document,
                "$setOnInsert": {
                    "created_at": now
                }
            },
            upsert=True
        )

        return course_id

    # --------------------------------------------------




    # --------------------------------------------------
    # ANNOUNCEMENTS
    # --------------------------------------------------

    def _save_announcement(
        self,
        course,
        institution_name,
        source_url
    ):
        program = self._clean(
            course.get("course_name")
        )

        if not program:
            return None

        announcement = {
            "institution_name": institution_name,
            "program": program,
            "title": program,
            "content": self._clean(
                course.get("description")
            ),
            "category": self._clean(
                course.get("category")
            ),
            "fee": self._safe_number(
                course.get("fee")
            ),
            "duration": self._clean(
                course.get("duration")
            ),
            "eligibility": self._clean(
                course.get("eligibility")
            ),
            "link": self._clean(
                course.get("link"),
                source_url
            ),
            "source_url": source_url,
            "updated_at": datetime.now(timezone.utc)
        }

        self.announcements_collection.update_one(
            {
                "institution_name": institution_name,
                "program": program
            },
            {
                "$set": announcement,
                "$setOnInsert": {
                    "created_at": datetime.now(timezone.utc)
                }
            },
            upsert=True
        )

        return program

    # --------------------------------------------------
    # GET COLLEGES
    # --------------------------------------------------

    def get_colleges(self, limit=None):
        if not self.using_mongodb:
            return []

        try:
            cursor = self.colleges_collection.find().sort(
                "institute_name", ASCENDING
            )

            if limit:
                cursor = cursor.limit(int(limit))

            return list(cursor)

        except PyMongoError as error:
            print(f"Error fetching colleges: {error}")
            return []

    # --------------------------------------------------
    # GET COURSES
    # --------------------------------------------------

    def get_courses_by_college(self, college_id):
        if not self.using_mongodb:
            return []

        try:
            return list(
                self.courses_collection.find(
                    {"college_id": college_id}
                ).sort("course_name", ASCENDING)
            )

        except PyMongoError as error:
            print(f"Error fetching college courses: {error}")
            return []

    def get_courses_by_category(self, category):
        if not self.using_mongodb:
            return []

        try:
            return list(
                self.courses_collection.find({
                    "category": {
                        "$regex": re.escape(str(category)),
                        "$options": "i"
                    }
                })
            )

        except PyMongoError as error:
            print(f"Error fetching courses by category: {error}")
            return []

    def get_recent_courses(self, limit=20):
        if not self.using_mongodb:
            return []

        try:
            return list(
                self.courses_collection.find().sort(
                    "updated_at", DESCENDING
                ).limit(int(limit))
            )

        except PyMongoError as error:
            print(f"Error fetching recent courses: {error}")
            return []

    # --------------------------------------------------
    # CRAWLED DATA
    # --------------------------------------------------

    def get_crawled_data(self, limit=20):
        if not self.using_mongodb:
            return []

        try:
            return list(
                self.crawled_data_collection.find().sort(
                    "processed_at", DESCENDING
                ).limit(int(limit))
            )

        except PyMongoError as error:
            print(f"Error fetching crawled data: {error}")
            return []

    # --------------------------------------------------
    # CLOSE CONNECTION
    # --------------------------------------------------

    def close(self):
        if self.client:
            try:
                self.client.close()
                print("MongoDB connection closed.")
            except Exception as error:
                print(f"Error closing MongoDB: {error}")
            finally:
                self.client = None
                self.using_mongodb = False
