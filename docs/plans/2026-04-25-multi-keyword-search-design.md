# Multi-Keyword Search Design

## Overview
Enhance the search bar functionality to support multiple keywords separated by spaces. The search will act as an "AND" operator across multiple manga attributes (title, artist, tags).

## Requirements
- Split the search query string by spaces into an array of keywords.
- Each keyword must be found somewhere in the manga's metadata for it to be a match (AND logic).
- A keyword can match against the `title`, `artist`, or any element in the `tags` array (Cross-attribute matching).
- Search remains case-insensitive.

## Implementation Plan

1. **Update `LibraryPage.tsx` Filtering Logic**
   - Locate the `filteredManga` `useMemo` block.
   - Change the `searchQuery` filtering from a simple `.includes(query)` to:
     ```javascript
     const keywords = searchQuery.toLowerCase().trim().split(/\s+/)
     result = result.filter(m => {
       const title = m.title.toLowerCase()
       const artist = m.artist ? m.artist.toLowerCase() : ''
       const tags = m.tags.map(t => t.toLowerCase())
       
       return keywords.every(keyword => 
         title.includes(keyword) || 
         artist.includes(keyword) || 
         tags.some(tag => tag.includes(keyword))
       )
     })
     ```
   - This ensures that if a user types "girl swimsuit", the manga MUST have both "girl" and "swimsuit" (in any of the searchable fields) to appear in the results.