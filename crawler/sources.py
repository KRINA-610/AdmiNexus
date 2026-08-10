# crawler/sources.py
from typing import Dict

class WebsiteSource:
    """Represents a website to crawl for educational announcements."""
    def __init__(self, name: str, url: str):
        self.name = name
        self.url = url
    
    def to_dict(self) -> Dict:
        return {
            "name": self.name,
            "url": self.url
        }
    
    @classmethod
    def from_dict(cls, data: Dict) -> 'WebsiteSource':
        return cls(
            name=data["name"],
            url=data["url"]
        )
