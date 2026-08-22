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
  size: number
  updated_at: string | null
}

type ViewMode = 'details' | 'icons'

const VIEW_KEY = 'projects-view'

// Explorer showed sizes in KB and dates as the machine's short format.
const formatSize = (kb: number) => (kb >= 1024 ? `${Math.round(kb / 1024)} MB` : `${kb} KB`)
const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: '2-digit',
      })
    : ''

export default function Projects() {
  const [repos, setRepos] = useState<Repository[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [error, setError] = useState(false)
  // 1994 keeps both of Explorer's views, and the toolbar switches between
  // them. Explorer remembered which one you last used, so this does too --
  // read after mount, like the era itself, so the server-rendered markup and
  // the first client render agree.
  const [view, setView] = useState<ViewMode>('details')

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_KEY)
      if (saved === 'details' || saved === 'icons') setView(saved)
    } catch {
      // Remembering Explorer's view is optional.
    }
  }, [])

  const chooseView = (next: ViewMode) => {
    setView(next)
    try {
      window.localStorage.setItem(VIEW_KEY, next)
    } catch {
      // Keep the live selection even when storage is unavailable.
    }
  }

  const fetchRepos = async (pageNumber: number) => {
    setError(false)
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
      setError(true)
      setHasMore(false)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRepos(page)
  }, [page])

  const loadMore = () => {
    setLoading(true)
    setPage(prevPage => prevPage + 1)
  }

  return (
    <div className={`page page-projects view-${view} w-full max-w-5xl mx-auto px-4 py-8 sm:py-12`}>
      <div className="panel">
        <Head name="PROJECTS" />

        {/* Explorer's menu bar and the control that swaps its two views.
            Drawn by 1994 alone; every other era leaves them in the markup. */}
        <div className="win-menu" aria-hidden="true">
          <span>File</span>
          <span>Edit</span>
          <span>View</span>
          <span>Help</span>
        </div>
        <div className="win-toolbar">
          <button
            type="button"
            className={`win-tool ${view === 'details' ? 'is-on' : ''}`}
            onClick={() => chooseView('details')}
          >
            Details
          </button>
          <button
            type="button"
            className={`win-tool ${view === 'icons' ? 'is-on' : ''}`}
            onClick={() => chooseView('icons')}
          >
            Large Icons
          </button>
        </div>

        <div className="console">
          <CommandLine command="projects" />

          <h1 className="page-title">Projects</h1>

          {/* One set of elements per repository. 1969 lays them out as a line
              in a directory listing, 1994 as a row in a details view or a
              labelled icon, today as an entry in a list. Only chrome is ever
              hidden: the mode column, the folder glyph, the column headings. */}
          <div className="repo-head" aria-hidden="true">
            <span className="repo-head-name">Name</span>
            <span className="repo-head-lang">Type</span>
            <span className="repo-head-size">Size</span>
            <span className="repo-head-modified">Modified</span>
            <span className="repo-head-stars">Stars</span>
            <span className="repo-head-forks">Forks</span>
            <span className="repo-head-desc">Description</span>
          </div>

          <ul className="repo-list">
            {repos.map((repo) => (
              <li key={repo.name} className="repo">
                <span className="repo-icon" aria-hidden="true" />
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
                {/* Always present, so the details view's columns keep their
                    count even for a repository with no language; empty is
                    what the era that draws a coloured dot tests for. */}
                <span className="repo-lang">
                  {repo.language && (
                    <>
                      <i className="repo-dot" aria-hidden="true" />
                      {repo.language}
                    </>
                  )}
                </span>
                <span className="repo-size">{formatSize(repo.size)}</span>
                <span className="repo-modified">{formatDate(repo.updated_at)}</span>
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

          {/* A shell does not draw a skeleton, it just has not printed yet.
              1969 answers with a meter instead, because that is what a machine
              of that decade had to show you it was working. */}
          {loading && (
            <p className="repo-status caret" aria-live="polite">
              <span className="meter" aria-hidden="true">
                <span className="meter-needle" />
              </span>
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

          {error && !loading && (
            <p className="repo-status" role="alert">
              Projects could not be loaded.{' '}
              <button type="button" onClick={() => fetchRepos(page)} className="action">
                Try again
              </button>
            </p>
          )}
        </div>

        {/* Explorer's status bar. 1994 alone. */}
        <div className="win-status" aria-hidden="true">
          {repos.length} object(s)
        </div>
      </div>
    </div>
  )
}
