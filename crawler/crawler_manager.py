
from crawler.webcrawler import WebCrawler
from crawler.llm_processor import LLMProcessor
from backend.db_manager import DatabaseManager


class CrawlerManager:

    def __init__(self):
        self.crawler = WebCrawler()
        self.processor = LLMProcessor()
        self.db_manager = DatabaseManager()

    def run_crawler_pipeline(self):

        results = {
            "total_sources": 0,
            "successful": 0,
            "failed": 0,
            "saved": 0,
            "errors": []
        }

        try:
            sources = self.db_manager.get_all_sources()

            if not sources:
                message = (
                    "No sources found. "
                    "Please add website sources first."
                )
                print(message)
                results["errors"].append(message)
                return results

            results["total_sources"] = len(sources)

            for source in sources:

                source_name = getattr(
                    source, "name", "Unknown"
                )

                print(f"\nProcessing source: {source_name}")

                try:
                    # Step 1: Crawl website
                    crawled_data = self.crawler.crawl_website(
                        source
                    )

                    if not crawled_data:
                        results["failed"] += 1
                        results["errors"].append(
                            f"Crawling failed: {source_name}"
                        )
                        continue

                    print("Website crawled successfully.")

                    # Step 2: Extract data
                    processed_data = (
                        self.processor.extract_announcements(
                            crawled_data
                        )
                    )

                    if not processed_data:
                        results["failed"] += 1
                        results["errors"].append(
                            f"Extraction returned no data: {source_name}"
                        )
                        continue

                    if processed_data.get("status") != "success":
                        results["failed"] += 1
                        error = processed_data.get(
                            "error", "Unknown extraction error"
                        )

                        results["errors"].append(
                            f"{source_name}: {error}"
                        )

                        print(
                            f"Extraction failed: {error}"
                        )
                        continue

                    courses = processed_data.get(
                        "extracted_announcements", []
                    )

                    college_info = processed_data.get(
                        "college_info", {}
                    )

                    if not isinstance(courses, list):
                        courses = []

                    if not isinstance(college_info, dict):
                        college_info = {}

                    # Do not save empty or fabricated records.
                    if not college_info and not courses:
                        results["failed"] += 1
                        results["errors"].append(
                            f"No valid data extracted: {source_name}"
                        )
                        continue

                    # Step 3: Save extracted data
                    data_id = self.db_manager.save_processed_data(
                        processed_data
                    )

                    if data_id:
                        results["saved"] += 1
                        results["successful"] += 1

                        print(
                            f"Data saved successfully. ID: {data_id}"
                        )
                        print(
                            f"Courses extracted: {len(courses)}"
                        )
                    else:
                        results["failed"] += 1
                        results["errors"].append(
                            f"Database save failed: {source_name}"
                        )

                except Exception as error:
                    results["failed"] += 1
                    results["errors"].append(
                        f"{source_name}: {str(error)}"
                    )

                    print(
                        f"Error processing {source_name}: {error}"
                    )

        except Exception as error:
            results["errors"].append(str(error))
            print(f"Crawler pipeline error: {error}")

        finally:
            print("\nCrawler pipeline completed.")
            print(results)

        return results

    def close(self):

        try:
            if self.crawler:
                self.crawler.close()
        except Exception as error:
            print(f"Error closing crawler: {error}")

        try:
            if self.db_manager:
                self.db_manager.close()
        except Exception as error:
            print(f"Error closing database: {error}")
