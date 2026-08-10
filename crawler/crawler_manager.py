# crawler/crawler_manager.py
from datetime import datetime
from crawler.webcrawler import WebCrawler
from crawler.llm_processor import LLMProcessor
from backend.db_manager import DatabaseManager
from crawler.config import CONFIG

class CrawlerManager:
    """Manages the crawling pipeline."""
    def __init__(self):
        self.crawler = WebCrawler()
        self.processor = LLMProcessor()
        self.db_manager = DatabaseManager()
    
    def run_crawler_pipeline(self):
        # Get sources from the database
        sources = self.db_manager.get_all_sources()
        if not sources:
            print("No sources found. Please add sources before running the crawler.")
            return
        
        for source in sources:
            print(f"Processing source: {source.name}")
            
            # Step 1: Crawl the website
            crawled_data = self.crawler.crawl_website(source)
            if not crawled_data:
                print(f"  - Failed to crawl {source.name}")
                continue
                
            print(f"  - Successfully crawled {source.name}")
            
            # Step 2: Process with LLM
            try:
                processed_data = self.processor.extract_announcements(crawled_data)
                announcements_count = len(processed_data.get("extracted_announcements", []))
                print(f"  - Extracted {announcements_count} announcements")
                
                # Step 3: Save to database
                try:
                    data_id = self.db_manager.save_processed_data(processed_data)
                    print(f"  - Saved data with ID: {data_id}")
                except Exception as e:
                    print(f"Error saving to database: {str(e)}")
                
            except Exception as e:
                print(f"Error processing data for {source.name}: {str(e)}")
    
    def close(self):
        self.crawler.close()
        self.db_manager.close()
