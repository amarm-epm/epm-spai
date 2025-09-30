import { SearchResult } from '@/api/search'
import { TagBadge } from '@/components/tags/TagBadge'

export interface SearchResultsProps {
  results: SearchResult[]
  query: string
  total: number
  onSelectResult: (result: SearchResult) => void
  isLoading?: boolean
}

export function SearchResults({ results, query, total, onSelectResult, isLoading = false }: SearchResultsProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Searching...</p>
        </div>
      </div>
    )
  }

  if (results.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No results found</h3>
          <p className="text-gray-500">
            No prompts match "<span className="font-medium">{query}</span>"
          </p>
          <p className="text-sm text-gray-400 mt-2">
            Try adjusting your search or browse by folders and tags
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Results header */}
      <div className="px-4 py-3 border-b bg-gray-50">
        <p className="text-sm text-gray-600">
          Found <span className="font-semibold">{total}</span> {total === 1 ? 'result' : 'results'} for "
          <span className="font-medium">{query}</span>"
        </p>
      </div>

      {/* Results list */}
      <div className="flex-1 overflow-y-auto divide-y">
        {results.map((result) => (
          <div
            key={result.id}
            onClick={() => onSelectResult(result)}
            className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
          >
            {/* Title with relevance score */}
            <div className="flex items-start justify-between mb-2">
              <h3 className="text-base font-medium text-gray-900">
                {result.highlight?.title ? (
                  <span dangerouslySetInnerHTML={{ __html: result.highlight.title }} />
                ) : (
                  result.title
                )}
              </h3>
              {result.relevanceScore > 0 && (
                <span className="ml-2 text-xs text-gray-400">
                  {Math.round(result.relevanceScore * 100)}%
                </span>
              )}
            </div>

            {/* Description/Content preview */}
            {(result.highlight?.description || result.highlight?.content || result.description) && (
              <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                {result.highlight?.description ? (
                  <span dangerouslySetInnerHTML={{ __html: result.highlight.description }} />
                ) : result.highlight?.content ? (
                  <span dangerouslySetInnerHTML={{ __html: result.highlight.content }} />
                ) : (
                  result.description
                )}
              </p>
            )}

            {/* Metadata */}
            <div className="flex items-center gap-3 text-xs text-gray-500">
              {/* Folder */}
              {result.folderName && (
                <div className="flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                  </svg>
                  <span>{result.folderName}</span>
                </div>
              )}

              {/* Updated date */}
              <div>
                Updated {new Date(result.updatedAt).toLocaleDateString()}
              </div>

              {/* Usage count */}
              {result.usageCount > 0 && (
                <div>
                  Used {result.usageCount} {result.usageCount === 1 ? 'time' : 'times'}
                </div>
              )}
            </div>

            {/* Tags */}
            {result.tags && result.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {result.tags.map((tag) => (
                  <TagBadge key={tag} name={tag} />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}