'use client'

import { useState, useEffect } from 'react'
import { ExternalLink, Star, GitFork } from 'lucide-react'

import { CommandLine, Head } from '@/components/era-chrome'

interface Repository {
  name: string
  description?: string
  html_url: string
  stargazers_count: number
  forks_count: number
  language: string
}

export default function Projects() {
  const [repos, setRepos] = useState<Repository[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  const fetchRepos = async (pageNumber: number) => {
    try {
      const response = await fetch(`/api/projects?page=${pageNumber}`)

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`)
      }

      const { repositories, hasMore: more } = (await response.json()) as {
        repositories: Repository[]
        hasMore: boolean
      }

      setRepos(prevRepos => [...prevRepos, ...repositories])
      setHasMore(more)
    } catch (error) {
      console.error('Error fetching repositories:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRepos(page)
  }, [page])

  const loadMore = () => {
    setPage(prevPage => prevPage + 1)
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <div className="panel">
        <Head name="PROJECTS" />
        <div className="console">
          <CommandLine command="projects" />

          {/* One markup, two shapes. A repository is a row in a directory
              listing in 1969 and 1994 and a card today, and which one you get
              is entirely a matter of how .repo is laid out -- so nothing is
              said in one era that is not said in the others. The mode column
              is the only piece that is chrome rather than content, and it is
              the only piece any era hides. */}
          <ul className="repo-list">
            {repos.map((repo) => (
              <li key={repo.name} className="repo">
                <span className="repo-mode" aria-hidden="true">
                  drwxr-xr-x
                </span>
                <a
                  href={repo.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="repo-name"
                >
                  {repo.name}
                </a>
                <span className="repo-lang">{repo.language}</span>
                <span className="repo-stat">
                  <Star className="w-3.5 h-3.5" aria-hidden="true" />
                  {repo.stargazers_count}
                </span>
                <span className="repo-stat">
                  <GitFork className="w-3.5 h-3.5" aria-hidden="true" />
                  {repo.forks_count}
                </span>
                <p className="repo-desc">{repo.description}</p>
                <a
                  href={repo.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="repo-open action"
                >
                  View on GitHub
                  <ExternalLink className="w-4 h-4" />
                </a>
              </li>
            ))}
          </ul>

          {/* A shell does not draw a skeleton, it just has not printed yet. */}
          {loading && (
            <p className="repo-status caret" aria-live="polite">
              reading
            </p>
          )}

          {hasMore && !loading && (
            <p className="repo-more">
              <button type="button" onClick={loadMore} className="action">
                Load more
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
