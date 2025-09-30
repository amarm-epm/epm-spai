import { useState, useEffect, useRef } from 'react'
import { tagsAPI, ApiTag } from '@/api/tags'

export interface TagInputProps {
  selectedTags: string[]
  onChange: (tags: string[]) => void
  placeholder?: string
}

export function TagInput({ selectedTags, onChange, placeholder = 'Add tags...' }: TagInputProps) {
  const [inputValue, setInputValue] = useState('')
  const [suggestions, setSuggestions] = useState<ApiTag[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [allTags, setAllTags] = useState<ApiTag[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  // Load all tags on mount
  useEffect(() => {
    loadTags()
  }, [])

  const loadTags = async () => {
    try {
      const tags = await tagsAPI.getTags()
      setAllTags(tags)
    } catch (err) {
      console.error('Failed to load tags:', err)
    }
  }

  // Filter suggestions based on input
  useEffect(() => {
    if (inputValue.trim()) {
      const filtered = allTags.filter(
        tag =>
          tag.name.toLowerCase().includes(inputValue.toLowerCase()) &&
          !selectedTags.includes(tag.name)
      )
      setSuggestions(filtered)
      setShowSuggestions(true)
    } else {
      setSuggestions([])
      setShowSuggestions(false)
    }
  }, [inputValue, allTags, selectedTags])

  const handleAddTag = (tagName: string) => {
    if (tagName.trim() && !selectedTags.includes(tagName.trim())) {
      onChange([...selectedTags, tagName.trim()])
      setInputValue('')
      setShowSuggestions(false)
      inputRef.current?.focus()
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    onChange(selectedTags.filter(tag => tag !== tagToRemove))
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      // Handle comma-separated tags
      const tagsToAdd = inputValue.split(',').map(t => t.trim()).filter(t => t)
      if (tagsToAdd.length > 0) {
        const newTags = [...selectedTags]
        tagsToAdd.forEach(tag => {
          if (!newTags.includes(tag)) {
            newTags.push(tag)
          }
        })
        onChange(newTags)
        setInputValue('')
        setShowSuggestions(false)
        inputRef.current?.focus()
      } else if (suggestions.length > 0) {
        handleAddTag(suggestions[0].name)
      }
    } else if (e.key === 'Backspace' && !inputValue && selectedTags.length > 0) {
      handleRemoveTag(selectedTags[selectedTags.length - 1])
    }
  }

  return (
    <div className="relative">
      {/* Tags Display + Input */}
      <div className="flex flex-wrap gap-2 p-2 border rounded-md focus-within:ring-2 focus-within:ring-blue-500">
        {selectedTags.map(tag => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded"
          >
            {tag}
            <button
              type="button"
              onClick={() => handleRemoveTag(tag)}
              className="hover:text-blue-900"
            >
              ✕
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => inputValue && setShowSuggestions(true)}
          onBlur={() => {
            // Add remaining tags on blur
            if (inputValue.trim()) {
              const tagsToAdd = inputValue.split(',').map(t => t.trim()).filter(t => t)
              if (tagsToAdd.length > 0) {
                const newTags = [...selectedTags]
                tagsToAdd.forEach(tag => {
                  if (!newTags.includes(tag)) {
                    newTags.push(tag)
                  }
                })
                onChange(newTags)
                setInputValue('')
              }
            }
            setTimeout(() => setShowSuggestions(false), 200)
          }}
          placeholder={selectedTags.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[120px] outline-none text-sm"
        />
      </div>

      {/* Suggestions Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-48 overflow-y-auto">
          {suggestions.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => handleAddTag(tag.name)}
              className="w-full px-3 py-2 text-left text-sm hover:bg-blue-50 flex items-center justify-between"
            >
              <span>{tag.name}</span>
              {tag.usageCount > 0 && (
                <span className="text-xs text-gray-500">({tag.usageCount})</span>
              )}
            </button>
          ))}
          {inputValue && !suggestions.some(s => s.name.toLowerCase() === inputValue.toLowerCase()) && (
            <button
              type="button"
              onClick={() => handleAddTag(inputValue)}
              className="w-full px-3 py-2 text-left text-sm hover:bg-green-50 border-t"
            >
              <span className="text-green-600">+ Create "{inputValue}"</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}