from crawler.crawler_manager import CrawlerManager
from crawler.sources import WebsiteSource
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

if __name__ == "__main__":
    manager = CrawlerManager()
    
    # Clear all existing sources first to prevent duplicates
    manager.db_manager.clear_sources()
    
    # Current active source
    iiith_source = WebsiteSource(
        name="IIIT Hyderabad",
        url="https://ugadmissions.iiit.ac.in/ugee2025/"
    )
    manager.db_manager.save_source(iiith_source)
    
    vit_source = WebsiteSource(
        name="VIT Vellore",
        url="https://viteee.vit.ac.in/"
    )
    manager.db_manager.save_source(vit_source)
    
    parul_source = WebsiteSource(
        name="Parul University",
        url="https://paruluniversity.ac.in/course/computer-science-and-engineering"
    )
    manager.db_manager.save_source(parul_source)
    
    nirma_source = WebsiteSource(
        name="Nirma University",
        url="https://technology.nirmauni.ac.in/admission-aid/under-graduate/b-tech/"
    )
    manager.db_manager.save_source(nirma_source)
    
    # Run the crawler
    manager.run_crawler_pipeline()
    manager.close()